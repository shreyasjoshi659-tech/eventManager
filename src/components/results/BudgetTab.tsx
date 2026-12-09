"use client";

import { CheckedBadge } from "@/components/results/CheckedBadge";
import type { BudgetLine } from "@/lib/types";
import { formatInr } from "@/lib/utils/format";

const DONUT_COLORS = [
  "#60A5FA",
  "#F59E0B",
  "#34D399",
  "#A78BFA",
  "#FB7185",
  "#38BDF8",
  "#FBBF24",
  "#2DD4BF",
];

function BudgetDonut({
  budget,
  total,
}: {
  budget: BudgetLine[];
  total: number;
}) {
  const radius = 64;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  const segments = budget.reduce<
    Array<{ line: BudgetLine; dash: number; offset: number; stroke: string; endAcc: number }>
  >((acc, line, index) => {
    const prevAcc = acc.length > 0 ? acc[acc.length - 1]!.endAcc : 0;
    const fraction = total > 0 ? Math.max(0, line.amount) / total : 0;
    const dash = fraction * circumference;
    const offset = -prevAcc * circumference;
    const stroke = line.isContingency
      ? "url(#contingency-stripes)"
      : DONUT_COLORS[index % DONUT_COLORS.length]!;
    acc.push({ line, dash, offset, stroke, endAcc: prevAcc + fraction });
    return acc;
  }, []);

  return (
    <div className="relative flex items-center justify-center">
      <svg
        width="180"
        height="180"
        viewBox="0 0 180 180"
        className="-rotate-90"
        role="img"
        aria-label={`Budget split donut chart totaling ${formatInr(total)}`}
      >
        <defs>
          <pattern
            id="contingency-stripes"
            width="6"
            height="6"
            patternTransform="rotate(45 0 0)"
            patternUnits="userSpaceOnUse"
          >
            <rect width="6" height="6" fill="#3F3F46" />
            <line x1="0" y1="0" x2="0" y2="6" stroke="#A1A1AA" strokeWidth="2.5" />
          </pattern>
        </defs>
        {segments.map(({ line, dash, offset, stroke }) => (
          <circle
            key={line.id}
            cx="90"
            cy="90"
            r={radius}
            fill="transparent"
            stroke={stroke}
            strokeWidth={strokeWidth}
            strokeDasharray={`${dash} ${circumference - dash}`}
            strokeDashoffset={offset}
          />
        ))}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--muted-foreground)]">
          Budget split
        </span>
        <span className="font-mono text-base font-semibold text-[var(--foreground)] tabular-nums">
          {formatInr(total)}
        </span>
      </div>
    </div>
  );
}

/** Budget split tab featuring an accessible SVG donut chart and itemized INR table. */
export function BudgetTab({
  budget,
  totalBudget,
  changedSet,
  passedRules,
}: {
  budget: BudgetLine[];
  totalBudget: number;
  changedSet: Set<string>;
  passedRules: string[];
}) {
  const budgetRules = passedRules.filter(
    (r) =>
      r.toLowerCase().includes("budget") ||
      r.toLowerCase().includes("contingency") ||
      r.toLowerCase().includes("food")
  );

  return (
    <div className="bg-[var(--illustration)] border border-[var(--border-illustration)] rounded-xl p-5 space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-[var(--foreground)]">
          Budget split
        </h4>
        <CheckedBadge rules={budgetRules.length > 0 ? budgetRules : passedRules} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[190px_1fr] gap-6 items-center">
        <BudgetDonut budget={budget} total={totalBudget} />
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[var(--border-illustration)] bg-[var(--secondary)] text-xs text-[var(--muted-foreground)]">
                <th className="py-2 px-3 rounded-tl-lg">Category</th>
                <th className="py-2 px-3 text-right">Amount</th>
                <th className="py-2 px-3 text-right rounded-tr-lg">%</th>
              </tr>
            </thead>
            <tbody>
              {budget.map((line, index) => {
                const pct =
                  totalBudget > 0 ? Math.round((line.amount / totalBudget) * 100) : 0;
                const swatch = line.isContingency
                  ? "#A1A1AA"
                  : DONUT_COLORS[index % DONUT_COLORS.length];

                return (
                  <tr
                    key={line.id}
                    id={`item-budget-${line.id}`}
                    className={`border-b border-[var(--border)] ${
                      line.isContingency ? "bg-[var(--secondary)]/60" : ""
                    } ${
                      changedSet.has(line.id) || changedSet.has(`budget.${line.id}`)
                        ? "animate-row-highlight"
                        : ""
                    }`}
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap items-center gap-2 font-medium text-[var(--foreground)]">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: swatch }}
                          aria-hidden="true"
                        />
                        <span className="break-words">{line.category}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--card)] text-[var(--muted-foreground)] border border-[var(--border)]">
                          {line.taskId}
                        </span>
                        {line.isContingency && (
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-[var(--accent)] text-[var(--muted-foreground)] border border-[var(--border-illustration)]">
                            5–10% Buffer
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--muted-foreground)] pl-4.5 mt-0.5 break-words">
                        {line.rationale}
                      </p>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-medium text-[var(--foreground)]">
                      {formatInr(line.amount)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs text-[var(--muted-foreground)]">
                      {pct}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="font-semibold bg-[var(--secondary)] text-[var(--foreground)]">
                <td className="py-2.5 px-3">Exact Total</td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                  {formatInr(totalBudget)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono tabular-nums text-xs">
                  100%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
