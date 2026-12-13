import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
  isTimeout,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";

// Give up on Gemini after 20 s and show a friendly message, well before
// Vercel would stop the function at maxDuration.
export const maxDuration = 30;
const GEMINI_TIMEOUT_MS = 20_000;

const DestinationSchema = z.object({
  city: z.string().min(1).describe("The city's name"),
  state: z.string().min(1).describe("The state or union territory it is in"),
  tagline: z
    .string()
    .min(1)
    .describe("One sentence on why the city is worth a visit"),
  attractions: z
    .array(
      z.object({
        name: z
          .string()
          .min(1)
          .describe("A real, well-known tourist spot in or near the city"),
        description: z
          .string()
          .min(1)
          .describe("One short sentence on what makes it special"),
      }),
    )
    .min(3)
    .max(5),
  bestTimeToVisit: z.object({
    months: z
      .string()
      .min(1)
      .describe("The best months to visit, as a range, e.g. October to March"),
    reason: z
      .string()
      .min(1)
      .describe("One short sentence on why: weather, festivals or crowds"),
  }),
});

/**
 * Picked at random on each click, so Gemini doesn't suggest the same city
 * every time. These are broad areas, not travel facts.
 */
const REGIONS = [
  "North India",
  "South India",
  "East India",
  "West India",
  "Central India",
  "Northeast India",
  "the Himalayas",
  "India's coast",
] as const;

/**
 * POST /api/destination
 *
 * Asks Gemini for one popular Indian city and its top tourist spots: a
 * simple way to check the connection from the landing page. POST, so it
 * only runs when someone clicks the button (never on prefetch or at build
 * time).
 */
export async function POST() {
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  const region = REGIONS[Math.floor(Math.random() * REGIONS.length)];

  try {
    const { output } = await generateText({
      model: google(GEMINI_MODEL),
      output: Output.object({ schema: DestinationSchema }),
      system:
        "You are an India travel guide. Suggest one popular tourist city in India and its top tourist attractions. Only name real, well-known places you are confident exist in or near that city. Vary your choice: don't always pick the most famous city. Also give the best months of the year to visit and why, accounting for monsoon, summer heat and winter fog; if the city is good year-round, say so.",
      prompt: `Show me a top destination in ${region}, with 4 of its top tourist attractions and the best time of year to visit.`,
      maxOutputTokens: 800,
      abortSignal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    });
    return Response.json({ ...output, model: GEMINI_MODEL });
  } catch (error) {
    return Response.json(
      { error: describeGeminiError(error) },
      { status: isTimeout(error) ? 504 : 502 },
    );
  }
}
