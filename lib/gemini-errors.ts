/**
 * Friendly messages for Gemini problems, shared by the API routes.
 * Server-only: import this from app/api/** only.
 */

export const MISSING_KEY_MESSAGE =
  "GOOGLE_GENERATIVE_AI_API_KEY is not set. Add it to .env.local (laptop) or Vercel → Settings → Environment Variables, then restart or redeploy.";

/** True when the Gemini API key is configured on the server. */
export function hasGeminiKey() {
  return Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}

/**
 * Turns an error from a Gemini call into a message that's safe to show.
 * Uses only the HTTP status code, never the raw error, which may echo
 * request details.
 */
export function describeGeminiError(error: unknown) {
  if (isTimeout(error)) {
    return "Gemini took too long to answer. Please try again.";
  }

  const status =
    typeof error === "object" && error !== null && "statusCode" in error
      ? Number((error as { statusCode?: number }).statusCode)
      : undefined;

  if (status === 400 || status === 401 || status === 403) {
    return "Gemini rejected the API key. Check it in Google AI Studio and paste it again.";
  }
  if (status === 404) {
    return "Gemini doesn't recognise the model in lib/model.ts. Check the model ID in Google AI Studio.";
  }
  if (status === 429) {
    return "Gemini rate limit or quota reached. Wait a minute and try again.";
  }
  return `Gemini call failed${status ? ` (HTTP ${status})` : ""}.`;
}

/** True when a call was cut off by `AbortSignal.timeout(...)`. */
export function isTimeout(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { name?: string }).name === "TimeoutError"
  );
}
