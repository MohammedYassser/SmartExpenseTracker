import { useState } from 'react';

import { usePreferences } from '@/context/preferences';
import { formatAmount } from '@/features/reports/formatAmount';
import {
  calculateBudgetSummary,
  calculateCategorySpending,
  calculateTotals,
  filterByMonth,
  type CategorySpending,
} from '@/features/reports/reportCalculations';
import { useReportData } from '@/features/reports/viewmodels/useReportData';
import type { ReportPeriod } from '@/models/Preferences';

export type CategoryReport = CategorySpending;

export function useReportsViewModel() {
  const { preferences } = usePreferences();
  const data = useReportData();
  const [selectedPeriod, setSelectedPeriod] = useState<ReportPeriod | null>(null);
  const period = selectedPeriod ?? preferences.defaultReportPeriod;

  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;
  const monthLabel = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const periodTransactions = period === 'month' ? filterByMonth(data.transactions, year, month) : data.transactions;
  const totals = calculateTotals(periodTransactions);
  const categoryReports = calculateCategorySpending(periodTransactions, data.categories);
  const budget = calculateBudgetSummary(data.budgets, data.transactions, data.categories, year, month);
  const overBudget = budget.items.filter((item) => item.isOverBudget);

  return {
    period,
    setPeriod: setSelectedPeriod,
    periodLabel: period === 'month' ? monthLabel : 'All time',
    monthLabel,
    isLoading: data.isLoading,
    error: data.error,
    showData: data.showData,
    isStale: data.isStale,
    refresh: data.refresh,
    format: (amount: number) => formatAmount(amount, preferences.showDecimals),
    totalIncome: totals.totalIncome,
    totalExpenses: totals.totalExpenses,
    netBalance: totals.balance,
    incomeCount: totals.incomeCount,
    expenseCount: totals.expenseCount,
    totalCount: totals.incomeCount + totals.expenseCount,
    hasAnyTransactions: data.transactions.length > 0,
    categoryReports,
    topCategory: categoryReports[0],
    hasBudgets: budget.items.length > 0,
    totalBudget: budget.totalBudget,
    budgetSpent: budget.totalSpent,
    remainingBudget: budget.remaining,
    overBudget,
    showBudgetAlerts: preferences.budgetAlerts,
  };
}
