/**
 * Network trouble is retried quietly, and whatever still fails is shown in plain words,
 * never as a browser message such as "Failed to fetch".
 */

export const TRY_AGAIN = "We couldn't reach the server. Check your internet and try again.";

/** fetch that tries up to three times when the network drops or the server has a hiccup (5xx). */
export async function fetchSteady(input: string, init?: RequestInit): Promise<Response> {
  let last: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const response = await fetch(input, init);
      if (response.status < 500 || attempt === 2) return response;
    } catch (error) {
      if (init?.signal?.aborted) throw error;
      last = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
  }
  throw last ?? new Error(TRY_AGAIN);
}

/** A message that is safe to show: our own plain sentences pass, technical ones become TRY_AGAIN. */
export function friendlyMessage(error: unknown, fallback = "Something went wrong."): string {
  const text = error instanceof Error ? error.message : "";
  if (!text) return fallback;
  if (/failed to fetch|networkerror|load failed|network request|status \d{3}|aborted|timed? ?out|unexpected token|json|undefined|\[object/i.test(text)) return TRY_AGAIN;
  return text;
}
