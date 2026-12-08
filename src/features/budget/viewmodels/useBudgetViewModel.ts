import { useBudgets } from '@/context/budgets';
import { useCategories, useCategoryLookup } from '@/context/categories';
import { useTransactions } from '@/context/transactions';
import { currentPeriod, isSamePeriod, type BudgetPeriod } from '@/features/budget/budgetRules';
import {
  calculateBudgetStatus,
  getBudgetStatus,
  toSpendingTransaction,
  type BudgetStatus,
} from '@/features/budget/budgetSpending';
import { normalizeCategoryName } from '@/features/categories/categoryRules';
import type { PersistentBudget } from '@/models/Budget';

export interface BudgetSummary {
  budget: PersistentBudget;
  categoryName: string;
  status: BudgetStatus;
}

/** Budgets for one month/year, with spending, remaining amount and warning level. */
export function useBudgetViewModel(period: BudgetPeriod = currentPeriod()) {
  const { budgets, isLoading: budgetsLoading, retrievalError: budgetsError, refreshBudgets, deleteBudget, isSaving } = useBudgets();
  const { transactions } = useTransactions();
  const { categories, isLoading: categoriesLoading, retrievalError: categoriesError, refreshCategories } = useCategories();
  const isLoading = budgetsLoading || categoriesLoading;
  const retrievalError = budgetsError ?? categoriesError;
  const showTotals = (budgets.length > 0 || (!budgetsLoading && !budgetsError)) && categories.length > 0;
  const findCategory = useCategoryLookup();

  // Works with both the current name-based transactions and Momen's category_id-based ones.
  const idByName = new Map(categories.map((category) => [normalizeCategoryName(category.name), category.id]));
  const spendingTransactions = transactions.map((transaction) =>
    toSpendingTransaction(transaction, (name) => idByName.get(normalizeCategoryName(name)) ?? null));

  const allSummaries: BudgetSummary[] = budgets.map((budget) => ({
    budget,
    categoryName: findCategory(budget.categoryId)?.name ?? 'Unknown category',
    status: calculateBudgetStatus(budget, spendingTransactions),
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
    isStale: !!retrievalError && budgets.length > 0,
    refreshBudgets: async () => {
      await Promise.all([refreshBudgets().catch(() => undefined), refreshCategories().catch(() => undefined)]);
    },
    deleteBudget,
    /** Finds a budget in any period (used by the details screen). */
    findSummary: (id: string) => allSummaries.find((summary) => summary.budget.id === id),
  };
}
