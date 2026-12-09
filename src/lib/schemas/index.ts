import { z } from "zod";
import {
  MAX_BUDGET,
  MAX_CHANGE_REQUEST_CHARS,
  MAX_CITY_CHARS,
  MAX_EVENT_TYPE_CHARS,
  MAX_GUESTS,
  MAX_NOTES_CHARS,
  MIN_BUDGET,
  MIN_GUESTS,
} from "@/lib/config";

export const EventInputSchema = z
  .object({
    eventType: z
      .string()
      .trim()
      .min(2, "Event type must be at least 2 characters")
      .max(
        MAX_EVENT_TYPE_CHARS,
        `Event type must be ${MAX_EVENT_TYPE_CHARS} characters or fewer`
      ),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format"),
    budget: z
      .number()
      .finite()
      .min(MIN_BUDGET, `Budget must be at least ₹${MIN_BUDGET.toLocaleString("en-IN")}`)
      .max(MAX_BUDGET, `Budget cannot exceed ₹${MAX_BUDGET.toLocaleString("en-IN")}`),
    guests: z
      .number()
      .int("Guest count must be a whole number")
      .min(MIN_GUESTS, `Guest count must be at least ${MIN_GUESTS}`)
      .max(MAX_GUESTS, `Guest count cannot exceed ${MAX_GUESTS.toLocaleString("en-IN")}`),
    city: z.string().trim().max(MAX_CITY_CHARS).optional().default("India"),
    startTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Start time must be valid HH:MM")
      .optional()
      .default("10:00"),
    durationHours: z.number().min(1).max(72).optional().default(6),
    notes: z.string().trim().max(MAX_NOTES_CHARS).optional().default(""),
  })
  .strict();

export const TaskSchema = z
  .object({
    id: z.string().min(1).max(20),
    title: z.string().min(1).max(160),
    assignee: z.literal("Workhorse").default("Workhorse"),
    goal: z.string().min(1).max(300),
    acceptance: z.array(z.string().min(1).max(200)).min(1).max(6),
  })
  .strict();

export const TaskListSchema = z
  .object({
    assumptions: z.array(z.string().min(1).max(240)).min(1).max(8),
    tasks: z.array(TaskSchema).min(5).max(8),
  })
  .strict();

export const ScheduleItemSchema = z
  .object({
    id: z.string().min(1).max(20),
    day: z.number().int().min(1).max(3).optional().default(1),
    start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    title: z.string().min(1).max(160),
    owner: z.string().min(1).max(80),
    location: z.string().min(1).max(120),
    note: z.string().max(240).optional().default(""),
    hasCost: z.boolean().optional().default(false),
    budgetId: z.string().max(20).optional(),
    taskId: z.string().min(1).max(20),
  })
  .strict();

export const BudgetLineSchema = z
  .object({
    id: z.string().min(1).max(20),
    category: z.string().min(1).max(120),
    amount: z.number().finite(),
    rationale: z.string().min(1).max(240),
    isContingency: z.boolean().optional().default(false),
    taskId: z.string().min(1).max(20),
  })
  .strict();

export const ChecklistPhaseSchema = z.enum([
  "2w_before",
  "1w_before",
  "day_before",
  "event_day",
  "after",
]);

export const ChecklistItemSchema = z
  .object({
    id: z.string().min(1).max(20),
    text: z.string().min(1).max(240),
    phase: ChecklistPhaseSchema,
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    owner: z.string().min(1).max(80),
    budgetId: z.string().max(20).optional(),
    taskId: z.string().min(1).max(20),
  })
  .strict();

export const PlanSchema = z
  .object({
    schedule: z.array(ScheduleItemSchema).min(1).max(30),
    budget: z.array(BudgetLineSchema).min(2).max(20),
    checklist: z.array(ChecklistItemSchema).min(1).max(40),
  })
  .strict();

export const IssueSeveritySchema = z.enum(["high", "medium", "low"]);

export const IssueCategorySchema = z
  .enum(["overspending", "clashing_timings", "forgotten_items", "risk"])
  .optional()
  .default("risk");

export const ReviewIssueSchema = z
  .object({
    id: z.string().min(1).max(40),
    severity: IssueSeveritySchema,
    category: IssueCategorySchema,
    target: z.string().min(1).max(60),
    problem: z.string().min(1).max(300),
    fix: z.string().min(1).max(300),
    source: z.enum(["rule", "critic"]).optional().default("critic"),
  })
  .strict();

export const RiskNoteSchema = z
  .object({
    risk: z.string().min(1).max(260),
    mitigation: z.string().min(1).max(300),
  })
  .strict();

export const ReviewSchema = z
  .object({
    verdict: z.enum(["APPROVED", "REVISE"]),
    issues: z.array(ReviewIssueSchema).max(25),
    risks: z.array(RiskNoteSchema).max(12),
  })
  .strict();

export const RefineInputSchema = z
  .object({
    input: EventInputSchema,
    currentPlan: PlanSchema,
    changeRequest: z
      .string()
      .trim()
      .min(3, "Describe the change you want (min 3 chars)")
      .max(MAX_CHANGE_REQUEST_CHARS),
  })
  .strict();

export const AgentRoleSchema = z.enum(["mastermind", "workhorse", "devil"]);

export const RuleFailureSchema = z
  .object({
    id: z.string().min(1),
    rule: z.string().min(1),
    label: z.string().min(1),
    category: z.enum(["overspending", "clashing_timings", "forgotten_items"]),
    target: z.string().min(1),
    problem: z.string().min(1),
    fix: z.string().min(1),
    severity: z.literal("high"),
  })
  .strict();

export const SseAgentStartPayloadSchema = z.object({
  agent: AgentRoleSchema,
  round: z.number().int().min(0).max(2),
});

export const SseAgentDonePayloadSchema = z.object({
  agent: AgentRoleSchema,
  round: z.number().int().min(0).max(2),
  summary: z.string().min(1),
  details: z.array(z.string()).optional(),
  durationMs: z.number().nonnegative().optional(),
  handoff: z.string().optional(),
});

export const SseRulesCheckedPayloadSchema = z.object({
  round: z.number().int().min(0).max(2),
  passed: z.boolean(),
  passedRules: z.array(z.string()),
  failures: z.array(RuleFailureSchema),
});

export const SseSendBackPayloadSchema = z.object({
  round: z.number().int().min(1).max(2),
  maxRounds: z.literal(2),
  issues: z.array(ReviewIssueSchema).min(1),
  handoff: z.string().optional(),
});

export const RevisionDiffSchema = z.object({
  round: z.number().int().min(1).max(2),
  target: z.string(),
  before: z.string(),
  after: z.string(),
});

export const AuditTrailEntrySchema = z.object({
  id: z.string(),
  round: z.number().int(),
  severity: IssueSeveritySchema,
  category: IssueCategorySchema,
  target: z.string(),
  problem: z.string(),
  fix: z.string(),
  status: z.enum(["fixed", "open_risk", "tip"]),
});

export const SseFinalPayloadSchema = z.object({
  input: EventInputSchema,
  tasks: TaskListSchema,
  plan: PlanSchema,
  review: ReviewSchema,
  auditTrail: z.array(AuditTrailEntrySchema),
  rounds: z.number().int().min(0).max(2),
  issuesFixed: z.number().int().min(0),
  passedRules: z.array(z.string()),
  handoffs: z.array(z.string()),
  diffs: z.array(RevisionDiffSchema),
  timingsMs: z.object({
    mastermind: z.number().nonnegative(),
    workhorse: z.number().nonnegative(),
    devil: z.number().nonnegative(),
    total: z.number().nonnegative(),
  }),
  changedIds: z.array(z.string()),
  cached: z.boolean().optional(),
  mockMode: z.boolean(),
});

export const SseErrorPayloadSchema = z.object({
  message: z.string().min(1),
  retryable: z.boolean(),
});
