export const REQUEST_TIMEOUT_MS = 10_000;

/** Thrown when Supabase does not answer in time (e.g. the phone is offline). */
export class RequestTimeoutError extends Error {
  readonly code = 'TIMEOUT';
  constructor() {
    super('Request timed out.');
    this.name = 'RequestTimeoutError';
  }
}

/**
 * Runs a Supabase request with a time limit. Offline requests can otherwise hang for a long time
 * without an error. The signal cancels the HTTP request when the limit is reached.
 */
export async function withTimeout<T>(run: (signal: AbortSignal) => PromiseLike<T>, ms = REQUEST_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new RequestTimeoutError());
    }, ms);
  });
  try {
    return await Promise.race([Promise.resolve(run(controller.signal)), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

/** Reads the error code from Supabase/Postgres errors (or our timeout error). */
export function getErrorCode(error: unknown): string {
  return typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
}

/** Reads the message from any error-like object (Supabase errors are not always Error instances). */
export function getErrorMessage(error: unknown): string {
  return typeof error === 'object' && error !== null && 'message' in error ? String((error as { message: unknown }).message) : '';
}

/** Messages for failures that are the same for every table: timeout and network. */
export function toConnectionErrorMessage(error: unknown): string | null {
  if (getErrorCode(error) === 'TIMEOUT') return 'Request timed out. Check your connection and try again.';
  if (/network|fetch|abort/i.test(getErrorMessage(error))) return 'Network error. Check your connection and try again.';
  return null;
}
