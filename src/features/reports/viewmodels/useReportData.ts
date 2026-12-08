import { useBudgets } from '@/context/budgets';
import { useCategories } from '@/context/categories';
import { usePersistentTransactions } from '@/context/persistentTransactions';
import { toReportData, type ReportData } from '@/features/reports/reportData';

export interface ReportDataState extends ReportData {
  isLoading: boolean;
  error: string | null;
  showData: boolean;
  isStale: boolean;
  refresh: () => Promise<void>;
}

export function useReportData(): ReportDataState {
  const transactions = usePersistentTransactions();
  const categories = useCategories();
  const budgets = useBudgets();
  const isLoading = transactions.isLoading || categories.isLoading || budgets.isLoading;
  const error = transactions.retrievalError ?? categories.retrievalError ?? budgets.retrievalError;
  const showData = (transactions.transactions.length > 0 || (!transactions.isLoading && !transactions.retrievalError))
    && (categories.categories.length > 0 || (!categories.isLoading && !categories.retrievalError))
    && (budgets.budgets.length > 0 || (!budgets.isLoading && !budgets.retrievalError));

  return {
    ...toReportData(transactions.transactions, budgets.budgets, categories.categories),
    isLoading, error, showData, isStale: !!error && showData,
    refresh: async () => {
      await Promise.all([
        transactions.refreshTransactions().catch(() => undefined),
        categories.refreshCategories().catch(() => undefined),
        budgets.refreshBudgets().catch(() => undefined),
      ]);
    },
  };
}
