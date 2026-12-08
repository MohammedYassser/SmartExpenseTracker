import { useRef, useState } from 'react';

import { errorFeedback, successFeedback } from '@/lib/haptics';
import { useBudgets } from '@/context/budgets';
import { useCategories } from '@/context/categories';
import {
  currentPeriod,
  parseBudgetAmount,
  validateBudgetInput,
  type BudgetFormErrors,
  type BudgetPeriod,
} from '@/features/budget/budgetRules';
import type { PersistentBudget } from '@/models/Budget';

export function useBudgetFormViewModel(budget?: PersistentBudget, initialPeriod?: BudgetPeriod) {
  const { budgets, addBudget, updateBudget, isSaving, isLoading, retrievalError, refreshBudgets } = useBudgets();
  const { categories, isLoading: categoriesLoading, isSaving: categoriesSaving, retrievalError: categoriesError } = useCategories();
  const pending = useRef(false);
  const isBusy = isSaving || isLoading || categoriesLoading || categoriesSaving;
  const [categoryId, setCategoryId] = useState<string | null>(budget?.categoryId ?? null);
  const [amount, setAmount] = useState(budget?.amount.toString() ?? '');
  const [period, setPeriod] = useState<BudgetPeriod>(
    budget ? { month: budget.month, year: budget.year } : initialPeriod ?? currentPeriod(),
  );
  const [errors, setErrors] = useState<BudgetFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  /** Saves the budget. Resolves true when saved, false when there are errors to show. */
  async function submit(): Promise<boolean> {
    if (pending.current || isBusy || retrievalError || categoriesError) return false;
    setSubmitError(null);
    const nextErrors = validateBudgetInput(
      { categoryId, amountText: amount, ...period },
      budgets,
      categories.map((category) => category.id),
      budget?.id,
    );
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !categoryId) {
      void errorFeedback();
      return false;
    }

    const input = { categoryId, amount: parseBudgetAmount(amount) ?? 0, month: period.month, year: period.year };
    pending.current = true;
    try {
      if (budget) await updateBudget(budget.id, input);
      else await addBudget(input);
      void successFeedback();
      return true;
    } catch (saveError) {
      void errorFeedback();
      setSubmitError(saveError instanceof Error ? saveError.message : 'Unable to save the budget.');
      return false;
    } finally { pending.current = false; }
  }

  return { categoryId, setCategoryId, amount, setAmount, period, setPeriod, errors, submitError, isSaving, isBusy, loadError: retrievalError,
    canSubmit: !isBusy && !retrievalError && !categoriesError,
    retryBudgets: () => refreshBudgets().catch(() => undefined), submit };
}
