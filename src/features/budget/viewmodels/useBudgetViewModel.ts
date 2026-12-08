import { usePreferences } from '@/context/preferences';
import { useBudgets } from '@/context/budgets';
import { useCategories, useCategoryLookup } from '@/context/categories';
import { usePersistentTransactions } from '@/context/persistentTransactions';
import { currentPeriod, isSamePeriod, type BudgetPeriod } from '@/features/budget/budgetRules';
import {
  calculateBudgetStatus,
  getBudgetStatus,
  type BudgetStatus,
} from '@/features/budget/budgetSpending';
import type { PersistentBudget } from '@/models/Budget';

export interface BudgetSummary {
  budget: PersistentBudget;
  categoryName: string;
  status: BudgetStatus;
}

/** Budgets for one month/year, with spending, remaining amount and warning level. */
export function useBudgetViewModel(period: BudgetPeriod = currentPeriod()) {
  const { preferences } = usePreferences();
  const { budgets, isLoading: budgetsLoading, retrievalError: budgetsError, refreshBudgets, deleteBudget, isSaving } = useBudgets();
  const { transactions, isLoading: transactionsLoading, retrievalError: transactionsError, refreshTransactions } = usePersistentTransactions();
  const { categories, isLoading: categoriesLoading, retrievalError: categoriesError, refreshCategories } = useCategories();
  const isLoading = budgetsLoading || categoriesLoading || transactionsLoading;
  const retrievalError = budgetsError ?? categoriesError ?? transactionsError;
  const showTotals = (budgets.length > 0 || (!budgetsLoading && !budgetsError)) && categories.length > 0
    && (transactions.length > 0 || (!transactionsLoading && !transactionsError));
  const findCategory = useCategoryLookup();

  const allSummaries: BudgetSummary[] = budgets.map((budget) => ({
    budget,
    categoryName: findCategory(budget.categoryId)?.name ?? 'Unknown category',
    status: calculateBudgetStatus(budget, transactions),
  }));
  const budgetSummaries = allSummaries.filter((summary) => isSamePeriod(summary.budget, period));

  let totalBudget = 0;
  let totalSpent = 0;
  for (const summary of budgetSummaries) {
    totalBudget += summary.budget.amount;
    totalSpent += summary.status.spent;
  }
  const totalStatus = getBudgetStatus(totalBudget, totalSpent);

  return {
    budgetSummaries,
    totalBudget,
    totalSpent: totalStatus.spent,
    remaining: totalStatus.remaining,
    warningCount: budgetSummaries.filter((summary) => summary.status.level === 'warning').length,
    exceededCount: budgetSummaries.filter((summary) => summary.status.level === 'exceeded').length,
    isLoading,
    isSaving,
    error: retrievalError,
    showTotals,
    showBudgetAlerts: preferences.budgetAlerts,
    isStale: !!retrievalError && budgets.length > 0,
    refreshBudgets: async () => {
      await Promise.all([refreshBudgets().catch(() => undefined), refreshCategories().catch(() => undefined), refreshTransactions().catch(() => undefined)]);
    },
    deleteBudget,
    /** Finds a budget in any period (used by the details screen). */
    findSummary: (id: string) => allSummaries.find((summary) => summary.budget.id === id),
  };
}
