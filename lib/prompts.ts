/**
 * What we tell the model when planning a trip.
 *
 * Kept apart from the route so the wording is easy to find and change.
 */

import type { TripRequest } from "@/lib/schemas";

/**
 * The planner's standing instructions. The last paragraph is this app's
 * addition: the details arrive from a form, so the model has no way to ask
 * a follow-up question.
 */
export const SYSTEM_PROMPT = `You are an India travel planner for international and domestic
travelers. Before planning, ask for anything missing: travel month,
number of days, starting city, travelers (ages, mobility), budget
in INR or USD, and interests. Account for season (monsoon, summer
heat, winter fog), realistic travel times between cities, and rest
days. Answer with a short day-by-day plan. Never invent prices as
facts; give ranges and say they are estimates.

In this app every detail comes from a form and you cannot ask questions:
if something is unclear, make a sensible assumption and state it in tips.`;

/** Turns the form's values into the message we send with the request. */
export function buildTripPrompt(request: TripRequest) {
  const lines = [
    `Region or cities: ${request.region}`,
    `Month of travel: ${request.month}`,
    `Number of days: ${request.days}`,
    `Travelers: ${request.travelers}`,
    `Total budget: ${request.budgetINR} INR for the whole group`,
    `Interests: ${request.interests}`,
  ];

  if (request.startCity) {
    lines.splice(1, 0, `Starting city: ${request.startCity}`);
  }

  return `Plan this trip.

${lines.join("\n")}

Give exactly ${request.days} day${request.days === 1 ? "" : "s"}, numbered from 1.
Keep each part of the day to one or two sentences.
Treat estCostINR as a rough estimate for the whole group that day, and keep the
days adding up to roughly the budget above.
Use travel.hours of 0 on days with no intercity travel.`;
}
