import { google } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";

const QuoteSchema = z.object({
  quote: z.string().min(1).describe("The quote itself, without quotation marks"),
  author: z.string().min(1).describe("The famous person who said or wrote it"),
});

/**
 * POST /api/quote
 *
 * Asks Gemini for one well-known quote from a famous personality: a simple
 * way to check the connection from the landing page. POST, so it only runs
 * when someone clicks the button (never on prefetch or at build time).
 */
export async function POST() {
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  try {
    const { output } = await generateText({
      model: google(GEMINI_MODEL),
      output: Output.object({ schema: QuoteSchema }),
      system:
        "You share inspiring quotes. Reply with one real, well-known, short quote from a famous personality, with the correct author. Only quotes you are confident are accurately attributed. Pick a different person each time.",
      prompt: "Give me a quote.",
      maxOutputTokens: 200,
    });
    return Response.json({ ...output, model: GEMINI_MODEL });
  } catch (error) {
    return Response.json(
      { error: describeGeminiError(error) },
      { status: 502 },
    );
  }
}
