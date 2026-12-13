"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import {
  MAX_CHAT_MESSAGE_CHARS,
  type Itinerary,
  type TripRequest,
} from "@/lib/schemas";

/** All the text a message contains, ignoring any non-text parts. */
function textOf(message: UIMessage) {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
}

/**
 * Our routes answer errors with JSON like {"error": "..."}; the chat hands
 * that back as the error's message. Show just the friendly sentence.
 */
function friendly(error: Error) {
  try {
    const parsed = JSON.parse(error.message);
    if (typeof parsed?.error === "string") return parsed.error;
  } catch {
    // Not JSON: a mid-stream error, already friendly (see app/api/chat).
  }
  return error.message || "Something went wrong. Try again.";
}

/**
 * Follow-up chat about one itinerary. Every message also sends the trip and
 * plan, so /api/chat (which remembers nothing) knows what we're discussing.
 * The parent gives this a new `key` for each new plan, which resets it.
 */
export function TripChat({
  trip,
  itinerary,
}: {
  trip: TripRequest;
  itinerary: Itinerary;
}) {
  const [transport] = useState(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        body: { trip, itinerary },
      }),
  );
  const { messages, sendMessage, status, stop, error, regenerate } = useChat({
    transport,
  });
  const [input, setInput] = useState("");
  const listRef = useRef<HTMLOListElement>(null);

  // On wide screens the messages scroll inside the panel: follow the newest text.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages]);

  const busy = status === "submitted" || status === "streaming";
  const tooLong = input.length > MAX_CHAT_MESSAGE_CHARS;
  const canSend = !busy && input.trim() !== "" && !tooLong;

  const examples = [
    trip.days >= 3
      ? "Can we make day 3 a rest day?"
      : "Can we make the pace more relaxed?",
    `What should we pack for ${trip.month}?`,
    "Where can we eat well without spending much?",
  ];

  function send(text: string) {
    if (busy || text.trim() === "" || text.length > MAX_CHAT_MESSAGE_CHARS) {
      return;
    }
    sendMessage({ text: text.trim() });
    setInput("");
  }

  return (
    <section
      aria-labelledby="trip-chat-title"
      className="rounded-2xl border border-white/15 bg-slate-950/50 p-5 text-left backdrop-blur-sm sm:p-6 lg:sticky lg:top-6 lg:flex lg:max-h-[calc(100vh-3rem)] lg:flex-col"
    >
      <h2
        id="trip-chat-title"
        className="text-sm font-medium uppercase tracking-widest text-amber-200"
      >
        Ask about your trip
      </h2>
      <p className="mt-1 text-sm text-white/60">
        Follow-up questions about this plan. Answers describe changes in
        words; the plan itself stays as it is.
      </p>

      {messages.length === 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {examples.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => send(example)}
              disabled={busy}
              className="rounded-full border border-white/20 bg-white/5 px-3 py-1.5 text-xs text-white/80 transition hover:border-amber-200/60 hover:text-white disabled:opacity-60"
            >
              {example}
            </button>
          ))}
        </div>
      )}

      {messages.length > 0 && (
        <ol
          ref={listRef}
          className="mt-4 space-y-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-1"
        >
          {messages.map((message) => (
            <li
              key={message.id}
              className={
                message.role === "user"
                  ? "ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-amber-300/90 px-4 py-2 text-sm text-slate-950"
                  : "mr-auto max-w-[95%] whitespace-pre-wrap rounded-2xl rounded-bl-sm border border-white/10 bg-white/5 px-4 py-2 text-sm text-white/90"
              }
            >
              <span className="sr-only">
                {message.role === "user" ? "You: " : "Planner: "}
              </span>
              {textOf(message)}
            </li>
          ))}
          {status === "submitted" && (
            <li className="mr-auto text-sm text-white/50">Thinking…</li>
          )}
        </ol>
      )}

      {error && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-rose-300/30 bg-rose-950/50 p-3 text-sm text-rose-100">
          <p className="flex-1">{friendly(error)}</p>
          <button
            type="button"
            onClick={() => regenerate()}
            className="rounded-full border border-rose-200/40 px-3 py-1 text-xs font-medium hover:bg-rose-200/10"
          >
            Try again
          </button>
        </div>
      )}

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send(input);
        }}
        className="mt-4"
      >
        <label htmlFor="trip-chat-input" className="sr-only">
          Your question
        </label>
        <textarea
          id="trip-chat-input"
          rows={2}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            // Enter sends; Shift+Enter adds a new line.
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              send(input);
            }
          }}
          placeholder="e.g. Is day 2 too tiring for my parents?"
          aria-invalid={tooLong}
          className="w-full resize-y rounded-lg border border-white/20 bg-slate-950/50 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-amber-200 focus:outline-none"
        />
        <div className="mt-2 flex items-center justify-between gap-3">
          <p
            className={`text-xs ${tooLong ? "text-rose-300" : "text-white/45"}`}
          >
            {input.length.toLocaleString("en-IN")} /{" "}
            {MAX_CHAT_MESSAGE_CHARS.toLocaleString("en-IN")}
            {tooLong && " · too long to send"}
          </p>
          {busy ? (
            <button
              type="button"
              onClick={() => stop()}
              className="rounded-full border border-white/30 px-5 py-2 text-sm font-semibold text-white hover:bg-white/10"
            >
              ■ Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSend}
              className="rounded-full bg-amber-300 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
