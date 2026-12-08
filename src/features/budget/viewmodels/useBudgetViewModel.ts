import { useCategoryLookup } from '@/context/categories';
import { useBudgets } from '@/context/budgets';
import { useTransactions } from '@/context/transactions';
import { currentPeriod, isSamePeriod, type BudgetPeriod } from '@/features/budget/budgetRules';
import type { PersistentBudget } from '@/models/Budget';

export interface BudgetSummary {
  budget: PersistentBudget;
  categoryName: string;
  spent: number;
}

/**
 * Budgets for one month/year, with spending.
 * NOTE (#3): spending still matches transactions by category *name*, because transactions are not
 * yet saved with category_id. Requirement #3 switches this to category_id and adds warnings.
 */
export function useBudgetViewModel(period: BudgetPeriod = currentPeriod()) {
  const { budgets, isLoading, error, refreshBudgets, deleteBudget, isSaving } = useBudgets();
  const { transactions } = useTransactions();
  const findCategory = useCategoryLookup();

  function spentFor(budget: PersistentBudget, categoryName: string): number {
    const monthPrefix = `${budget.year}-${String(budget.month).padStart(2, '0')}`;
    const name = categoryName.trim().toLowerCase();
    let spent = 0;
    for (const transaction of transactions) {
      if (transaction.type === 'expense'
        && transaction.date.startsWith(monthPrefix)
        && transaction.category.trim().toLowerCase() === name) {
        spent += transaction.amount;
      }
    }
    return spent;
  }

  const allSummaries: BudgetSummary[] = budgets.map((budget) => {
    const categoryName = findCategory(budget.categoryId)?.name ?? 'Unknown category';
    return { budget, categoryName, spent: spentFor(budget, categoryName) };
  });
  const budgetSummaries = allSummaries.filter((summary) => isSamePeriod(summary.budget, period));

  let totalBudget = 0;
  let totalSpent = 0;
  for (const summary of budgetSummaries) {
    totalBudget += summary.budget.amount;
    totalSpent += summary.spent;
  }

  return {
    budgetSummaries,
    totalBudget,
    totalSpent,
    remaining: totalBudget - totalSpent,
    isLoading,
    isSaving,
    error,
    refreshBudgets,
    deleteBudget,
    /** Finds a budget in any period (used by the details screen). */
    findSummary: (id: string) => allSummaries.find((summary) => summary.budget.id === id),
  };
}
