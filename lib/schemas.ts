/**
 * The shapes this app agrees on: what the trip form sends, and what the
 * model must send back. Safe to import from client components: no secrets.
 */

import { z } from "zod";

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** Longest trip we plan in one go, so replies stay quick and complete. */
export const MAX_TRIP_DAYS = 14;

/** Most people of one kind (adults, kids or seniors) we plan for. */
export const MAX_TRAVELERS_PER_GROUP = 10;

const travelerCount = z
  .number()
  .int()
  .min(0)
  .max(MAX_TRAVELERS_PER_GROUP, `Up to ${MAX_TRAVELERS_PER_GROUP} of each.`);

/** How many people are going, by age group. */
export const Travelers = z
  .object({
    adults: travelerCount,
    kids: travelerCount.describe("Children under 12"),
    seniors: travelerCount.describe("People aged 60 or over"),
  })
  .refine((t) => t.adults + t.seniors >= 1, {
    message: "Add at least one adult or senior.",
  });

export type Travelers = z.infer<typeof Travelers>;

/** Ways to travel between cities the traveller can pick. */
export const TRAVEL_MODES = ["Flight", "Train", "Road", "Boat"] as const;
export const NO_PREFERENCE = "No preference";

/** Either "No preference" on its own, or one or more travel modes. */
export const Mobility = z
  .array(z.enum([...TRAVEL_MODES, NO_PREFERENCE]))
  .min(1, "Pick how you'd like to travel, or No preference.")
  .refine((m) => !(m.includes(NO_PREFERENCE) && m.length > 1), {
    message: "No preference can't be combined with other choices.",
  })
  .refine((m) => new Set(m).size === m.length, {
    message: "Each choice can only be picked once.",
  });

export type Mobility = z.infer<typeof Mobility>;

/** The kinds of trip the traveller can pick from. */
export const INTERESTS = [
  "Nature",
  "Culture & Heritage",
  "Events",
  "Religious & Spiritual",
  "Recreation & Adventure",
  "Food",
  "Shopping",
] as const;

/** What the trip form sends to POST /api/itinerary. */
export const TripRequest = z.object({
  region: z
    .string()
    .trim()
    .min(2, "Tell us a region or some cities, e.g. Rajasthan.")
    .max(200),
  startCity: z.string().trim().max(100).optional(),
  month: z.enum(MONTHS, { message: "Pick the month you're travelling." }),
  days: z
    .number({ error: `Enter how many days, 1 to ${MAX_TRIP_DAYS}.` })
    .int("Days must be a whole number.")
    .min(1, "A trip needs at least 1 day.")
    .max(MAX_TRIP_DAYS, `We plan up to ${MAX_TRIP_DAYS} days at a time.`),
  travelers: Travelers,
  budgetINR: z
    .number({ error: "Enter your total budget in rupees." })
    .int("Budget must be a whole number of rupees.")
    .positive("Budget must be more than zero.")
    .max(100_000_000),
  mobility: Mobility,
  interests: z
    .array(z.enum([...INTERESTS, NO_PREFERENCE]))
    .min(1, "Pick at least one interest, or No preference.")
    .refine((i) => !(i.includes(NO_PREFERENCE) && i.length > 1), {
      message: "No preference can't be combined with other interests.",
    })
    .refine((i) => new Set(i).size === i.length, {
      message: "Each interest can only be picked once.",
    }),
});

export type TripRequest = z.infer<typeof TripRequest>;

/** How the group moves on a given day. `hours: 0` means they stay put. */
const Travel = z.object({
  mode: z.string().describe("How they travel, e.g. train, car, flight, none"),
  from: z.string().describe("City they leave from, or the same city if staying"),
  to: z.string().describe("City they arrive in"),
  hours: z
    .number()
    .min(0)
    .max(24)
    .describe("Door-to-door travel hours; 0 when there is no travel"),
});

const Day = z.object({
  day: z.number().int().min(1).describe("Day number, starting at 1"),
  city: z.string().describe("Where the group sleeps that night"),
  theme: z.string().describe("A few words naming the day, e.g. Forts and bazaars"),
  morning: z.string(),
  afternoon: z.string(),
  evening: z.string(),
  travel: Travel,
  estCostINR: z
    .number()
    .int()
    .min(0)
    .describe("Rough cost in INR for the whole group that day: an estimate"),
});

/** The day-by-day plan the model must return. */
export const Itinerary = z.object({
  tripTitle: z.string().describe("A short, inviting title for the trip"),
  summary: z
    .string()
    .describe("Two or three sentences on the shape of the trip and the season"),
  days: z.array(Day).min(1),
  tips: z
    .array(z.string())
    .min(1)
    .describe("Practical advice, plus any assumptions made about the request"),
});

export type Itinerary = z.infer<typeof Itinerary>;
export type ItineraryDay = z.infer<typeof Day>;

/** Longest chat message we accept, in characters. */
export const MAX_CHAT_MESSAGE_CHARS = 2000;

/** How many recent chat messages we send to the model with each question. */
export const MAX_CHAT_HISTORY = 20;

/**
 * What the chat sends with every message, so the server (which keeps
 * nothing between requests) knows which trip is being discussed.
 */
export const ChatContext = z.object({
  trip: TripRequest,
  itinerary: Itinerary,
});

export type ChatContext = z.infer<typeof ChatContext>;
