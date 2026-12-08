import type { BudgetPeriod } from '@/features/budget/budgetRules';

/** Spending at or above this percentage of the budget shows a warning. */
export const BUDGET_WARNING_PERCENT = 80;

/** The minimum a transaction needs for budget spending. Matches PersistentTransaction. */
export interface SpendingTransaction {
  type: 'income' | 'expense';
  amount: number;
  categoryId: string | null;
  date: string; // YYYY-MM-DD
}

export type BudgetStatusLevel = 'ok' | 'warning' | 'exceeded';

export interface BudgetStatus {
  spent: number;
  remaining: number; // negative when exceeded
  percentUsed: number; // can be above 100
  level: BudgetStatusLevel;
  exceededBy: number; // 0 unless exceeded
}

/** Money is added in whole cents/piastres so 0.1 + 0.2 stays 0.30. */
function toCents(amount: number): number {
  return Math.round(amount * 100);
}

function fromCents(cents: number): number {
  return cents / 100;
}

/** True when a YYYY-MM-DD date falls in the given month and year. */
export function isInPeriod(date: string, { month, year }: BudgetPeriod): boolean {
  const match = /^(\d{4})-(\d{2})-\d{2}/.exec(date);
  return match !== null && Number(match[1]) === year && Number(match[2]) === month;
}

/** Sum of expenses in the budget's category during the budget's month and year. */
export function calculateSpent(
  budget: { categoryId: string; month: number; year: number },
  transactions: SpendingTransaction[],
): number {
  let cents = 0;
  for (const transaction of transactions) {
    if (transaction.type === 'expense'
      && transaction.categoryId === budget.categoryId
      && isInPeriod(transaction.date, budget)) {
      cents += toCents(transaction.amount);
    }
  }
  return fromCents(cents);
}

/** Remaining amount, percentage and warning level for a budget limit and its spending. */
export function getBudgetStatus(budgetAmount: number, spent: number): BudgetStatus {
  const remainingCents = toCents(budgetAmount) - toCents(spent);
  const percentUsed = budgetAmount > 0 ? (spent / budgetAmount) * 100 : 0;
  const level: BudgetStatusLevel = remainingCents < 0 ? 'exceeded'
    : percentUsed >= BUDGET_WARNING_PERCENT ? 'warning'
    : 'ok';
  return {
    spent,
    remaining: fromCents(remainingCents),
    percentUsed,
    level,
    exceededBy: remainingCents < 0 ? fromCents(-remainingCents) : 0,
  };
}

/** Spending and status for one budget. */
export function calculateBudgetStatus(
  budget: { categoryId: string; amount: number; month: number; year: number },
  transactions: SpendingTransaction[],
): BudgetStatus {
  return getBudgetStatus(budget.amount, calculateSpent(budget, transactions));
}

/**
 * Adapts a transaction to SpendingTransaction. Momen's persistent transactions already carry
 * categoryId; the older in-memory ones only have a category name, which is matched to an id.
 */
export function toSpendingTransaction(
  transaction: { type: 'income' | 'expense'; amount: number; date: string; categoryId?: string | null; category?: string },
  findCategoryIdByName: (name: string) => string | null,
): SpendingTransaction {
  const categoryId = transaction.categoryId !== undefined
    ? transaction.categoryId
    : transaction.category ? findCategoryIdByName(transaction.category) : null;
  return { type: transaction.type, amount: transaction.amount, date: transaction.date, categoryId };
}
