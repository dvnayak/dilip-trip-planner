# Spec: Follow-up chat about my itinerary

**Milestone:** M2 · **Status:** Done

> Later change (2026-12-13): on wide screens the chat now sits beside the plan (Form | Plan | Chat) rather than below it. Everything else in this spec is unchanged.

## 1. Why
As a traveller who has just got a day-by-day plan, I want to ask follow-up questions about it, such as "Can day 3 be a rest day?" or "What should my mother avoid in the heat?", so that I can adjust the trip without filling in the form again.

## 2. Done when
<!-- Drafted by the AI from your notes: edit freely before approving. -->
- [x] When I get an itinerary, I see a chat box below it, with a few example questions I can click.
- [x] When I ask *"Can we make day 3 a rest day?"* about the Rajasthan plan, the answer appears word by word as it's written, and it refers to my actual days and cities.
- [x] While an answer is being written I can stop it. When Gemini fails, I see a friendly message and a **Try again** button, and my plan and earlier messages stay on screen.
- [x] When I plan a new trip, the chat starts empty for the new plan.
- [x] I can't send an empty message or one longer than 2,000 characters.

## 3. Not now
- The chat changing the itinerary cards (it can describe changes in words, but the cards stay as planned)
- Saving or sharing the chat; it's gone when the page reloads
- A chat without an itinerary, e.g. on the home page before planning
- Tools, live prices, weather or bookings
- Travel times and seasons from `data/*.json` (still a known gap from M1)
- Several agents working together (later milestones)

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan

```mermaid
sequenceDiagram
  participant B as 🌐 TripChat (useChat)
  participant S as 🔒 /api/chat
  participant G as ✨ Gemini
  B->>S: POST { messages, trip, itinerary }
  S->>S: Zod-check trip + itinerary,<br/>check messages, trim to last 20
  S->>G: streamText(system = planner prompt<br/>+ this trip and plan, messages)
  G-->>S: tokens…
  S-->>B: UI message stream (word by word)
```

- **How the chat knows the plan.** The server keeps nothing between requests. With every message, the browser also sends the trip details and the itinerary it already has. The route checks both with the existing Zod schemas and puts them in the system prompt. Gemini answers about *this* plan, and no database is needed.
- **Files:**
  - `package.json` (changed): add **`@ai-sdk/react`** (4.0.x, made for the installed `ai` 7.1.5). It provides `useChat`. This is the only new dependency.
  - `lib/prompts.ts` (changed): split the prompt so the chat can reuse it.
    - `PLANNER_PROMPT`: your M1 prompt text, unchanged.
    - `SYSTEM_PROMPT` = `PLANNER_PROMPT` + the M1 form note ("you cannot ask questions"). The itinerary route keeps using this, so M1 behaves exactly as now.
    - `buildChatSystemPrompt(trip, itinerary)` = `PLANNER_PROMPT` + a chat note + the trip and plan as JSON. The chat note says: the traveller already has this plan; answer follow-up questions about it briefly; when they want a change, describe the changed day(s) in words; a short clarifying question is fine here; estimates stay estimates.
  - `lib/schemas.ts` (changed): add `ChatContext = { trip: TripRequest, itinerary: Itinerary }`, plus limits: `MAX_CHAT_MESSAGE_CHARS = 2000` and `MAX_CHAT_HISTORY = 20`.
  - `app/api/chat/route.ts` (new): `POST`. Checks `trip` and `itinerary` with `ChatContext` (400 if wrong), checks `messages` with the AI SDK's `validateUIMessages` (400 if wrong), and rejects an over-long last message. Missing key → 503. Keeps only the last 20 messages, then calls `streamText({ model: google(GEMINI_MODEL), system: buildChatSystemPrompt(…), messages: await convertToModelMessages(…), maxOutputTokens: 2000 })` and returns `result.toUIMessageStreamResponse()`. Its `onError` reuses `describeGeminiError`, so the browser only sees a friendly message, never raw error details. `maxDuration = 60`.
  - `components/trip-chat.tsx` (new, `"use client"`): `useChat` with a `DefaultChatTransport` pointing at `/api/chat`, sending `{ trip, itinerary }` with each message. It shows:
    - the messages (text parts only)
    - three clickable example questions while the chat is empty
    - a text box with a character count
    - **Send** while idle, **Stop** while streaming
    - a friendly error with **Try again** (`regenerate()`)
  - `components/trip-form.tsx` (changed): remember the checked trip request next to the itinerary, and render `<TripChat key={…} trip={…} itinerary={…} />` under `<ItineraryView>`. The `key` changes with each new plan, so the chat resets.
  - `app/page.tsx`, `README.md`, `CLAUDE.md`, `AGENTS.md`, `GEMINI.md` (changed): M2 changelog entry; `POST /api/chat` in the command lists and folder tour.
- **Data shapes:**
  ```ts
  // POST /api/chat body (useChat sends messages; we add the rest)
  {
    messages: UIMessage[]        // checked by validateUIMessages; last one ≤ 2,000 chars of text
    trip: TripRequest            // existing M1 schema
    itinerary: Itinerary         // existing M1 schema
  }
  // Response: the AI SDK's UI message stream (text, streamed)
  ```
- **Model call:** `streamText` with `GEMINI_MODEL`, the chat system prompt, and the last 20 messages. Answers are free text: nothing is parsed, so no structured output is needed. The chat note asks for plain sentences and short lists without Markdown symbols, and the UI shows the text with its line breaks kept. A Markdown renderer would be another dependency.

### Decisions (approved 2026-12-13)
1. **Model:** keep `GEMINI_MODEL` = `gemini-3.5-flash-lite`. `lib/model.ts` is not touched.
2. **New dependency:** `@ai-sdk/react` approved.
3. **Quota guard:** messages up to **2,000 characters**, `maxOutputTokens: 2000`, last 20 messages sent to Gemini.

### Known gaps
- Same as M1: travel times and seasons in answers come from the model, not `data/*.json`, which still doesn't exist.
- The browser sends the itinerary with each message, so a determined user could edit it before sending. That only changes *their own* chat answers. It never exposes the key or affects other visitors, so it's acceptable for now.

## 5. Tasks
<!-- One at a time. After each: npm run lint && npm run build (with no API key set). -->
- [x] **1. Dependency:** `npm install @ai-sdk/react@^4.0.201`. *Check:* build passes; `ai` stays at 7.1.5.
- [x] **2. Prompts:** split `lib/prompts.ts` into `PLANNER_PROMPT` + `SYSTEM_PROMPT`, and add `buildChatSystemPrompt`. *Check:* build passes; one M1 plan still comes back as before.
- [x] **3. Schemas:** add `ChatContext` and the two limits to `lib/schemas.ts`. *Check:* build passes.
- [x] **4. Route:** add `POST /api/chat` with the checks, `streamText`, and friendly errors. *Check:* build passes; `curl` with the saved Rajasthan plan streams an answer that mentions its cities; a bad body returns 400.
- [x] **5. Chat UI:** add `components/trip-chat.tsx`: messages, example questions, input with limit, Send/Stop, error with Try again. *Check:* build passes.
- [x] **6. Wire up:** show the chat under the itinerary, and reset it on a new plan. *Check:* in the browser, ask the Rajasthan question and watch it stream; stop one answer; plan a second trip and see an empty chat.
- [x] **7. Wrap up:** M2 changelog entry and docs (README + the three rules files). *Check:* lint + build pass; go through every "Done when" line and `docs/critic-checklist.md`.

## 6. Check
- [x] Every line in "Done when" is true (tried in headless Edge, 2026-12-13)
- [x] `docs/critic-checklist.md` passes (data-file item recorded as a known gap above; the live-link items are checked after the push)
- [x] `npm run lint` and `npm run build` pass (build run with no API key set)
