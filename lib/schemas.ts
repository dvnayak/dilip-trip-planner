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
  travelers: z
    .string()
    .trim()
    .min(2, "Who's travelling? e.g. 2 adults, 1 senior.")
    .max(200),
  budgetINR: z
    .number({ error: "Enter your total budget in rupees." })
    .int("Budget must be a whole number of rupees.")
    .positive("Budget must be more than zero.")
    .max(100_000_000),
  interests: z
    .string()
    .trim()
    .min(2, "What do you enjoy? e.g. forts, food.")
    .max(300),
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
