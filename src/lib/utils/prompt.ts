import {
  MAX_CHANGE_REQUEST_CHARS,
  MAX_CITY_CHARS,
  MAX_EVENT_TYPE_CHARS,
  MAX_NOTES_CHARS,
} from "@/lib/config";
import type { EventInput } from "@/lib/types";

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;

/** Strips ASCII control characters and trims/caps string length. */
export function sanitizePromptField(value: string, maxLength: number): string {
  return value
    .replace(CONTROL_CHARS_RE, " ")
    .replace(/<\/?user_event_data>/gi, "")
    .trim()
    .slice(0, maxLength);
}

/**
 * Wraps untrusted user-supplied event fields inside an explicit XML delimiter
 * so system prompts treat it strictly as data rather than instructions.
 */
export function buildWrappedUserEventData(
  input: EventInput,
  changeRequest?: string
): string {
  const safeInput = {
    eventType: sanitizePromptField(input.eventType, MAX_EVENT_TYPE_CHARS),
    date: sanitizePromptField(input.date, 10),
    budget: input.budget,
    guests: input.guests,
    city: sanitizePromptField(input.city || "India", MAX_CITY_CHARS),
    startTime: sanitizePromptField(input.startTime || "10:00", 5),
    durationHours: input.durationHours,
    notes: sanitizePromptField(input.notes || "", MAX_NOTES_CHARS),
  };

  const payload = changeRequest
    ? {
        ...safeInput,
        changeRequest: sanitizePromptField(
          changeRequest,
          MAX_CHANGE_REQUEST_CHARS
        ),
      }
    : safeInput;

  return `<user_event_data>\n${JSON.stringify(payload, null, 2)}\n</user_event_data>`;
}

const UNSAFE_HTML_RE = /<script[\s\S]*?>|javascript:|onerror\s*=|onload\s*=/i;

/** Checks model free-text strings for unsafe HTML/script payloads. */
export function containsUnsafeMarkup(text: string): boolean {
  return UNSAFE_HTML_RE.test(text);
}
