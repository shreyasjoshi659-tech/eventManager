import type { EventInput, Plan } from "@/lib/types";
import { formatInr } from "@/lib/utils/format";

/** Print-only clean black-on-white sheet for P1 Download PDF. */
export function PrintPlanSheet({
  input,
  plan,
  totalBudget,
  costPerGuest,
  ticks,
}: {
  input: EventInput;
  plan: Plan;
  totalBudget: number;
  costPerGuest: number;
  ticks: Record<string, boolean>;
}) {
  return (
    <section className="print-only p-8 space-y-6 text-black bg-white">
      <div className="border-b border-zinc-300 pb-4">
        <p className="text-xs uppercase tracking-wider text-zinc-500">
          Threefold · Agent Trio Audited Event Plan
        </p>
        <h1 className="text-3xl font-serif mt-1">{input.eventType}</h1>
        <p className="text-sm text-zinc-700 mt-1">
          Date: {input.date} · City: {input.city || "India"} · Guests:{" "}
          {input.guests} · Budget: {formatInr(totalBudget)} (
          {formatInr(costPerGuest)}/guest)
        </p>
      </div>

      <div className="print-break-inside-avoid">
        <h2 className="text-lg font-semibold mb-2">Schedule</h2>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-zinc-300 text-left">
              <th className="py-1.5 pr-3">Time</th>
              <th className="py-1.5 pr-3">Activity</th>
              <th className="py-1.5 pr-3">Owner</th>
              <th className="py-1.5">Location</th>
            </tr>
          </thead>
          <tbody>
            {plan.schedule.map((s) => (
              <tr key={s.id} className="border-b border-zinc-200">
                <td className="py-1.5 pr-3 font-mono text-xs">
                  {s.start}–{s.end}
                </td>
                <td className="py-1.5 pr-3">{s.title}</td>
                <td className="py-1.5 pr-3">{s.owner}</td>
                <td className="py-1.5">{s.location}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="print-break-inside-avoid">
        <h2 className="text-lg font-semibold mb-2">Budget split</h2>
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-zinc-300 text-left">
              <th className="py-1.5 pr-3">Category</th>
              <th className="py-1.5 pr-3">Rationale</th>
              <th className="py-1.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {plan.budget.map((b) => (
              <tr key={b.id} className="border-b border-zinc-200">
                <td className="py-1.5 pr-3 font-medium">{b.category}</td>
                <td className="py-1.5 pr-3 text-zinc-600">{b.rationale}</td>
                <td className="py-1.5 text-right font-mono">
                  {formatInr(b.amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="print-break-inside-avoid">
        <h2 className="text-lg font-semibold mb-2">Checklist</h2>
        <ul className="space-y-1.5 text-sm">
          {plan.checklist.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              <span>{ticks[c.id] ? "☑" : "☐"}</span>
              <span>{c.text}</span>
              <span className="text-xs text-zinc-500 font-mono">
                ({c.owner} · Due {c.dueDate})
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
