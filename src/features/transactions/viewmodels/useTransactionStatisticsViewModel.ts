import { useCategories } from '@/context/categories';
import { usePersistentTransactions } from '@/context/persistentTransactions';
import { calculateTransactionStatistics, type ResolvedCategory } from '@/features/transactions/transactionStatistics';
import type { PersistentTransaction } from '@/models/Transaction';

export function useTransactionStatisticsViewModel() {
  const transactions = usePersistentTransactions();
  const categories = useCategories();
  const byId = new Map(categories.categories.map((category) => [category.id, category]));

  function resolveCategory(transaction: PersistentTransaction): ResolvedCategory {
    if (!transaction.categoryId) return { key: 'uncategorised', name: 'Uncategorised' };
    return { key: transaction.categoryId, name: byId.get(transaction.categoryId)?.name ?? 'Unavailable category' };
  }

  const isLoading = transactions.isLoading || categories.isLoading;
  const error = transactions.retrievalError ?? categories.retrievalError;
  const hasCachedData = transactions.transactions.length > 0 && categories.categories.length > 0;
  return {
    ...calculateTransactionStatistics(transactions.transactions, resolveCategory),
    isLoading,
    error,
    showData: hasCachedData || (!isLoading && !error),
    isStale: !!error && hasCachedData,
    refresh: async () => {
      await Promise.all([
        transactions.refreshTransactions().catch(() => undefined),
        categories.refreshCategories().catch(() => undefined),
      ]);
    },
  };
}
