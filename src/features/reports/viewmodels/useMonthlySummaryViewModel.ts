import { usePreferences } from '@/context/preferences';
import { formatAmount } from '@/features/reports/formatAmount';
import {
  calculateBudgetSummary,
  calculateMonthlySummary,
  latestTransactionMonth,
  monthIndex,
  UNCATEGORIZED_LABEL,
  type ReportTransaction,
} from '@/features/reports/reportCalculations';
import { useReportData } from '@/features/reports/viewmodels/useReportData';

export function useMonthlySummaryViewModel(year: number, month: number) {
  const { preferences } = usePreferences();
  const data = useReportData();
  const summary = calculateMonthlySummary(data.transactions, data.categories, year, month);
  const budget = calculateBudgetSummary(data.budgets, data.transactions, data.categories, year, month);
  const names = new Map(data.categories.map((category) => [category.id, category.name]));

  const today = new Date();
  const latest = latestTransactionMonth(data.transactions);
  const latestIndex = Math.max(
    monthIndex(today.getFullYear(), today.getMonth() + 1),
    latest ? monthIndex(latest.year, latest.month) : 0,
  );

  return {
    ...summary,
    netBalance: summary.balance,
    categoryReports: summary.categorySpending,
    isLoading: data.isLoading,
    error: data.error,
    showData: data.showData,
    isStale: data.isStale,
    refresh: data.refresh,
    canGoNext: monthIndex(year, month) < latestIndex,
    budget,
    showBudgetAlerts: preferences.budgetAlerts,
    format: (amount: number) => formatAmount(amount, preferences.showDecimals),
    categoryName: (transaction: ReportTransaction) =>
      (transaction.categoryId && names.get(transaction.categoryId)) || UNCATEGORIZED_LABEL,
  };
}
