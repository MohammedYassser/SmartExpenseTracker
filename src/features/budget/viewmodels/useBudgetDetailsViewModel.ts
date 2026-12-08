import { useRef, useState } from 'react';

import { errorFeedback, successFeedback } from '@/lib/haptics';
import { useBudgetViewModel } from '@/features/budget/viewmodels/useBudgetViewModel';

export function useBudgetDetailsViewModel(id: string | string[] | undefined) {
  const budget = useBudgetViewModel();
  const summary = typeof id === 'string' ? budget.findSummary(id) : undefined;
  const [editing, setEditing] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deletePending = useRef(false);

  function startEditing() {
    if (budget.isLoading || budget.error) return;
    setEditing(true);
  }

  function requestDelete() {
    if (budget.isLoading || budget.error) return;
    setConfirmingDelete(true);
  }

  function cancelDelete() {
    setConfirmingDelete(false);
    setDeleteError(null);
  }

  async function confirmDelete(): Promise<boolean> {
    if (!summary || budget.isLoading || budget.isSaving || budget.error || deletePending.current) return false;
    deletePending.current = true;
    setDeleteError(null);
    try {
      await budget.deleteBudget(summary.budget.id);
      void successFeedback();
      return true;
    } catch (error) {
      void errorFeedback();
      setDeleteError(error instanceof Error ? error.message : 'Unable to delete the budget.');
      return false;
    } finally {
      deletePending.current = false;
    }
  }

  return {
    summary,
    editing,
    confirmingDelete,
    deleteError,
    isLoading: budget.isLoading,
    isSaving: budget.isSaving,
    retrievalError: budget.error,
    showTotals: budget.showTotals,
    isStale: budget.isStale,
    showBudgetAlerts: budget.showBudgetAlerts,
    retry: budget.refreshBudgets,
    startEditing,
    cancelEditing: () => setEditing(false),
    requestDelete,
    cancelDelete,
    confirmDelete,
  };
}
