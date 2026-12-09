import { ShieldCheck } from "lucide-react";

/** Reusable "Checked ✓" badge listing the deterministic rules an output passed. */
export function CheckedBadge({
  rules,
}: {
  rules: string[];
}) {
  if (rules.length === 0) return null;
  return (
    <span
      title={rules.join(" · ")}
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-mono font-medium"
      style={{
        backgroundColor: "var(--ok-tint)",
        borderColor: "var(--ok-border)",
        color: "var(--ok)",
      }}
    >
      <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Checked ✓ ({rules.length} rules)
    </span>
  );
}
