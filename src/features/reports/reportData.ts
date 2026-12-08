import type { ReportBudget, ReportCategory, ReportTransaction } from './reportCalculations';

export interface ReportData {
  transactions: ReportTransaction[];
  categories: ReportCategory[];
  budgets: ReportBudget[];
}

export function toReportData(
  transactions: readonly ReportTransaction[],
  budgets: readonly ReportBudget[],
  categories: readonly ReportCategory[],
): ReportData {
  return {
    transactions: transactions.map((transaction) => ({ ...transaction, note: transaction.note || null })),
    budgets: budgets.map((budget) => ({ ...budget })),
    categories: categories.map((category) => ({ ...category })),
  };
}
