"use client";

import { Calendar, IndianRupee, Minus, Plus, Sparkles, Users } from "lucide-react";
import { useState } from "react";
import { EventPreFlightPane } from "@/components/EventPreFlightPane";
import { MAX_BUDGET, MAX_GUESTS, MIN_BUDGET, MIN_GUESTS } from "@/lib/config";
import { DURATION_OPTIONS, EVENT_CHIPS } from "@/lib/presets";
import type { EventInput } from "@/lib/types";
import { daysUntil, formatIndianDigits, formatInr } from "@/lib/utils/format";

function validateBrief(value: EventInput, today: string) {
  const errors: Partial<Record<keyof EventInput, string>> = {};
  if (value.eventType.trim().length < 2) errors.eventType = "Choose or enter an event type (2–60 chars).";
  if (!value.date || value.date < today) errors.date = "Pick today or an upcoming date.";
  if (value.budget < MIN_BUDGET || value.budget > MAX_BUDGET) errors.budget = "Budget must be between ₹1,000 and ₹50,00,000.";
  if (value.guests < MIN_GUESTS || value.guests > MAX_GUESTS) errors.guests = "Number of guests must be between 5 and 2,000.";
  return errors;
}

function formatDateHint(days: number | null): string {
  if (days === null || days < 0) return "Upcoming date";
  if (days === 0) return "Today";
  return `in ${days} day${days === 1 ? "" : "s"}`;
}

function EventTypeGroup({ eventType, showCustomType, error, onSelectChip, onChangeCustom }: {
  eventType: string; showCustomType: boolean; error?: string; onSelectChip: (chip: string) => void; onChangeCustom: (next: string) => void;
}) {
  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (!["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(e.key)) return;
    e.preventDefault();
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
    const nextIdx = (idx + delta + EVENT_CHIPS.length) % EVENT_CHIPS.length;
    onSelectChip(EVENT_CHIPS[nextIdx]!);
    e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[nextIdx]?.focus();
  };

  return (
    <div className="space-y-2 pt-1">
      <span id="event-type-label" className="block text-xs font-medium text-[var(--muted-foreground)]">
        Event type <span className="text-[var(--devil)]">*</span>
      </span>
      <div role="radiogroup" aria-labelledby="event-type-label" aria-describedby={error ? "err-event-type" : undefined} className="flex flex-wrap gap-1.5">
        {EVENT_CHIPS.map((chip, idx) => {
          const active = chip === "Other" ? showCustomType : !showCustomType && eventType === chip;
          return (
            <button
              key={chip} type="button" role="radio" aria-checked={active} tabIndex={active ? 0 : -1}
              onClick={() => onSelectChip(chip)} onKeyDown={(e) => handleKeyDown(e, idx)}
              className={`min-h-11 rounded-md px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                active ? "bg-[var(--primary)] text-[var(--primary-foreground)] border-[var(--primary)]" : "bg-[var(--secondary)] text-[var(--muted-foreground)] border-[var(--border-illustration)] hover:text-[var(--foreground)]"
              }`}
            >{chip}</button>
          );
        })}
      </div>
      {showCustomType && (
        <input id="custom-event-type" aria-label="Custom event type" type="text" maxLength={60} aria-invalid={Boolean(error)}
          placeholder="e.g. Robotics hackathon" value={eventType} onChange={(e) => onChangeCustom(e.target.value)}
          className="w-full min-h-11 rounded-lg border border-[var(--border-illustration)] bg-[var(--illustration)] px-3 py-2 text-sm text-[var(--foreground)] focus:outline-none focus:border-[var(--ring)]"
        />
      )}
      {error && <p id="err-event-type" role="alert" className="text-xs text-[var(--devil)]">{error}</p>}
    </div>
  );
}

function DateAndGuestsRow({ value, today, dateErr, guestsErr, onUpdate }: {
  value: EventInput; today: string; dateErr?: string; guestsErr?: string; onUpdate: (n: EventInput) => void;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      <div className="space-y-1">
        <label htmlFor="event-date" className="block text-xs font-medium text-[var(--muted-foreground)]">Date <span className="text-[var(--devil)]">*</span></label>
        <div className="relative">
          <Calendar className="h-3.5 w-3.5 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input id="event-date" type="date" min={today} value={value.date} aria-invalid={Boolean(dateErr)} aria-describedby="hint-date err-date"
            onChange={(e) => onUpdate({ ...value, date: e.target.value })}
            className="w-full min-h-11 rounded-lg border border-[var(--border-illustration)] bg-[var(--illustration)] pl-8 pr-2.5 py-2 text-xs font-mono tabular-nums text-[var(--foreground)] focus:outline-none focus:border-[var(--ring)]"
          />
        </div>
        <p id="hint-date" className="text-[11px] text-[var(--muted-foreground)]">{formatDateHint(daysUntil(value.date, today))}</p>
        {dateErr && <p id="err-date" role="alert" className="text-xs text-[var(--devil)]">{dateErr}</p>}
      </div>

      <div className="space-y-1">
        <label htmlFor="event-guests" className="block text-xs font-medium text-[var(--muted-foreground)]">Number of guests <span className="text-[var(--devil)]">*</span></label>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Decrease number of guests" onClick={() => onUpdate({ ...value, guests: Math.max(MIN_GUESTS, value.guests - 5) })}
            className="h-11 w-11 shrink-0 rounded-lg border border-[var(--border-illustration)] bg-[var(--illustration)] flex items-center justify-center text-[var(--foreground)] hover:bg-[var(--accent)] cursor-pointer"><Minus className="h-3.5 w-3.5" /></button>
          <div className="relative flex-1 min-w-0">
            <Users className="h-3.5 w-3.5 text-[var(--muted-foreground)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input id="event-guests" type="number" min={MIN_GUESTS} max={MAX_GUESTS} value={value.guests || ""} aria-invalid={Boolean(guestsErr)} aria-describedby="hint-guests err-guests"
              onChange={(e) => onUpdate({ ...value, guests: Number(e.target.value || 0) })}
              className="w-full min-h-11 rounded-lg border border-[var(--border-illustration)] bg-[var(--illustration)] pl-7 pr-1.5 py-2 text-xs font-mono tabular-nums text-center text-[var(--foreground)] focus:outline-none focus:border-[var(--ring)]"
            />
          </div>
          <button type="button" aria-label="Increase number of guests" onClick={() => onUpdate({ ...value, guests: Math.min(MAX_GUESTS, value.guests + 5) })}
            className="h-11 w-11 shrink-0 rounded-lg border border-[var(--border-illustration)] bg-[var(--illustration)] flex items-center justify-center text-[var(--foreground)] hover:bg-[var(--accent)] cursor-pointer"><Plus className="h-3.5 w-3.5" /></button>
        </div>
        <p id="hint-guests" className="text-[11px] text-[var(--muted-foreground)]">5 to 2,000 guests</p>
        {guestsErr && <p id="err-guests" role="alert" className="text-xs text-[var(--devil)]">{guestsErr}</p>}
      </div>
    </div>
  );
}

function BudgetAndOptionalFields({ value, budgetErr, onUpdate }: {
  value: EventInput; budgetErr?: string; onUpdate: (n: EventInput) => void;
}) {
  const perGuest = value.guests > 0 && value.budget > 0 ? Math.round(value.budget / value.guests) : 0;
  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="event-budget" className="block text-xs font-medium text-[var(--muted-foreground)]">Budget (₹) <span className="text-[var(--devil)]">*</span></label>
          {perGuest > 0 && (
            <span className="font-mono text-[11px] px-2 py-0.5 rounded-full border tabular-nums" style={{ backgroundColor: "var(--mastermind-tint)", color: "var(--mastermind)", borderColor: "var(--mastermind-border)" }}>
              {formatInr(perGuest)} per guest
            </span>
          )}
        </div>
        <div className="relative">
          <IndianRupee className="h-3.5 w-3.5 text-[var(--muted-foreground)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input id="event-budget" type="text" inputMode="numeric" value={value.budget ? formatIndianDigits(String(value.budget)) : ""} aria-invalid={Boolean(budgetErr)} aria-describedby={budgetErr ? "err-budget" : undefined}
            onChange={(e) => { const d = e.target.value.replace(/\D/g, ""); onUpdate({ ...value, budget: d ? Math.min(MAX_BUDGET, Number(d)) : 0 }); }}
            placeholder="60,000" className="w-full min-h-11 rounded-lg border border-[var(--border-illustration)] bg-[var(--illustration)] pl-8 pr-3 py-2 text-sm font-mono tabular-nums text-[var(--foreground)] focus:outline-none focus:border-[var(--ring)]"
          />
        </div>
        {budgetErr && <p id="err-budget" role="alert" className="text-xs text-[var(--devil)]">{budgetErr}</p>}
      </div>

      <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-[var(--border)]">
        <div className="space-y-1">
          <label htmlFor="event-city" className="block text-[11px] font-medium text-[var(--muted-foreground)]">City</label>
          <input id="event-city" type="text" maxLength={60} value={value.city} onChange={(e) => onUpdate({ ...value, city: e.target.value })} placeholder="Bengaluru" className="w-full min-h-10 rounded-lg border border-[var(--border-illustration)] bg-[var(--illustration)] px-2.5 py-1.5 text-xs text-[var(--foreground)] focus:outline-none focus:border-[var(--ring)]" />
        </div>
        <div className="space-y-1">
          <label htmlFor="event-start" className="block text-[11px] font-medium text-[var(--muted-foreground)]">Start time</label>
          <input id="event-start" type="time" value={value.startTime} onChange={(e) => onUpdate({ ...value, startTime: e.target.value })} className="w-full min-h-10 rounded-lg border border-[var(--border-illustration)] bg-[var(--illustration)] px-2 py-1.5 text-xs font-mono tabular-nums text-[var(--foreground)] focus:outline-none focus:border-[var(--ring)]" />
        </div>
        <div className="space-y-1">
          <label htmlFor="event-duration" className="block text-[11px] font-medium text-[var(--muted-foreground)]">Duration</label>
          <select id="event-duration" value={value.durationHours} onChange={(e) => onUpdate({ ...value, durationHours: Number(e.target.value) })} className="w-full min-h-10 rounded-lg border border-[var(--border-illustration)] bg-[var(--illustration)] px-2 py-1.5 text-xs text-[var(--foreground)] focus:outline-none focus:border-[var(--ring)]">
            {DURATION_OPTIONS.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <label htmlFor="event-notes" className="block text-[11px] font-medium text-[var(--muted-foreground)]">Constraints &amp; notes</label>
          <span className="text-[11px] font-mono text-[var(--muted-foreground)] tabular-nums">{(value.notes || "").length}/300</span>
        </div>
        <textarea id="event-notes" rows={2} maxLength={300} value={value.notes} onChange={(e) => onUpdate({ ...value, notes: e.target.value })} placeholder="DJ and stage lighting, vegetarian food" className="w-full rounded-lg border border-[var(--border-illustration)] bg-[var(--illustration)] px-3 py-2 text-xs text-[var(--foreground)] resize-none focus:outline-none focus:border-[var(--ring)]" />
      </div>
    </>
  );
}

/** Accessible FR1 Event Brief input form paired with the Pre-Flight Highlights panel. */
export function EventForm({ value, onChange, onSubmit, onUserInteract, disabled }: {
  value: EventInput; onChange: (next: EventInput) => void; onSubmit: () => void; onUserInteract?: () => void; disabled?: boolean;
}) {
  const [showCustomType, setShowCustomType] = useState(!EVENT_CHIPS.slice(0, 5).includes(value.eventType));
  const [touched, setTouched] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const errors = validateBrief(value, today);
  const isValid = Object.keys(errors).length === 0;

  const update = (next: EventInput) => { onUserInteract?.(); onChange(next); };
  const selectChip = (chip: string) => {
    onUserInteract?.();
    if (chip === "Other") {
      setShowCustomType(true);
      if (EVENT_CHIPS.slice(0, 5).includes(value.eventType)) update({ ...value, eventType: "" });
      return;
    }
    setShowCustomType(false);
    const durMap: Record<string, number> = { "College fest": 8, Workshop: 6 };
    update({ ...value, eventType: chip, durationHours: durMap[chip] ?? 4 });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[410px_1fr] divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-illustration)]">
      <form
        onSubmit={(e) => { e.preventDefault(); onUserInteract?.(); setTouched(true); if (isValid && !disabled) onSubmit(); }}
        onFocus={() => onUserInteract?.()}
        className="p-5 sm:p-6 space-y-4 bg-[var(--card)]"
        noValidate
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-base font-semibold tracking-tight text-[var(--card-foreground)] truncate">{value.eventType || "Custom Event Brief"}</h2>
            <p className="text-xs text-[var(--muted-foreground)] truncate">{value.city || "India"} · {value.guests || 0} guests</p>
          </div>
          <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[var(--secondary)] text-[var(--muted-foreground)] border border-[var(--border-illustration)] shrink-0">INR · ₹</span>
        </div>

        <EventTypeGroup eventType={value.eventType} showCustomType={showCustomType} error={touched ? errors.eventType : undefined} onSelectChip={selectChip} onChangeCustom={(n) => update({ ...value, eventType: n })} />
        <DateAndGuestsRow value={value} today={today} dateErr={touched ? errors.date : undefined} guestsErr={touched ? errors.guests : undefined} onUpdate={update} />
        <BudgetAndOptionalFields value={value} budgetErr={touched ? errors.budget : undefined} onUpdate={update} />

        <button type="submit" disabled={disabled || !isValid} className="w-full min-h-11 rounded-lg bg-[var(--primary)] text-[var(--primary-foreground)] py-2.5 px-4 text-sm font-medium flex items-center justify-center gap-2 hover:opacity-92 disabled:opacity-45 disabled:cursor-not-allowed transition-[opacity,transform] cursor-pointer">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          Assemble the trio
        </button>
      </form>
      <EventPreFlightPane value={value} />
    </div>
  );
}
