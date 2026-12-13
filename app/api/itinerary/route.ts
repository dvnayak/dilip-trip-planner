import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";
import { SYSTEM_PROMPT, buildTripPrompt } from "@/lib/prompts";
import { Itinerary, TripRequest } from "@/lib/schemas";

/** A long plan can take a while; give Gemini room before Vercel cuts us off. */
export const maxDuration = 60;

/**
 * POST /api/itinerary
 *
 * Takes the trip form's answers, asks Gemini for a day-by-day plan, and
 * returns it only if it matches the Itinerary schema. Server only: the API
 * key never leaves this side.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const parsed = TripRequest.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Some details need fixing.",
        fields: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  try {
    const { output } = await generateText({
      model: google(GEMINI_MODEL),
      output: Output.object({ schema: Itinerary }),
      system: SYSTEM_PROMPT,
      prompt: buildTripPrompt(parsed.data),
      maxOutputTokens: 6000,
    });
    return Response.json({ itinerary: output, model: GEMINI_MODEL });
  } catch (error) {
    return Response.json(
      { error: describeGeminiError(error) },
      { status: 502 },
    );
  }
}
