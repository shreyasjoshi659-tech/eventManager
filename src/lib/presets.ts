import type { EventInput } from "@/lib/types";

export interface PresetSample {
  id: string;
  label: string;
  tagline: string;
  badge: string;
  input: EventInput;
}

function futureDate(daysAhead: number): string {
  const dt = new Date(Date.now() + daysAhead * 86_400_000);
  return dt.toISOString().slice(0, 10);
}

function makePreset(
  id: string,
  label: string,
  tagline: string,
  badge: string,
  daysAhead: number,
  input: Omit<EventInput, "date">
): PresetSample {
  return {
    id,
    label,
    tagline,
    badge,
    input: { ...input, date: futureDate(daysAhead) },
  };
}

/** Returns the 4 sample Indian event presets for one-click demos. */
export function getPresets(): PresetSample[] {
  return [
    makePreset("college-fest", "College fest", "150 guests · Bengaluru · DJ & stage lighting", "₹60,000", 28, {
      eventType: "College fest",
      budget: 60000,
      guests: 150,
      city: "Bengaluru",
      startTime: "10:00",
      durationHours: 8,
      notes: "DJ and stage lighting, vegetarian food",
    }),
    makePreset("workshop", "Workshop", "40 guests · Pune · 1-day hands-on AI lab", "₹24,000", 18, {
      eventType: "Workshop",
      budget: 24000,
      guests: 40,
      city: "Pune",
      startTime: "09:30",
      durationHours: 6,
      notes: "Projector, high-speed Wi-Fi, lunch + coffee breaks",
    }),
    makePreset("birthday-party", "Birthday party", "25 guests · Mumbai · Cake, games & dinner", "₹22,500", 12, {
      eventType: "Birthday party",
      budget: 22500,
      guests: 25,
      city: "Mumbai",
      startTime: "18:00",
      durationHours: 4,
      notes: "Outdoor terrace, vegetarian starters, no loud DJ",
    }),
    makePreset("farewell", "Farewell", "90 guests · Delhi · Evening dinner & awards", "₹55,000", 21, {
      eventType: "Farewell",
      budget: 55000,
      guests: 90,
      city: "Delhi",
      startTime: "17:00",
      durationHours: 4,
      notes: "Photo booth, sashes, dinner buffet",
    }),
  ];
}

export const EVENT_CHIPS = [
  "College fest",
  "Workshop",
  "Birthday party",
  "Farewell",
  "Meetup",
  "Other",
];

export const DURATION_OPTIONS = [
  { value: 2, label: "2 hours" },
  { value: 4, label: "4 hours" },
  { value: 6, label: "6 hours" },
  { value: 8, label: "Full day (8 h)" },
  { value: 48, label: "2 days" },
  { value: 72, label: "3 days" },
];
