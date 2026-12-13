"use client";

import { useState } from "react";
import { ItineraryView } from "@/components/itinerary-view";
import { MAX_TRIP_DAYS, MONTHS, TripRequest } from "@/lib/schemas";
import type { Itinerary } from "@/lib/schemas";

type PlanState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; itinerary: Itinerary; model: string }
  | { status: "error"; message: string };

type FieldErrors = Partial<Record<keyof TripRequest, string>>;

const FIELD = "w-full rounded-lg border border-white/20 bg-slate-950/50 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-amber-200 focus:outline-none";
const LABEL = "block text-left text-xs font-medium uppercase tracking-wider text-white/60";

/** A number from a text box: NaN when it's empty, so Zod reports it. */
function toNumber(value: string) {
  return value.trim() === "" ? Number.NaN : Number(value);
}

/**
 * The trip form: collects the details, then asks our own /api/itinerary
 * route for a plan. The API key stays on the server; this only sends JSON.
 */
export function TripForm() {
  const [region, setRegion] = useState("");
  const [startCity, setStartCity] = useState("");
  const [month, setMonth] = useState<string>("");
  const [days, setDays] = useState("");
  const [travelers, setTravelers] = useState("");
  const [budgetINR, setBudgetINR] = useState("");
  const [interests, setInterests] = useState("");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [state, setState] = useState<PlanState>({ status: "idle" });

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();

    // Check here first, so a half-filled form never costs a model call.
    const parsed = TripRequest.safeParse({
      region,
      startCity: startCity.trim() === "" ? undefined : startCity,
      month,
      days: toNumber(days),
      travelers,
      budgetINR: toNumber(budgetINR),
      interests,
    });

    if (!parsed.success) {
      const errors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof TripRequest | undefined;
        if (key && !errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      setState({ status: "idle" });
      return;
    }

    setFieldErrors({});
    setState({ status: "loading" });

    try {
      const res = await fetch("/api/itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok || !data.itinerary) {
        setState({
          status: "error",
          message: data.error ?? "Something went wrong. Try again.",
        });
        return;
      }
      setState({ status: "done", itinerary: data.itinerary, model: data.model });
    } catch {
      setState({
        status: "error",
        message: "Couldn't reach the server. Is it running?",
      });
    }
  }

  function fieldError(name: keyof TripRequest) {
    const message = fieldErrors[name];
    if (!message) return null;
    return <p className="mt-1 text-left text-xs text-rose-300">{message}</p>;
  }

  return (
    <div className="mt-10">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-white/15 bg-slate-950/40 p-5 text-left backdrop-blur-sm sm:p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className={LABEL} htmlFor="region">
              Region or cities
            </label>
            <input
              id="region"
              className={FIELD}
              value={region}
              onChange={(e) => setRegion(e.target.value)}
              placeholder="Rajasthan"
              aria-invalid={Boolean(fieldErrors.region)}
            />
            {fieldError("region")}
          </div>

          <div>
            <label className={LABEL} htmlFor="startCity">
              Starting city <span className="normal-case">(optional)</span>
            </label>
            <input
              id="startCity"
              className={FIELD}
              value={startCity}
              onChange={(e) => setStartCity(e.target.value)}
              placeholder="Delhi"
            />
            {fieldError("startCity")}
          </div>

          <div>
            <label className={LABEL} htmlFor="month">
              Month
            </label>
            <select
              id="month"
              className={FIELD}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              aria-invalid={Boolean(fieldErrors.month)}
            >
              <option value="">Pick a month</option>
              {MONTHS.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            {fieldError("month")}
          </div>

          <div>
            <label className={LABEL} htmlFor="days">
              Days
            </label>
            <input
              id="days"
              type="number"
              min={1}
              max={MAX_TRIP_DAYS}
              className={FIELD}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              placeholder="7"
              aria-invalid={Boolean(fieldErrors.days)}
            />
            {fieldError("days")}
          </div>

          <div>
            <label className={LABEL} htmlFor="budgetINR">
              Budget (₹ total)
            </label>
            <input
              id="budgetINR"
              type="number"
              min={1}
              className={FIELD}
              value={budgetINR}
              onChange={(e) => setBudgetINR(e.target.value)}
              placeholder="150000"
              aria-invalid={Boolean(fieldErrors.budgetINR)}
            />
            {fieldError("budgetINR")}
          </div>

          <div className="sm:col-span-2">
            <label className={LABEL} htmlFor="travelers">
              Travelers
            </label>
            <input
              id="travelers"
              className={FIELD}
              value={travelers}
              onChange={(e) => setTravelers(e.target.value)}
              placeholder="2 adults, 1 senior (mention any mobility needs)"
              aria-invalid={Boolean(fieldErrors.travelers)}
            />
            {fieldError("travelers")}
          </div>

          <div className="sm:col-span-2">
            <label className={LABEL} htmlFor="interests">
              Interests
            </label>
            <input
              id="interests"
              className={FIELD}
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              placeholder="Forts, food"
              aria-invalid={Boolean(fieldErrors.interests)}
            />
            {fieldError("interests")}
          </div>
        </div>

        <button
          type="submit"
          disabled={state.status === "loading"}
          className="mt-5 w-full rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70"
        >
          {state.status === "loading" ? "Planning your trip…" : "🗺️ Plan my trip"}
        </button>
      </form>

      <div aria-live="polite">
        {state.status === "loading" && (
          <p className="mt-4 text-sm text-white/60">
            Gemini is working out the days. This can take up to a minute.
          </p>
        )}
        {state.status === "error" && (
          <p className="mt-4 rounded-xl border border-rose-300/30 bg-rose-950/50 p-4 text-left text-sm text-rose-100 backdrop-blur-sm">
            {state.message}
          </p>
        )}
        {state.status === "done" && (
          <ItineraryView itinerary={state.itinerary} model={state.model} />
        )}
      </div>
    </div>
  );
}
