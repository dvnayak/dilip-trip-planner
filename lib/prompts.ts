/**
 * What we tell the model when planning a trip, and when chatting about one.
 *
 * Kept apart from the routes so the wording is easy to find and change.
 */

import {
  NO_PREFERENCE,
  type Itinerary,
  type Mobility,
  type Travelers,
  type TripRequest,
} from "@/lib/schemas";

/** The planner's standing instructions, shared by the form and the chat. */
export const PLANNER_PROMPT = `You are an India travel planner for international and domestic
travelers. Before planning, ask for anything missing: travel month,
number of days, starting city, travelers (ages, mobility), budget
in INR or USD, and interests. Account for season (monsoon, summer
heat, winter fog), realistic travel times between cities, and rest
days. Answer with a short day-by-day plan. Never invent prices as
facts; give ranges and say they are estimates.`;

/**
 * For POST /api/itinerary. The details arrive from a form, so the model has
 * no way to ask a follow-up question.
 */
export const SYSTEM_PROMPT = `${PLANNER_PROMPT}

In this app every detail comes from a form and you cannot ask questions:
if something is unclear, make a sensible assumption and state it in tips.
If you don't know a fact (a travel time, whether a place is open in that
month, a price), don't make it up: give your best rough estimate, say in
tips that it needs checking, and prefer well-known places you are sure of.`;

/**
 * For POST /api/chat: the planner, told about the plan the traveller already
 * has, so follow-up answers are about this trip.
 */
export function buildChatSystemPrompt(trip: TripRequest, itinerary: Itinerary) {
  return `${PLANNER_PROMPT}

The traveler has already received the itinerary below and is now asking
follow-up questions about it. Answer briefly and about this trip: name the
days and cities you mean. If they want a change, describe the changed day or
days in words; the plan on their screen will not change. A short clarifying
question is fine. Costs and travel times are estimates; say so. If you don't
know something, say so instead of guessing. Write plain sentences and short
lists with no Markdown symbols such as #, * or **.

Travelers: ${describeTravelers(trip.travelers)}
Travel between cities: ${describeMobility(trip.mobility)}
Interests: ${describeInterests(trip.interests)}

Trip details from the form (JSON):
${JSON.stringify(trip)}

Their itinerary (JSON):
${JSON.stringify(itinerary)}`;
}

/** "2 adults, 1 child under 12, 1 senior aged 60+": empty groups left out. */
export function describeTravelers({ adults, kids, seniors }: Travelers) {
  const parts = [
    adults && `${adults} ${adults === 1 ? "adult" : "adults"}`,
    kids && `${kids} ${kids === 1 ? "child" : "children"} under 12`,
    seniors && `${seniors} ${seniors === 1 ? "senior" : "seniors"} aged 60+`,
  ];
  return parts.filter(Boolean).join(", ");
}

/** How the traveller wants to move between cities, as an instruction. */
export function describeMobility(mobility: Mobility) {
  if (mobility.includes(NO_PREFERENCE)) {
    return "no preference; pick whatever is most practical (train, road, flight or boat)";
  }
  const modes = mobility.join(", ").toLowerCase();
  return `by ${modes} only, where practical; if a leg can't reasonably be done that way, use the best alternative and say why in tips`;
}

/** The traveller's interests, or a request for a balanced mix. */
export function describeInterests(interests: TripRequest["interests"]) {
  if (interests.includes(NO_PREFERENCE)) {
    return "no particular preference; plan a balanced mix of sights, culture, nature and food";
  }
  return interests.join(", ");
}

/** Turns the form's values into the message we send with the request. */
export function buildTripPrompt(request: TripRequest) {
  const lines = [
    `Region or cities: ${request.region}`,
    `Month of travel: ${request.month}`,
    `Number of days: ${request.days}`,
    `Travelers: ${describeTravelers(request.travelers)}`,
    `Total budget: ${request.budgetINR} INR for the whole group`,
    `Travel between cities: ${describeMobility(request.mobility)}`,
    `Interests: ${describeInterests(request.interests)}`,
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
