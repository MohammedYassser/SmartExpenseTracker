import type { Category } from '@/models/Category';

export const CATEGORY_NAME_MAX_LENGTH = 30;

/** Predefined categories every user gets (stored per user with isCustom = false). */
export const DEFAULT_CATEGORY_NAMES = [
  'Food', 'Transport', 'Shopping', 'Entertainment',
  'Bills', 'Health', 'Education', 'Salary',
] as const;

/** Default names the user does not have yet (case-insensitive). */
export function findMissingDefaultCategories(existing: Category[]): string[] {
  const existingNames = new Set(existing.map((category) => normalizeCategoryName(category.name)));
  return DEFAULT_CATEGORY_NAMES.filter((name) => !existingNames.has(normalizeCategoryName(name)));
}

/** Normalizes a name for duplicate checks: trims, collapses spaces, ignores case. */
export function normalizeCategoryName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Cleans a name before saving: trims and collapses repeated spaces. */
export function cleanCategoryName(name: string): string {
  return name.trim().replace(/\s+/g, ' ');
}

/**
 * Validates a category name. Returns an error message, or null when valid.
 * `excludeId` skips the category being renamed so it does not clash with itself.
 */
export function validateCategoryName(name: string, existing: Category[], excludeId?: string): string | null {
  const cleaned = cleanCategoryName(name);
  if (!cleaned) return 'Category name is required.';
  if (cleaned.length > CATEGORY_NAME_MAX_LENGTH) {
    return `Category name must be ${CATEGORY_NAME_MAX_LENGTH} characters or fewer.`;
  }
  const normalized = normalizeCategoryName(cleaned);
  const duplicate = existing.some((category) => category.id !== excludeId && normalizeCategoryName(category.name) === normalized);
  if (duplicate) return 'A category with this name already exists.';
  return null;
}

/** Predefined categories first, then custom ones, each alphabetically. */
export function sortCategories(categories: Category[]): Category[] {
  return [...categories].sort((a, b) => {
    if (a.isCustom !== b.isCustom) return a.isCustom ? 1 : -1;
    return a.name.localeCompare(b.name);
  });
}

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

/** Turns Supabase/Postgres errors into messages a user can act on. */
export function toCategoryErrorMessage(error: unknown, fallback: string): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : '';
  if (code === 'TIMEOUT') return 'Request timed out. Check your connection and try again.';
  if (code === '23505') return 'A category with this name already exists.';
  if (code === '23503') return 'This category is used by a budget or transaction, so it cannot be deleted.';
  if (code === '23514') return 'Category name cannot be empty.';
  if (code === '42501') return 'You do not have permission to change this category.';
  if (code === '42P01' || code === 'PGRST205') return 'The categories table is missing in the database.';
  // Supabase errors are not always Error instances, so read `message` from any object.
  const message = typeof error === 'object' && error !== null && 'message' in error ? String((error as { message: unknown }).message) : '';
  if (/network|fetch|abort/i.test(message)) return 'Network error. Check your connection and try again.';
  return fallback;
}
