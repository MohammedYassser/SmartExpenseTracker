import { getErrorCode, toConnectionErrorMessage } from '@/lib/withTimeout';
import type { BudgetInput, PersistentBudget } from '@/models/Budget';

export const MIN_BUDGET_YEAR = 2000;
export const MAX_BUDGET_YEAR = 2100;
export const MAX_BUDGET_AMOUNT = 1_000_000_000;

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export interface BudgetPeriod {
  month: number; // 1-12
  year: number;
}

export function currentPeriod(today = new Date()): BudgetPeriod {
  return { month: today.getMonth() + 1, year: today.getFullYear() };
}

export function formatPeriod({ month, year }: BudgetPeriod): string {
  return `${MONTH_NAMES[month - 1] ?? '?'} ${year}`;
}

/** Moves a period by whole months, e.g. shiftPeriod({12, 2026}, 1) -> {1, 2027}. */
export function shiftPeriod({ month, year }: BudgetPeriod, months: number): BudgetPeriod {
  const index = year * 12 + (month - 1) + months;
  return { month: (index % 12) + 1, year: Math.floor(index / 12) };
}

export function isValidPeriod({ month, year }: BudgetPeriod): boolean {
  return Number.isInteger(month) && month >= 1 && month <= 12
    && Number.isInteger(year) && year >= MIN_BUDGET_YEAR && year <= MAX_BUDGET_YEAR;
}

export function isSamePeriod(a: BudgetPeriod, b: BudgetPeriod): boolean {
  return a.month === b.month && a.year === b.year;
}

/** Parses the amount text from the form. Returns null when it is not a positive number. */
export function parseBudgetAmount(text: string): number | null {
  const trimmed = text.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const value = Number(trimmed);
  return Number.isFinite(value) && value > 0 && value <= MAX_BUDGET_AMOUNT ? value : null;
}

/** True when the user already has a budget for this category in this month/year. */
export function findDuplicateBudget(input: BudgetInput, budgets: PersistentBudget[], excludeId?: string): PersistentBudget | undefined {
  return budgets.find((budget) =>
    budget.id !== excludeId
    && budget.categoryId === input.categoryId
    && budget.month === input.month
    && budget.year === input.year);
}

export interface BudgetFormErrors {
  categoryId?: string;
  amount?: string;
  period?: string;
}

/** Validates a budget before saving. Returns an empty object when valid. */
export function validateBudgetInput(
  input: { categoryId: string | null; amountText: string; month: number; year: number },
  budgets: PersistentBudget[],
  knownCategoryIds: string[],
  excludeId?: string,
): BudgetFormErrors {
  const errors: BudgetFormErrors = {};
  if (!input.categoryId) errors.categoryId = 'Please select a category.';
  else if (!knownCategoryIds.includes(input.categoryId)) errors.categoryId = 'This category no longer exists. Please choose another.';

  if (!input.amountText.trim()) errors.amount = 'Budget amount is required.';
  else if (parseBudgetAmount(input.amountText) === null) {
    errors.amount = 'Enter an amount greater than 0 with up to 2 decimal places.';
  }

  const period = { month: input.month, year: input.year };
  if (!isValidPeriod(period)) errors.period = 'Please choose a valid month and year.';
  else if (input.categoryId && findDuplicateBudget({ categoryId: input.categoryId, amount: 0, ...period }, budgets, excludeId)) {
    errors.period = `You already have a budget for this category in ${formatPeriod(period)}.`;
  }
  return errors;
}

/** Turns Supabase/Postgres errors into messages a user can act on. */
export function toBudgetErrorMessage(error: unknown, fallback: string): string {
  const connection = toConnectionErrorMessage(error);
  if (connection) return connection;
  const code = getErrorCode(error);
  if (code === '23505') return 'You already have a budget for this category in that month.';
  if (code === '23503') return 'The selected category no longer exists. Please choose another.';
  if (code === '23514') return 'Please check the amount, month and year.';
  if (code === '42501') return 'You do not have permission to change this budget.';
  if (code === '42P01' || code === 'PGRST205') return 'The budgets table is missing in the database.';
  return fallback;
}
