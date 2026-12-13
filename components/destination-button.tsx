"use client";

import { useState } from "react";

type Attraction = { name: string; description: string };
type BestTime = { months: string; reason: string };

type DestinationState =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "done";
      city: string;
      state: string;
      tagline: string;
      attractions: Attraction[];
      bestTime: BestTime;
      model: string;
    }
  | { status: "error"; message: string };

/**
 * "Show me a top destination" button: checks the Gemini connection end to
 * end by fetching a popular Indian city and its top tourist spots. The
 * browser only talks to our own /api/destination route; the API key stays
 * on the server.
 */
export function DestinationButton() {
  const [state, setState] = useState<DestinationState>({ status: "idle" });

  async function getDestination() {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/destination", { method: "POST" });
      const data = await res.json();
      if (
        !res.ok ||
        typeof data.city !== "string" ||
        !Array.isArray(data.attractions) ||
        typeof data.bestTimeToVisit?.months !== "string"
      ) {
        setState({
          status: "error",
          message: data.error ?? "Something went wrong. Try again.",
        });
        return;
      }
      setState({
        status: "done",
        city: data.city,
        state: data.state,
        tagline: data.tagline,
        attractions: data.attractions,
        bestTime: data.bestTimeToVisit,
        model: data.model,
      });
    } catch {
      setState({
        status: "error",
        message: "Couldn't reach the server. Is it running?",
      });
    }
  }

  return (
    <div className="mt-8 flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={getDestination}
        disabled={state.status === "loading"}
        className="rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70"
      >
        {state.status === "loading"
          ? "Finding a city…"
          : "📍 Show me a top destination"}
      </button>

      <div aria-live="polite" className="w-full">
        {state.status === "done" && (
          <figure className="rounded-xl border border-white/15 bg-slate-950/40 p-5 text-left backdrop-blur-sm">
            <p className="text-lg font-semibold text-white">
              {state.city}
              <span className="ml-2 text-sm font-normal text-white/55">
                {state.state}
              </span>
            </p>
            <p className="mt-1 text-sm text-white/75">{state.tagline}</p>
            <div className="mt-4 rounded-lg border border-amber-200/25 bg-amber-300/10 px-3 py-2 text-sm">
              <p className="font-medium text-amber-100">
                🗓️ Best time to visit: {state.bestTime.months}
              </p>
              <p className="mt-0.5 text-white/75">{state.bestTime.reason}</p>
              <p className="mt-1 text-xs text-white/45">
                A general guide from the model: check the weather before you
                book.
              </p>
            </div>
            <ul className="mt-4 space-y-2">
              {state.attractions.map((place) => (
                <li key={place.name} className="text-sm">
                  <span className="font-medium text-amber-200">
                    {place.name}
                  </span>
                  <span className="text-white/75">: {place.description}</span>
                </li>
              ))}
            </ul>
            <figcaption className="mt-4 text-xs text-emerald-300">
              ✓ Gemini is connected · {state.model}
            </figcaption>
          </figure>
        )}
        {state.status === "error" && (
          <p className="rounded-xl border border-rose-300/30 bg-rose-950/50 p-4 text-left text-sm text-rose-100 backdrop-blur-sm">
            {state.message}
          </p>
        )}
      </div>
    </div>
  );
}
