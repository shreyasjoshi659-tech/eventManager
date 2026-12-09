import type { AgentStatus } from "@/components/AgentAvatar";
import type {
  AgentRole,
  AuditTrailEntry,
  EventInput,
  FeedEvent,
  Plan,
  Review,
  RevisionDiff,
} from "@/lib/types";

export const STORAGE_PLAN_KEY = "threefold_last_plan_v1";
export const STORAGE_TICKS_KEY = "threefold_checklist_ticks_v1";

export interface StoredState {
  input: EventInput;
  plan: Plan;
  review: Review;
  auditTrail: AuditTrailEntry[];
  rounds: number;
  issuesFixed: number;
  passedRules: string[];
  handoffs: string[];
  diffs: RevisionDiff[];
  timingsMs?: { mastermind: number; workhorse: number; devil: number; total: number };
  feed: FeedEvent[];
}

export function readStored<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function parseSseChunk(chunk: string): { evName: string; data: Record<string, unknown> } | null {
  let evName = "message";
  let dataLine = "";
  for (const line of chunk.split("\n")) {
    if (line.startsWith("event:")) evName = line.slice(6).trim();
    else if (line.startsWith("data:")) dataLine += line.slice(5).trim();
  }
  if (!dataLine) return null;
  return { evName, data: JSON.parse(dataLine) as Record<string, unknown> };
}

export function computeAgentStep(ag: AgentRole, round: number): number {
  if (ag === "mastermind") return 0;
  if (ag === "devil") return 2;
  return round > 0 ? 3 : 1;
}

export async function consumeSseBody(
  res: Response,
  onEvent: (evName: string, data: Record<string, unknown>) => void
): Promise<void> {
  if (!res.ok || !res.body) throw new Error(`Server responded with ${res.status}`);
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";
    for (const chunk of chunks) {
      const parsed = parseSseChunk(chunk);
      if (parsed) onEvent(parsed.evName, parsed.data);
    }
  }
}

export interface StreamUiActions {
  setRound: (r: number) => void;
  setActiveStep: (s: number) => void;
  setStatuses: React.Dispatch<React.SetStateAction<Record<AgentRole, AgentStatus>>>;
  pushFeed: (entry: FeedEvent) => void;
  applyFinal: (data: Record<string, unknown>) => void;
  setErrorMessage: (msg: string) => void;
}

const nowLabel = () => new Date().toTimeString().slice(0, 8);

const SSE_EVENT_HANDLERS: Record<
  string,
  (data: Record<string, unknown>, ui: StreamUiActions) => void
> = {
  agent_start(data, ui) {
    const ag = data.agent as AgentRole;
    const r = Number(data.round ?? 0);
    ui.setRound(r);
    ui.setStatuses((p) => ({ ...p, [ag]: "thinking" }));
    ui.setActiveStep(computeAgentStep(ag, r));
  },
  agent_done(data, ui) {
    const ag = data.agent as AgentRole;
    ui.setStatuses((p) => ({ ...p, [ag]: "done" }));
    ui.pushFeed({
      id: `${ag}_${Date.now()}_${Math.random()}`,
      timestamp: nowLabel(),
      type: "agent_done",
      agent: ag,
      round: Number(data.round ?? 0),
      summary: String(data.summary ?? ""),
      details: (data.details as string[] | undefined) ?? [],
      durationMs: typeof data.durationMs === "number" ? data.durationMs : undefined,
      handoff: typeof data.handoff === "string" ? data.handoff : undefined,
    });
  },
  rules_checked(data, ui) {
    ui.pushFeed({
      id: `rules_${Date.now()}`,
      timestamp: nowLabel(),
      type: "rules_checked",
      round: Number(data.round ?? 0),
      passedRules: (data.passedRules as string[] | undefined) ?? [],
      failures: (data.failures as FeedEvent["failures"]) ?? [],
    });
  },
  send_back(data, ui) {
    ui.setRound(Number(data.round ?? 1));
    ui.setActiveStep(3);
    ui.setStatuses((p) => ({ ...p, devil: "sent_back", workhorse: "thinking" }));
    ui.pushFeed({
      id: `sb_${Date.now()}`,
      timestamp: nowLabel(),
      type: "send_back",
      round: Number(data.round ?? 1),
      issues: (data.issues as FeedEvent["issues"]) ?? [],
    });
  },
  final(data, ui) {
    ui.applyFinal(data);
  },
  error(data, ui) {
    ui.setErrorMessage(String(data.message ?? "Planning failed"));
  },
};

export function routeSseEvent(evName: string, data: Record<string, unknown>, ui: StreamUiActions): void {
  const handler = SSE_EVENT_HANDLERS[evName];
  if (handler) handler(data, ui);
}
