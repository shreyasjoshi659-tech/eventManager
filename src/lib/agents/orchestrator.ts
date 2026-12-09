import { runDevilsAdvocate } from "@/lib/agents/devilsAdvocate";
import { isMockMode } from "@/lib/agents/gemini";
import { runMastermind } from "@/lib/agents/mastermind";
import {
  applyMockRefine,
  buildMockFinalReview,
  buildMockPlanRound1WithIntentionalFlaws,
  buildMockTasks,
} from "@/lib/agents/mock";
import { runWorkhorse } from "@/lib/agents/workhorse";
import { MAX_MODEL_CALLS_PER_PLAN, MAX_REVISION_ROUNDS } from "@/lib/config";
import { getPassedRuleLabels, runDeterministicRuleChecks } from "@/lib/rules";
import type {
  AgentRole,
  AuditTrailEntry,
  EventInput,
  FinalPlanPayload,
  Plan,
  Review,
  ReviewIssue,
  RevisionDiff,
  RuleFailure,
  TaskList,
} from "@/lib/types";
import { computeEventInputHash, getCachedPlan, setCachedPlan } from "@/lib/utils/cache";
import type { SseEmit } from "@/lib/utils/sse";

export interface AgentDependencies {
  mockMode: boolean;
  runMastermind: typeof runMastermind;
  runWorkhorse: typeof runWorkhorse;
  runDevilsAdvocate: typeof runDevilsAdvocate;
  sleepMs: number;
}

const defaultDeps: AgentDependencies = {
  mockMode: isMockMode(),
  runMastermind,
  runWorkhorse,
  runDevilsAdvocate,
  sleepMs: 320,
};

const sleep = (ms: number) =>
  ms <= 0 ? Promise.resolve() : new Promise<void>((r) => setTimeout(r, ms));

const toReviewIssues = (failures: RuleFailure[]): ReviewIssue[] =>
  failures.map((f) => ({
    id: f.id,
    severity: f.severity,
    category: f.category,
    target: f.target,
    problem: f.problem,
    fix: f.fix,
    source: "rule",
  }));

function summarizeTarget(plan: Plan, target: string): string {
  const [kind, id] = target.split(".");
  if (kind === "budget" && id) {
    const line = plan.budget.find((b) => b.id === id);
    return line ? `${line.category}: ₹${line.amount.toLocaleString("en-IN")}` : "Budget updated";
  }
  if (kind === "schedule" && id) {
    const slot = plan.schedule.find((s) => s.id === id);
    return slot ? `${slot.title} (${slot.start}–${slot.end})` : "Schedule updated";
  }
  const total = plan.budget.reduce((sum, b) => sum + b.amount, 0);
  return `Total ₹${total.toLocaleString("en-IN")} across ${plan.budget.length} lines`;
}

function emitCachedRun(emit: SseEmit, cached: FinalPlanPayload): void {
  emit("agent_start", { agent: "mastermind" satisfies AgentRole, round: 0 });
  emit("agent_done", {
    agent: "mastermind" satisfies AgentRole,
    round: 0,
    summary: `Retrieved verified ${cached.tasks.tasks.length}-task blueprint from cache`,
    durationMs: 1,
    handoff: "Mastermind → cached tasks verified",
  });
  emit("rules_checked", { round: 0, passed: true, passedRules: cached.passedRules, failures: [] });
  emit("final", { ...cached, cached: true });
}

interface LoopState {
  input: EventInput;
  tasks: TaskList;
  deps: AgentDependencies;
  emit: SseEmit;
  signal?: AbortSignal;
  changeRequest?: string;
  existingPlan?: Plan;
  mockBundle: ReturnType<typeof buildMockPlanRound1WithIntentionalFlaws> | null;
  timingsMs: { mastermind: number; workhorse: number; devil: number; total: number };
  handoffs: string[];
  diffs: RevisionDiff[];
  auditTrail: AuditTrailEntry[];
  changedIds: string[];
  modelCalls: number;
  round1OnlyRuleIssues: boolean;
}

function assertNotAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new Error("Cancelled by user");
}

function resolveWorkhorseIssues(ctx: LoopState, pendingIssues: ReviewIssue[]): ReviewIssue[] {
  if (pendingIssues.length > 0) return pendingIssues;
  if (!ctx.changeRequest) return [];
  return [
    {
      id: "REFINE_REQ",
      severity: "high",
      category: "risk",
      target: "plan",
      problem: `User requested: ${ctx.changeRequest}`,
      fix: `Apply "${ctx.changeRequest}".`,
      source: "critic",
    },
  ];
}

async function fetchWorkhorseDraft(
  ctx: LoopState,
  round: number,
  currentPlan: Plan | undefined,
  pendingIssues: ReviewIssue[]
): Promise<Plan | undefined> {
  if (ctx.deps.mockMode) {
    await sleep(ctx.deps.sleepMs);
    if (ctx.changeRequest && ctx.existingPlan && round === 0) {
      const refined = applyMockRefine(ctx.input, ctx.existingPlan, ctx.changeRequest);
      ctx.input = refined.updatedInput;
      ctx.changedIds = refined.changedIds;
      return refined.updatedPlan;
    }
    if (ctx.mockBundle) {
      return round === 0 ? ctx.mockBundle.flawedPlan : ctx.mockBundle.fixedPlan;
    }
    return currentPlan;
  }

  if (ctx.modelCalls >= MAX_MODEL_CALLS_PER_PLAN) return currentPlan;
  ctx.modelCalls++;
  return ctx.deps.runWorkhorse({
    input: ctx.input,
    tasks: ctx.tasks,
    previousPlan: currentPlan,
    issues: resolveWorkhorseIssues(ctx, pendingIssues),
  });
}

async function executeWorkhorseTurn(
  ctx: LoopState,
  round: number,
  currentPlan: Plan | undefined,
  pendingIssues: ReviewIssue[]
): Promise<Plan> {
  assertNotAborted(ctx.signal);
  ctx.emit("agent_start", { agent: "workhorse" satisfies AgentRole, round });
  const t0 = Date.now();
  const nextPlan = await fetchWorkhorseDraft(ctx, round, currentPlan, pendingIssues);
  const elapsed = Date.now() - t0;
  ctx.timingsMs.workhorse += elapsed;
  assertNotAborted(ctx.signal);
  if (!nextPlan) throw new Error("Workhorse failed to produce a draft plan");

  if (round > 0 && currentPlan) {
    for (const issue of pendingIssues) {
      ctx.diffs.push({ round, target: issue.target, before: summarizeTarget(currentPlan, issue.target), after: summarizeTarget(nextPlan, issue.target) });
    }
  }
  const completedIds = ctx.tasks.tasks.map((t) => t.id).join("…");
  const handoff = `Workhorse → completed ${completedIds} and handed draft to Devil's Advocate`;
  ctx.handoffs.push(handoff);
  const totalBudget = nextPlan.budget.reduce((sum, b) => sum + b.amount, 0);
  const summary = round === 0
    ? `Completed ${completedIds}: ${nextPlan.schedule.length} slots, ₹${totalBudget.toLocaleString("en-IN")} across ${nextPlan.budget.length} lines`
    : `Fixed ${pendingIssues.length} flagged issues in Round ${round}`;
  ctx.emit("agent_done", { agent: "workhorse" satisfies AgentRole, round, summary, details: [`Schedule: ${nextPlan.schedule.length} slots`, `Checklist: ${nextPlan.checklist.length} tasks`], durationMs: elapsed, handoff });
  return nextPlan;
}

async function fetchMockDevilReview(
  input: EventInput,
  sleepMs: number,
  round: number,
  ruleIssues: ReviewIssue[]
): Promise<Review> {
  await sleep(sleepMs);
  if (round === 0 && ruleIssues.length > 0) {
    return {
      verdict: "REVISE",
      issues: ruleIssues,
      risks: [{ risk: "Round 1 flaws detected", mitigation: "Sending back to Workhorse." }],
    };
  }
  const base = buildMockFinalReview(input);
  return {
    verdict: ruleIssues.length > 0 ? "REVISE" : "APPROVED",
    issues: [...ruleIssues, ...base.issues],
    risks: base.risks,
  };
}

async function fetchDevilReview(
  ctx: LoopState,
  round: number,
  plan: Plan,
  ruleFailures: RuleFailure[],
  priorReview?: Review
): Promise<Review> {
  const ruleIssues = toReviewIssues(ruleFailures);
  if (ctx.deps.mockMode) {
    return fetchMockDevilReview(ctx.input, ctx.deps.sleepMs, round, ruleIssues);
  }
  const skipLlm = round > 0 && ruleFailures.length === 0 && ctx.round1OnlyRuleIssues;
  if (skipLlm || ctx.modelCalls >= MAX_MODEL_CALLS_PER_PLAN) {
    return {
      verdict: ruleFailures.length > 0 ? "REVISE" : "APPROVED",
      issues: ruleIssues,
      risks: priorReview?.risks ?? [],
    };
  }
  ctx.modelCalls++;
  return ctx.deps.runDevilsAdvocate({ input: ctx.input, tasks: ctx.tasks, plan, ruleFailures });
}

async function executeDevilTurn(
  ctx: LoopState,
  round: number,
  plan: Plan,
  ruleFailures: RuleFailure[],
  passedRules: string[],
  priorReview?: Review
): Promise<Review> {
  assertNotAborted(ctx.signal);
  ctx.emit("agent_start", { agent: "devil" satisfies AgentRole, round });
  const t0 = Date.now();
  const review = await fetchDevilReview(ctx, round, plan, ruleFailures, priorReview);
  const elapsed = Date.now() - t0;
  ctx.timingsMs.devil += elapsed;
  assertNotAborted(ctx.signal);

  const blocking = review.issues.filter((i) => i.severity === "high" || i.severity === "medium");
  if (round === 0) ctx.round1OnlyRuleIssues = blocking.length > 0 && blocking.every((b) => b.source === "rule");
  const handoff = blocking.length > 0
    ? `Devil's Advocate → returned ${blocking.map((b) => b.target).join(", ")} to Workhorse`
    : `Devil's Advocate → APPROVED (${passedRules.length} rules passed)`;
  ctx.handoffs.push(handoff);
  ctx.emit("agent_done", {
    agent: "devil" satisfies AgentRole,
    round,
    summary: blocking.length > 0 ? `Caught ${blocking.length} blocking issues — verdict: REVISE` : "All checks passed — verdict: APPROVED",
    details: review.issues.map((i) => `[${i.severity.toUpperCase()}] ${i.target}: ${i.problem}`),
    durationMs: elapsed,
    handoff,
  });
  return review;
}

async function runMastermindPhase(ctx: LoopState): Promise<void> {
  assertNotAborted(ctx.signal);
  ctx.emit("agent_start", { agent: "mastermind" satisfies AgentRole, round: 0 });
  const t0 = Date.now();
  if (ctx.deps.mockMode) {
    await sleep(ctx.deps.sleepMs);
    ctx.tasks = buildMockTasks(ctx.input, ctx.changeRequest);
  } else {
    ctx.modelCalls++;
    ctx.tasks = await ctx.deps.runMastermind(ctx.input, ctx.changeRequest);
  }
  ctx.timingsMs.mastermind = Date.now() - t0;
  assertNotAborted(ctx.signal);

  const handoff = `Mastermind → assigned ${ctx.tasks.tasks.map((t) => t.id).join(", ")} to Workhorse`;
  ctx.handoffs.push(handoff);
  ctx.emit("agent_done", {
    agent: "mastermind" satisfies AgentRole,
    round: 0,
    summary: `Broke "${ctx.input.eventType}" into ${ctx.tasks.tasks.length} tasks assigned to Workhorse`,
    details: ctx.tasks.tasks.map((t) => `${t.id} (Assigned to: ${t.assignee}): ${t.title}`),
    durationMs: ctx.timingsMs.mastermind,
    handoff,
  });
}

function recordTipsAndOpenRisks(ctx: LoopState, round: number, review: Review, blocking: ReviewIssue[]): void {
  for (const tip of review.issues.filter((i) => i.severity === "low")) {
    if (!ctx.auditTrail.some((a) => a.id === tip.id)) ctx.auditTrail.push({ ...tip, round, status: "tip" });
  }
  blocking.forEach((b) => {
    ctx.auditTrail.push({ ...b, id: `${b.id}_OPEN`, round, status: "open_risk" });
    review.risks.push({ risk: b.problem, mitigation: b.fix });
  });
}

async function runRevisionLoop(ctx: LoopState, initialPlan?: Plan) {
  let plan = initialPlan;
  let review: Review | undefined;
  let pending: ReviewIssue[] = [];
  let passedRules: string[] = [];
  let round = 0;
  let issuesFixed = 0;

  while (round <= MAX_REVISION_ROUNDS) {
    plan = await executeWorkhorseTurn(ctx, round, plan, pending);
    const failures = runDeterministicRuleChecks(ctx.input, plan);
    passedRules = getPassedRuleLabels(failures);
    ctx.emit("rules_checked", { round, passed: failures.length === 0, passedRules, failures });

    review = await executeDevilTurn(ctx, round, plan, failures, passedRules, review);
    const blocking = review.issues.filter((i) => i.severity === "high" || i.severity === "medium");
    if (blocking.length > 0 && round < MAX_REVISION_ROUNDS) {
      const nextRound = round + 1;
      blocking.forEach((b) => {
        ctx.auditTrail.push({ ...b, id: `${b.id}_R${nextRound}`, round: nextRound, status: "fixed" });
        issuesFixed++;
      });
      ctx.emit("send_back", { round: nextRound, maxRounds: 2, issues: blocking, handoff: ctx.handoffs.at(-1) });
      pending = blocking;
      round = nextRound;
      continue;
    }
    recordTipsAndOpenRisks(ctx, round, review, blocking);
    break;
  }
  return { plan: plan!, review: review!, passedRules, round, issuesFixed };
}

function createLoopState(
  input: EventInput,
  emit: SseEmit,
  deps: AgentDependencies,
  signal?: AbortSignal,
  existingPlan?: Plan,
  changeRequest?: string
): LoopState {
  const mockBundle =
    deps.mockMode && !changeRequest ? buildMockPlanRound1WithIntentionalFlaws(input) : null;
  return {
    input: { ...input },
    tasks: { assumptions: [], tasks: [] },
    deps,
    emit,
    signal,
    changeRequest,
    existingPlan,
    mockBundle,
    timingsMs: { mastermind: 0, workhorse: 0, devil: 0, total: 0 },
    handoffs: [],
    diffs: [],
    auditTrail: [],
    changedIds: [],
    modelCalls: 0,
    round1OnlyRuleIssues: false,
  };
}

/** Runs the 3-agent orchestration loop with max 2 revision rounds, max 6 model calls, and caching. */
export async function runAgentTrioStream({
  input,
  emit,
  signal,
  existingPlan,
  changeRequest,
  deps = defaultDeps,
}: {
  input: EventInput;
  emit: SseEmit;
  signal?: AbortSignal;
  existingPlan?: Plan;
  changeRequest?: string;
  deps?: AgentDependencies;
}): Promise<void> {
  const cacheKey = changeRequest ? null : computeEventInputHash(input);
  const cached = cacheKey ? getCachedPlan(cacheKey) : null;
  if (cached) {
    emitCachedRun(emit, cached);
    return;
  }

  const totalStart = Date.now();
  const ctx = createLoopState(input, emit, deps, signal, existingPlan, changeRequest);

  try {
    await runMastermindPhase(ctx);
    const { plan, review, passedRules, round, issuesFixed } = await runRevisionLoop(ctx, existingPlan);
    ctx.timingsMs.total = Date.now() - totalStart;
    const payload: FinalPlanPayload = {
      input: ctx.input, tasks: ctx.tasks, plan, review, auditTrail: ctx.auditTrail,
      rounds: round, issuesFixed, passedRules, handoffs: ctx.handoffs, diffs: ctx.diffs,
      timingsMs: ctx.timingsMs, changedIds: ctx.changedIds, cached: false, mockMode: deps.mockMode,
    };
    if (cacheKey && review.verdict === "APPROVED") setCachedPlan(cacheKey, payload);
    emit("final", payload);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Planning failed";
    emit("error", { message, retryable: message !== "Cancelled by user" });
  }
}
