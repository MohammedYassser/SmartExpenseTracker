import { useCategories } from '@/context/categories';
import { useTransactions } from '@/context/transactions';
import { normalizeCategoryName } from '@/features/categories/categoryRules';
import {
  calculateTransactionStatistics,
  type ResolvedCategory,
  type StatsTransaction,
} from '@/features/transactions/transactionStatistics';

const UNCATEGORISED: ResolvedCategory = { key: 'uncategorised', name: 'Uncategorised' };

export function useTransactionStatisticsViewModel() {
  const { transactions } = useTransactions();
  const { categories } = useCategories();

  const byId = new Map(categories.map((category) => [category.id, category]));
  const byName = new Map(categories.map((category) => [normalizeCategoryName(category.name), category]));

  /**
   * Groups by the shared category ID. Transactions saved with categoryId (Momen's persistent model)
   * use it directly; older ones with only a name are matched to a category by name.
   */
  function resolveCategory(transaction: StatsTransaction): ResolvedCategory {
    if (transaction.categoryId !== undefined) {
      if (!transaction.categoryId) return UNCATEGORISED;
      const category = byId.get(transaction.categoryId);
      return { key: transaction.categoryId, name: category?.name ?? 'Deleted category' };
    }
    const typed = transaction.category?.trim() ?? '';
    if (!typed) return UNCATEGORISED;
    const category = byName.get(normalizeCategoryName(typed));
    return category
      ? { key: category.id, name: category.name }
      : { key: `name:${normalizeCategoryName(typed)}`, name: typed };
  }

  return calculateTransactionStatistics(transactions, resolveCategory);
}
