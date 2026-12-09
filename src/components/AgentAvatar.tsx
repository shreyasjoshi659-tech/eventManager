import { ArrowLeftRight, Check } from "lucide-react";
import { DiamondDot } from "@/components/VertexPrimitives";
import type { AgentRole } from "@/lib/types";

export type AgentStatus = "idle" | "thinking" | "done" | "sent_back";

export const AGENT_META: Record<
  AgentRole,
  {
    name: string;
    role: string;
    monogram: string;
    color: string;
    tint: string;
    border: string;
  }
> = {
  mastermind: {
    name: "Mastermind",
    role: "Task architect & assumptions",
    monogram: "M",
    color: "var(--mastermind)",
    tint: "var(--mastermind-tint)",
    border: "var(--mastermind-border)",
  },
  workhorse: {
    name: "Workhorse",
    role: "Schedule, INR split & checklist",
    monogram: "W",
    color: "var(--workhorse)",
    tint: "var(--workhorse-tint)",
    border: "var(--workhorse-border)",
  },
  devil: {
    name: "Devil's Advocate",
    role: "Deterministic & adversarial critic",
    monogram: "D",
    color: "var(--devil)",
    tint: "var(--devil-tint)",
    border: "var(--devil-border)",
  },
};

function resolveDotBg(status: AgentStatus, activeColor: string): string {
  if (status === "done") return "var(--ok)";
  if (status === "sent_back") return "var(--devil)";
  if (status === "thinking") return activeColor;
  return "var(--muted-foreground)";
}

export function AgentAvatar({
  agent,
  status = "idle",
  size = "md",
}: {
  agent: AgentRole;
  status?: AgentStatus;
  size?: "sm" | "md";
}) {
  const meta = AGENT_META[agent];
  const dim = size === "sm" ? "h-8 w-8 text-xs" : "h-9 w-9 text-sm";
  const dotBg = resolveDotBg(status, meta.color);

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${dim} rounded-full flex items-center justify-center font-semibold border`}
        style={{
          backgroundColor: meta.tint,
          color: meta.color,
          borderColor: meta.border,
        }}
        aria-hidden="true"
      >
        {meta.monogram}
      </div>
      <span
        className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[var(--card)] ${
          status === "thinking" ? "animate-pulse" : ""
        }`}
        style={{ backgroundColor: dotBg }}
      />
    </div>
  );
}

export function StatusPill({
  agent,
  status,
}: {
  agent: AgentRole;
  status: AgentStatus;
}) {
  const meta = AGENT_META[agent];

  if (status === "thinking") {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium border"
        style={{
          backgroundColor: meta.tint,
          color: meta.color,
          borderColor: meta.border,
        }}
      >
        <DiamondDot color={meta.color} pulse />
        Thinking
      </span>
    );
  }

  if (status === "done") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium border"
        style={{
          backgroundColor: "var(--ok-tint)",
          color: "var(--ok)",
          borderColor: "var(--ok-border)",
        }}
      >
        <Check className="h-3 w-3" />
        Verified
      </span>
    );
  }

  if (status === "sent_back") {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium border"
        style={{
          backgroundColor: "var(--devil-tint)",
          color: "var(--devil)",
          borderColor: "var(--devil-border)",
        }}
      >
        <ArrowLeftRight className="h-3 w-3" />
        Sent back
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-[var(--secondary)] text-[var(--muted-foreground)] border border-[var(--border)]">
      Standby
    </span>
  );
}
