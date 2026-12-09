import { z } from "zod";
import {
  AgentRoleSchema,
  AuditTrailEntrySchema,
  BudgetLineSchema,
  ChecklistItemSchema,
  ChecklistPhaseSchema,
  EventInputSchema,
  PlanSchema,
  RefineInputSchema,
  ReviewIssueSchema,
  ReviewSchema,
  RevisionDiffSchema,
  RiskNoteSchema,
  RuleFailureSchema,
  ScheduleItemSchema,
  SseFinalPayloadSchema,
  TaskListSchema,
  TaskSchema,
} from "@/lib/schemas";

export type EventInput = z.infer<typeof EventInputSchema>;
export type Task = z.infer<typeof TaskSchema>;
export type TaskList = z.infer<typeof TaskListSchema>;
export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;
export type BudgetLine = z.infer<typeof BudgetLineSchema>;
export type ChecklistPhase = z.infer<typeof ChecklistPhaseSchema>;
export type ChecklistItem = z.infer<typeof ChecklistItemSchema>;
export type Plan = z.infer<typeof PlanSchema>;
export type ReviewIssue = z.infer<typeof ReviewIssueSchema>;
export type RiskNote = z.infer<typeof RiskNoteSchema>;
export type Review = z.infer<typeof ReviewSchema>;
export type RefineInput = z.infer<typeof RefineInputSchema>;
export type AgentRole = z.infer<typeof AgentRoleSchema>;
export type RuleFailure = z.infer<typeof RuleFailureSchema>;
export type AuditTrailEntry = z.infer<typeof AuditTrailEntrySchema>;
export type RevisionDiff = z.infer<typeof RevisionDiffSchema>;
export type FinalPlanPayload = z.infer<typeof SseFinalPayloadSchema>;

export interface FeedEvent {
  id: string;
  timestamp: string;
  type:
    | "agent_start"
    | "agent_done"
    | "rules_checked"
    | "send_back"
    | "final"
    | "error";
  agent?: AgentRole;
  round?: number;
  summary?: string;
  details?: string[];
  handoff?: string;
  durationMs?: number;
  passedRules?: string[];
  failures?: RuleFailure[];
  issues?: ReviewIssue[];
}
