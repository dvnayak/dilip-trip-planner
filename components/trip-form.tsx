"use client";

import { useState } from "react";
import { ChoiceChips } from "@/components/choice-chips";
import { ItineraryView } from "@/components/itinerary-view";
import { TravelerPicker } from "@/components/traveler-picker";
import { TripChat } from "@/components/trip-chat";
import {
  INTERESTS,
  MAX_TRIP_DAYS,
  MONTHS,
  NO_PREFERENCE,
  TRAVEL_MODES,
  TripRequest,
} from "@/lib/schemas";
import type { Itinerary, Mobility, Travelers } from "@/lib/schemas";

const MOBILITY_OPTIONS = [...TRAVEL_MODES, NO_PREFERENCE] as const;
const INTEREST_OPTIONS = [...INTERESTS, NO_PREFERENCE] as const;

/**
 * Once a plan is on its way: form | plan | chat on very wide screens, form on
 * top with plan | chat below on laptops, everything stacked on phones.
 */
const COLUMNS =
  "mt-10 grid items-start gap-6 text-left lg:grid-cols-[minmax(0,1fr)_24rem] xl:grid-cols-[20rem_minmax(0,1fr)_24rem]";
const FORM_COLUMN =
  "lg:col-span-2 xl:sticky xl:top-6 xl:col-span-1 xl:max-h-[calc(100vh-3rem)] xl:overflow-y-auto xl:rounded-2xl xl:[scrollbar-color:rgb(255_255_255/0.25)_transparent] xl:[scrollbar-width:thin]";
type Interest = (typeof INTEREST_OPTIONS)[number];

type PlanState =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "done";
      itinerary: Itinerary;
      model: string;
      /** The checked form values this plan was made from, for the chat. */
      trip: TripRequest;
      /** Changes with every new plan, so the chat starts fresh. */
      planId: number;
    }
  | { status: "error"; message: string };

type FieldErrors = Partial<Record<keyof TripRequest, string>>;

const FIELD =
  "w-full rounded-lg border border-white/20 bg-slate-950/50 px-3 py-2 text-sm text-white placeholder:text-white/40 focus:border-amber-200 focus:outline-none";
const LABEL =
  "block text-left text-xs font-medium uppercase tracking-wider text-white/60";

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
  const [travelers, setTravelers] = useState<Travelers>({
    adults: 2,
    kids: 0,
    seniors: 0,
  });
  const [budgetINR, setBudgetINR] = useState("");
  const [mobility, setMobility] = useState<Mobility>([NO_PREFERENCE]);
  const [interests, setInterests] = useState<Interest[]>([NO_PREFERENCE]);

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
      mobility,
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
      setState({
        status: "done",
        itinerary: data.itinerary,
        model: data.model,
        trip: parsed.data,
        planId: Date.now(),
      });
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

  // Before the first plan the form sits alone in the middle of the page.
  const sideBySide = state.status !== "idle";

  return (
    <div className={sideBySide ? COLUMNS : "mt-10"}>
      <div className={sideBySide ? FORM_COLUMN : ""}>
        <form
          onSubmit={handleSubmit}
          noValidate
          className={`@container mx-auto max-w-2xl rounded-2xl border border-white/15 bg-slate-950/40 p-5 text-left backdrop-blur-sm sm:p-6 ${
            sideBySide ? "xl:max-w-none xl:p-5" : ""
          }`}
        >
          {/* Two fields per row only when the form itself is wide enough */}
          <div className="grid gap-4 @md:grid-cols-2">
            <div className="@md:col-span-2">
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

            <fieldset className="@md:col-span-2">
              <legend className={LABEL}>Travelers</legend>
              <TravelerPicker
                value={travelers}
                onChange={setTravelers}
                invalid={Boolean(fieldErrors.travelers)}
              />
              {fieldError("travelers")}
            </fieldset>

            <fieldset className="@md:col-span-2">
              <legend className={LABEL}>
                Mobility{" "}
                <span className="normal-case">(travel between cities)</span>
              </legend>
              <div className="mt-1">
                <ChoiceChips
                  options={MOBILITY_OPTIONS}
                  value={mobility}
                  onChange={setMobility}
                  exclusive={NO_PREFERENCE}
                  invalid={Boolean(fieldErrors.mobility)}
                />
              </div>
              {fieldError("mobility")}
            </fieldset>

            <fieldset className="@md:col-span-2">
              <legend className={LABEL}>
                Interests <span className="normal-case">(pick any)</span>
              </legend>
              <div className="mt-1">
                <ChoiceChips
                  options={INTEREST_OPTIONS}
                  value={interests}
                  onChange={setInterests}
                  exclusive={NO_PREFERENCE}
                  invalid={Boolean(fieldErrors.interests)}
                />
              </div>
              {fieldError("interests")}
            </fieldset>
          </div>

          <button
            type="submit"
            disabled={state.status === "loading"}
            className={`mt-5 w-full rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70 ${
              // In the narrow left column, keep the button in view for re-planning.
              sideBySide
                ? "xl:sticky xl:bottom-0 xl:shadow-[0_-12px_24px_rgb(2_6_23/0.85)]"
                : ""
            }`}
          >
            {state.status === "loading"
              ? "Planning your trip…"
              : "🗺️ Plan my trip"}
          </button>
        </form>
      </div>

      <div className="min-w-0">
        {/* Status only: a whole itinerary read aloud at once would be too much */}
        <div
          aria-live="polite"
          className={sideBySide ? "" : "mx-auto max-w-2xl"}
        >
          {state.status === "loading" && (
            <p className="mt-4 text-sm text-white/60 lg:mt-0">
              Gemini is working out the days. This can take up to a minute.
            </p>
          )}
          {state.status === "error" && (
            <p className="mt-4 rounded-xl border border-rose-300/30 bg-rose-950/50 p-4 text-left text-sm text-rose-100 backdrop-blur-sm lg:mt-0">
              {state.message}
            </p>
          )}
          {state.status === "done" && (
            <p className="sr-only">
              Your plan is ready: {state.itinerary.tripTitle}. The chat about it
              follows the plan.
            </p>
          )}
        </div>

        {state.status === "done" && (
          <ItineraryView itinerary={state.itinerary} model={state.model} />
        )}
      </div>

      {state.status === "done" && (
        <TripChat
          key={state.planId}
          trip={state.trip}
          itinerary={state.itinerary}
        />
      )}
    </div>
  );
}
