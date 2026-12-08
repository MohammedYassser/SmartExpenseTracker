import type { Budget } from '@/models/Budget';
import type { Transaction } from '@/models/Transaction';
import type { ReportBudget, ReportCategory, ReportTransaction } from './reportCalculations';

export interface ReportData {
  transactions: ReportTransaction[];
  categories: ReportCategory[];
  budgets: ReportBudget[];
}

function categoryKey(name: string) {
  return name.trim().toLowerCase();
}

export function toReportData(
  transactions: readonly Transaction[],
  budgets: readonly Budget[],
  budgetYear: number,
  budgetMonth: number,
): ReportData {
  const categories = new Map<string, ReportCategory>();
  function addCategory(name: string) {
    const id = categoryKey(name);
    if (id && !categories.has(id)) categories.set(id, { id, name: name.trim() });
    return id || null;
  }

  return {
    transactions: transactions.map((transaction) => ({
      id: transaction.id,
      type: transaction.type,
      amount: transaction.amount,
      categoryId: addCategory(transaction.category),
      date: transaction.date,
      note: transaction.note || null,
    })),
    budgets: budgets.flatMap((budget) => {
      const categoryId = addCategory(budget.category);
      return categoryId ? [{ id: budget.id, categoryId, amount: budget.amount, month: budgetMonth, year: budgetYear }] : [];
    }),
    categories: Array.from(categories.values()),
  };
}
