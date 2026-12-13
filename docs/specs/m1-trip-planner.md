# Spec: Trip form → day-by-day itinerary

**Milestone:** M1 · **Status:** Approved

## 1. Why
As a domestic or international traveller, I want to enter where, when and how I'd like to travel in India, so that I get a realistic day-by-day plan that suits the season, my group and my budget.

## 2. Done when
<!-- Drafted by the AI from your notes: edit freely before approving. -->
- [ ] When I open the home page, I see a trip form with: Region or cities, Month, Days, Travelers, Budget (INR) and Interests.
- [ ] When I submit *Rajasthan · December · 7 days · 2 adults, 1 senior · ₹1,50,000 · Forts, food*, I see a trip title, a summary, one card per day (city, theme, morning, afternoon, evening, travel, estimated cost) and a list of tips.
- [ ] Every cost on the page is labelled as an estimate, never as a fixed price.
- [ ] When I leave a field empty or enter an invalid number (e.g. 0 days), I see which field needs fixing, and no AI call is made.
- [ ] When Gemini fails (no key, quota, timeout), I see a friendly message instead of a crash, and my form entries stay filled in.

## 3. Not now
- Chat or follow-up questions (the form collects the details up front)
- Travel times and seasons from `data/*.json` (the files don't exist yet; see Known gaps)
- Saving, sharing, exporting or editing itineraries
- Maps, images, bookings, live prices or currency conversion
- Several agents working together (later milestones)
- New dependencies, a database, auth or analytics

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan

```mermaid
flowchart LR
  F["🌐 TripForm<br/>(client)"] -- "POST /api/itinerary<br/>TripRequest JSON" --> R["🔒 Route handler<br/>validate → prompt"]
  R -- "SYSTEM_PROMPT + trip details<br/>+ API key" --> G["✨ Gemini<br/>structured output"]
  G -- "Itinerary JSON" --> R
  R -- "checked against Zod Itinerary" --> F
  F --> C["🗂️ Day cards + tips"]
```

- **Files:**
  - `lib/schemas.ts` (new): the Zod schemas `TripRequest` and `Itinerary`, plus their TypeScript types. No secrets, so the form can reuse them.
  - `lib/prompts.ts` (new): `SYSTEM_PROMPT` (your prompt, word for word, plus the one added line in decision 2) and `buildTripPrompt(request)`, which turns the form values into the user message.
  - `app/api/itinerary/route.ts` (new): `POST`. It validates the body with `TripRequest`, checks the key, calls Gemini with `Output.object({ schema: Itinerary })` and returns the itinerary. Error messages reuse `lib/gemini-errors.ts`. `maxDuration = 60`, because a 7-day plan can take a while.
  - `components/trip-form.tsx` (new, `"use client"`): the six fields, a submit button with a loading state, and field and server errors.
  - `components/itinerary-view.tsx` + `components/day-card.tsx` (new, presentational): the title, summary, one card per day and the tips list.
  - `app/page.tsx` (changed): shows the trip form under the heading. Gets a changelog entry for M1. The quote button stays.
  - `README.md`, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md` (changed): add `POST /api/itinerary` to the command lists.
- **Data shapes:**
  ```ts
  TripRequest = {
    region: string        // "Rajasthan", or "Delhi, Agra, Jaipur": required
    startCity?: string    // optional: where the trip starts, e.g. "Mumbai"
    month: "January" … "December"
    days: int 1–14
    travelers: string     // "2 adults, 1 senior": ages and mobility in the user's words
    budgetINR: int > 0    // the trip's total budget
    interests: string     // "Forts, food"
  }

  Itinerary = {
    tripTitle: string
    summary: string
    days: [{
      day: int
      city: string
      theme: string
      morning: string
      afternoon: string
      evening: string
      travel: { mode: string, from: string, to: string, hours: number } // hours 0 = no travel that day
      estCostINR: int     // estimate for the whole group for that day; the UI shows it as "≈ ₹… (estimate)"
    }]
    tips: string[]
  }
  ```
- **Model call:** `generateText` with `model: google(GEMINI_MODEL)`, `system: SYSTEM_PROMPT`, a prompt made from the form values, and `output: Output.object({ schema: Itinerary })`. The SDK checks the reply against the Zod schema, so no regex is needed. Model ID: `GEMINI_MODEL` as it stands (`gemini-3.5-flash-lite`), unchanged.

### Decisions (approved 2026-12-12)
1. **Model:** keep `GEMINI_MODEL` as it is, `gemini-3.5-flash-lite`. `lib/model.ts` is not touched.
2. **One-shot form, no questions back.** Every field except Starting city is required, and `SYSTEM_PROMPT` gets this line appended: *"In this app every detail comes from a form and you cannot ask questions: if something is unclear, make a sensible assumption and state it in tips."*
3. **Starting city:** added as an optional seventh field. Mobility needs go in Travelers, whose placeholder says so.
4. **Prices:** `estCostINR` stays one whole number, shown as "≈ ₹… (estimate)". The summary and tips may still give ranges in prose.
5. **Day limit:** 1–14 days.

### Known gaps
- **Travel times and seasons come from the model's memory, not from `data/*.json`.** `docs/critic-checklist.md` and the project rules want reference data for these, but `india-travel-times.json` and `india-seasons.json` aren't in the repo yet. Until they are, `travel.hours` and the season advice are the model's estimates, and we'll say so on the page. Once the files arrive, a follow-up spec will feed them into the prompt.

## 5. Tasks
<!-- One at a time. After each: npm run lint && npm run build (with no API key set). -->
- [x] **1. Schemas:** add `lib/schemas.ts` with `TripRequest` and `Itinerary`. *Check:* build passes.
- [x] **2. Prompt:** add `lib/prompts.ts` with `SYSTEM_PROMPT` and `buildTripPrompt()`. *Check:* build passes.
- [x] **3. API route:** add `POST /api/itinerary`: validate the body (400 with field errors), check for a missing key (503), call Gemini with structured output, map Gemini errors to friendly messages (502). *Check:* build passes; `curl` with the Rajasthan example returns an itinerary as JSON, and with `days: 0` returns 400.
- [x] **4. Form:** add `components/trip-form.tsx` and show it on the home page. On submit it shows the raw result or the error. *Check:* build passes; empty fields are flagged in the browser.
- [x] **5. Cards:** add `day-card.tsx` and `itinerary-view.tsx`, and render the result as a summary, day cards and tips, with costs labelled as estimates. *Check:* build passes; the Rajasthan example looks right on desktop and on a phone-sized screen.
- [x] **6. Wrap up:** add the M1 changelog entry and the docs updates (README + the three rules files). *Check:* lint + build pass; go through every "Done when" line and `docs/critic-checklist.md`.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes (data-file item recorded as a known gap above)
- [x] `npm run lint` and `npm run build` pass (build run with no API key set)
