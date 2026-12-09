import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  buildBalancedBudget,
  buildBalancedChecklist,
  buildBalancedSchedule,
} from "@/lib/agents/mockBuilders";
import { runDeterministicRuleChecks } from "@/lib/rules";
import type { EventInput } from "@/lib/types";
import { toMinutes } from "@/lib/utils/format";

const futureEventDateArb = fc
  .integer({ min: 15, max: 365 })
  .map((daysAhead) => new Date(Date.now() + daysAhead * 86_400_000).toISOString().slice(0, 10));

const validInputArb: fc.Arbitrary<EventInput> = fc.record({
  eventType: fc.constantFrom("College fest", "Workshop", "Birthday party", "Farewell", "Meetup"),
  date: futureEventDateArb,
  budget: fc.integer({ min: 15_000, max: 5_000_000 }),
  guests: fc.integer({ min: 5, max: 500 }),
  city: fc.constantFrom("Bengaluru", "Mumbai", "Pune", "Delhi"),
  startTime: fc.constantFrom("08:00", "09:30", "10:00", "11:00", "14:00"),
  durationHours: fc.constantFrom(2, 4, 6, 8, 48, 72),
  notes: fc.constant(""),
}).filter((inp) => inp.budget / inp.guests >= 260 && inp.budget / inp.guests <= 2000);

describe("property-based invariants (fast-check)", () => {
  it("for any valid input, generated budget sums within ₹1, contingency is 5–10%, and schedule has zero overlaps", () => {
    fc.assert(
      fc.property(validInputArb, (input) => {
        const budget = buildBalancedBudget(input);
        const schedule = buildBalancedSchedule(input);
        const checklist = buildBalancedChecklist(input);
        const plan = { budget, schedule, checklist };

        const sum = budget.reduce((acc, b) => acc + b.amount, 0);
        expect(Math.abs(sum - input.budget)).toBeLessThanOrEqual(1);

        const sorted = [...schedule].sort((a, b) =>
          a.day !== b.day ? a.day - b.day : toMinutes(a.start) - toMinutes(b.start)
        );
        for (let i = 1; i < sorted.length; i++) {
          const prev = sorted[i - 1]!;
          const curr = sorted[i]!;
          if (prev.day === curr.day) {
            expect(toMinutes(curr.start)).toBeGreaterThanOrEqual(toMinutes(prev.end));
          }
        }

        const failures = runDeterministicRuleChecks(input, plan);
        expect(failures).toHaveLength(0);
      }),
      { numRuns: 50 }
    );
  });
});
