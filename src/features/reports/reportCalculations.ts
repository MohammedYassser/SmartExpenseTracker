import type { PersistentBudget } from '@/models/Budget';
import type { Category } from '@/models/Category';
import type { PersistentTransaction } from '@/models/Transaction';

export type TransactionAmount = Pick<PersistentTransaction, 'type' | 'amount'>;
export type ReportTransaction = Pick<PersistentTransaction, 'id' | 'type' | 'amount' | 'categoryId' | 'date' | 'note'>;
export type ReportCategory = Pick<Category, 'id' | 'name'>;
export type ReportBudget = Pick<PersistentBudget, 'id' | 'categoryId' | 'amount' | 'month' | 'year'>;

export const UNCATEGORIZED_LABEL = 'Uncategorized';

export interface FinancialTotals {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  incomeCount: number;
  expenseCount: number;
}

export interface CategorySpending {
  categoryId: string | null;
  name: string;
  amount: number;
  percentage: number;
}

export interface BudgetUsage {
  budgetId: string;
  categoryId: string;
  categoryName: string;
  budgeted: number;
  spent: number;
  remaining: number;
  percentUsed: number;
  isOverBudget: boolean;
}

export interface BudgetSummary {
  items: BudgetUsage[];
  totalBudget: number;
  totalSpent: number;
  remaining: number;
}

export interface MonthlySummary extends FinancialTotals {
  year: number;
  month: number;
  totalCount: number;
  categorySpending: CategorySpending[];
  topCategory: CategorySpending | undefined;
  largestIncome: ReportTransaction | undefined;
  largestExpense: ReportTransaction | undefined;
}

export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

function toPiastres(amount: number) {
  return Math.round(amount * 100);
}

function fromPiastres(piastres: number) {
  return piastres / 100;
}

function isValidAmount(amount: number) {
  return Number.isFinite(amount) && amount > 0;
}

function roundPercentage(value: number) {
  return Math.round(value * 10) / 10;
}

export function parseTransactionDate(value: string): CalendarDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return null;
  if (day > new Date(year, month, 0).getDate()) return null;
  return { year, month, day };
}

function dateKey(date: CalendarDate) {
  return date.year * 10000 + date.month * 100 + date.day;
}

export function monthIndex(year: number, month: number) {
  return year * 12 + (month - 1);
}

export function filterByMonth<T extends Pick<PersistentTransaction, 'date'>>(
  transactions: readonly T[],
  year: number,
  month: number,
): T[] {
  return transactions.filter((transaction) => {
    const date = parseTransactionDate(transaction.date);
    return date !== null && date.year === year && date.month === month;
  });
}

export function filterByDateRange<T extends Pick<PersistentTransaction, 'date'>>(
  transactions: readonly T[],
  start: string,
  end: string,
): T[] {
  const startDate = parseTransactionDate(start);
  const endDate = parseTransactionDate(end);
  if (!startDate || !endDate) throw new Error('Invalid date range.');
  const from = dateKey(startDate);
  const to = dateKey(endDate);
  if (from > to) throw new Error('The start date must be on or before the end date.');

  return transactions.filter((transaction) => {
    const date = parseTransactionDate(transaction.date);
    if (!date) return false;
    const key = dateKey(date);
    return key >= from && key <= to;
  });
}

export function latestTransactionMonth(
  transactions: readonly Pick<PersistentTransaction, 'date'>[],
): { year: number; month: number } | null {
  let latest: CalendarDate | null = null;
  for (const transaction of transactions) {
    const date = parseTransactionDate(transaction.date);
    if (date && (!latest || monthIndex(date.year, date.month) > monthIndex(latest.year, latest.month))) {
      latest = date;
    }
  }
  return latest ? { year: latest.year, month: latest.month } : null;
}

export function calculateTotals(transactions: readonly TransactionAmount[]): FinancialTotals {
  let incomePiastres = 0;
  let expensePiastres = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const transaction of transactions) {
    if (!isValidAmount(transaction.amount)) continue;
    if (transaction.type === 'income') {
      incomePiastres += toPiastres(transaction.amount);
      incomeCount += 1;
    } else if (transaction.type === 'expense') {
      expensePiastres += toPiastres(transaction.amount);
      expenseCount += 1;
    }
  }

  return {
    totalIncome: fromPiastres(incomePiastres),
    totalExpenses: fromPiastres(expensePiastres),
    balance: fromPiastres(incomePiastres - expensePiastres),
    incomeCount,
    expenseCount,
  };
}

export function calculateCategorySpending(
  transactions: readonly Pick<PersistentTransaction, 'type' | 'amount' | 'categoryId'>[],
  categories: readonly ReportCategory[],
): CategorySpending[] {
  const names = new Map(categories.map((category) => [category.id, category.name.trim()]));
  const totals = new Map<string | null, number>();
  let totalPiastres = 0;

  for (const transaction of transactions) {
    if (transaction.type !== 'expense' || !isValidAmount(transaction.amount)) continue;
    const key = transaction.categoryId && names.has(transaction.categoryId) ? transaction.categoryId : null;
    const piastres = toPiastres(transaction.amount);
    totals.set(key, (totals.get(key) ?? 0) + piastres);
    totalPiastres += piastres;
  }

  return Array.from(totals, ([categoryId, piastres]) => ({
    categoryId,
    name: categoryId ? names.get(categoryId) || UNCATEGORIZED_LABEL : UNCATEGORIZED_LABEL,
    amount: fromPiastres(piastres),
    percentage: totalPiastres > 0 ? roundPercentage(piastres / totalPiastres * 100) : 0,
  })).sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));
}

export function calculateBudgetSummary(
  budgets: readonly ReportBudget[],
  transactions: readonly ReportTransaction[],
  categories: readonly ReportCategory[],
  year: number,
  month: number,
): BudgetSummary {
  const names = new Map(categories.map((category) => [category.id, category.name.trim()]));
  const monthBudgets = budgets.filter((budget) => budget.year === year && budget.month === month);
  const spentByCategory = new Map<string, number>();

  for (const transaction of filterByMonth(transactions, year, month)) {
    if (transaction.type !== 'expense' || !transaction.categoryId || !isValidAmount(transaction.amount)) continue;
    spentByCategory.set(transaction.categoryId, (spentByCategory.get(transaction.categoryId) ?? 0) + toPiastres(transaction.amount));
  }

  let budgetPiastres = 0;
  let spentPiastres = 0;
  const countedCategories = new Set<string>();

  const items = monthBudgets.map((budget) => {
    const budgeted = isValidAmount(budget.amount) ? toPiastres(budget.amount) : 0;
    const spent = spentByCategory.get(budget.categoryId) ?? 0;
    budgetPiastres += budgeted;
    if (!countedCategories.has(budget.categoryId)) {
      countedCategories.add(budget.categoryId);
      spentPiastres += spent;
    }
    return {
      budgetId: budget.id,
      categoryId: budget.categoryId,
      categoryName: names.get(budget.categoryId) || UNCATEGORIZED_LABEL,
      budgeted: fromPiastres(budgeted),
      spent: fromPiastres(spent),
      remaining: fromPiastres(budgeted - spent),
      percentUsed: budgeted > 0 ? roundPercentage(spent / budgeted * 100) : 0,
      isOverBudget: spent > budgeted,
    };
  });

  return {
    items,
    totalBudget: fromPiastres(budgetPiastres),
    totalSpent: fromPiastres(spentPiastres),
    remaining: fromPiastres(budgetPiastres - spentPiastres),
  };
}

function largestOfType(transactions: readonly ReportTransaction[], type: ReportTransaction['type']) {
  let largest: ReportTransaction | undefined;
  for (const transaction of transactions) {
    if (transaction.type !== type || !isValidAmount(transaction.amount)) continue;
    if (!largest || transaction.amount > largest.amount) largest = transaction;
  }
  return largest;
}

export function calculateMonthlySummary(
  transactions: readonly ReportTransaction[],
  categories: readonly ReportCategory[],
  year: number,
  month: number,
): MonthlySummary {
  const monthTransactions = filterByMonth(transactions, year, month);
  const totals = calculateTotals(monthTransactions);
  const categorySpending = calculateCategorySpending(monthTransactions, categories);

  return {
    ...totals,
    year,
    month,
    totalCount: totals.incomeCount + totals.expenseCount,
    categorySpending,
    topCategory: categorySpending[0],
    largestIncome: largestOfType(monthTransactions, 'income'),
    largestExpense: largestOfType(monthTransactions, 'expense'),
  };
}
