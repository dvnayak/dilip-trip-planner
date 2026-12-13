import { google } from "@ai-sdk/google";
import {
  convertToModelMessages,
  streamText,
  validateUIMessages,
  type UIMessage,
} from "ai";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";
import { buildChatSystemPrompt } from "@/lib/prompts";
import {
  ChatContext,
  MAX_CHAT_HISTORY,
  MAX_CHAT_MESSAGE_CHARS,
} from "@/lib/schemas";

/** A long answer can take a while; give Gemini room before Vercel cuts us off. */
export const maxDuration = 60;

/** All the text a message contains, ignoring any non-text parts. */
function textOf(message: UIMessage) {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
}

/**
 * POST /api/chat
 *
 * Follow-up questions about an itinerary. The browser sends the chat so far
 * plus the trip and plan it's showing; we check them, tell Gemini about the
 * plan, and stream the answer back. Server only: the key never leaves here.
 */
export async function POST(request: Request) {
  let body: { messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const context = ChatContext.safeParse(body);
  if (!context.success) {
    return Response.json(
      { error: "The chat needs a valid trip and itinerary." },
      { status: 400 },
    );
  }

  let messages: UIMessage[];
  try {
    messages = await validateUIMessages({ messages: body.messages });
  } catch {
    return Response.json(
      { error: "The chat messages aren't in the expected format." },
      { status: 400 },
    );
  }

  const last = messages.at(-1);
  if (!last || last.role !== "user" || textOf(last).trim() === "") {
    return Response.json({ error: "Ask a question first." }, { status: 400 });
  }
  if (textOf(last).length > MAX_CHAT_MESSAGE_CHARS) {
    return Response.json(
      { error: `Keep questions under ${MAX_CHAT_MESSAGE_CHARS} characters.` },
      { status: 400 },
    );
  }

  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  const { trip, itinerary } = context.data;
  const result = streamText({
    model: google(GEMINI_MODEL),
    system: buildChatSystemPrompt(trip, itinerary),
    messages: await convertToModelMessages(messages.slice(-MAX_CHAT_HISTORY)),
    maxOutputTokens: 2000,
  });

  // Errors mid-stream reach the browser as this friendly text, never raw details.
  return result.toUIMessageStreamResponse({ onError: describeGeminiError });
}
