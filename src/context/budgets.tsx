import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { useAuth } from '@/context/auth';
import type { BudgetsContextValue } from '@/context/financialContracts';
import { findDuplicateBudget, formatPeriod, isValidPeriod, toBudgetErrorMessage } from '@/features/budget/budgetRules';
import { supabase } from '@/lib/supabase';
import { withTimeout } from '@/lib/withTimeout';
import type { BudgetInput, PersistentBudget } from '@/models/Budget';

interface BudgetRow {
  id: string;
  user_id: string;
  category_id: string;
  amount: number | string;
  month: number;
  year: number;
  created_at: string;
}

const BUDGET_COLUMNS = 'id, user_id, category_id, amount, month, year, created_at';
const LOAD_ERROR = 'Unable to load budgets. Please try again.';

function toBudget(row: BudgetRow): PersistentBudget {
  return {
    id: row.id,
    userId: row.user_id,
    categoryId: row.category_id,
    amount: Number(row.amount), // numeric columns can arrive as strings
    month: row.month,
    year: row.year,
    createdAt: row.created_at,
  };
}

/** Newest period first, then oldest-created first inside a period. */
function sortBudgets(budgets: PersistentBudget[]): PersistentBudget[] {
  return [...budgets].sort((a, b) => b.year - a.year || b.month - a.month || a.createdAt.localeCompare(b.createdAt));
}

async function fetchBudgets(userId: string): Promise<PersistentBudget[]> {
  const { data, error } = await withTimeout((signal) => supabase
    .from('budgets')
    .select(BUDGET_COLUMNS)
    .eq('user_id', userId)
    .abortSignal(signal));
  if (error) throw error;
  return sortBudgets((data ?? []).map(toBudget));
}

const BudgetsContext = createContext<BudgetsContextValue | undefined>(undefined);

export function BudgetsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [budgets, setBudgets] = useState<PersistentBudget[]>([]);
  const [isLoading, setIsLoading] = useState(userId !== null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initial load. The provider is keyed by user id, so it remounts on login/logout.
  useEffect(() => {
    if (!userId) return;
    let isCurrent = true;
    fetchBudgets(userId)
      .then((loaded) => {
        if (isCurrent) setBudgets(loaded);
      })
      .catch((loadError: unknown) => {
        if (isCurrent) setError(toBudgetErrorMessage(loadError, LOAD_ERROR));
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [userId]);

  const refreshBudgets = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      setBudgets(await fetchBudgets(userId));
    } catch (loadError) {
      setError(toBudgetErrorMessage(loadError, LOAD_ERROR));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  function requireUser(): string {
    if (!userId) throw new Error('Please log in to manage budgets.');
    return userId;
  }

  /** Last check before talking to the database; the form shows friendlier field errors first. */
  function assertValid(input: BudgetInput, excludeId?: string) {
    if (!input.categoryId) throw new Error('Please select a category.');
    if (!Number.isFinite(input.amount) || input.amount <= 0) throw new Error('Budget amount must be greater than 0.');
    if (!isValidPeriod(input)) throw new Error('Please choose a valid month and year.');
    if (findDuplicateBudget(input, budgets, excludeId)) {
      throw new Error(`You already have a budget for this category in ${formatPeriod(input)}.`);
    }
  }

  async function addBudget(input: BudgetInput): Promise<PersistentBudget> {
    const ownerId = requireUser();
    assertValid(input);
    setIsSaving(true);
    try {
      const { data, error: insertError } = await withTimeout((signal) => supabase
        .from('budgets')
        .insert({ user_id: ownerId, category_id: input.categoryId, amount: input.amount, month: input.month, year: input.year })
        .select(BUDGET_COLUMNS)
        .abortSignal(signal)
        .single());
      if (insertError) throw insertError;
      const created = toBudget(data);
      setBudgets((current) => sortBudgets([...current, created]));
      return created;
    } catch (saveError) {
      throw new Error(toBudgetErrorMessage(saveError, 'Unable to save the budget. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function updateBudget(id: string, input: BudgetInput): Promise<PersistentBudget> {
    const ownerId = requireUser();
    if (!budgets.some((budget) => budget.id === id)) throw new Error('Budget not found.');
    assertValid(input, id);
    setIsSaving(true);
    try {
      const { data, error: updateError } = await withTimeout((signal) => supabase
        .from('budgets')
        .update({ category_id: input.categoryId, amount: input.amount, month: input.month, year: input.year })
        .eq('id', id)
        .eq('user_id', ownerId)
        .select(BUDGET_COLUMNS)
        .abortSignal(signal)
        .single());
      if (updateError) throw updateError;
      const updated = toBudget(data);
      setBudgets((current) => sortBudgets(current.map((budget) => budget.id === id ? updated : budget)));
      return updated;
    } catch (saveError) {
      throw new Error(toBudgetErrorMessage(saveError, 'Unable to update the budget. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteBudget(id: string): Promise<void> {
    const ownerId = requireUser();
    setIsSaving(true);
    try {
      const { error: deleteError } = await withTimeout((signal) => supabase
        .from('budgets')
        .delete()
        .eq('id', id)
        .eq('user_id', ownerId)
        .abortSignal(signal));
      if (deleteError) throw deleteError;
      setBudgets((current) => current.filter((budget) => budget.id !== id));
    } catch (deleteError) {
      throw new Error(toBudgetErrorMessage(deleteError, 'Unable to delete the budget. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <BudgetsContext.Provider value={{
      budgets, isLoading, isSaving, error,
      refreshBudgets, addBudget, updateBudget, deleteBudget,
    }}>
      {children}
    </BudgetsContext.Provider>
  );
}

export function useBudgets() {
  const context = useContext(BudgetsContext);
  if (!context) throw new Error('useBudgets must be used within BudgetsProvider.');
  return context;
}
