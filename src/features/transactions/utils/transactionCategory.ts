import type { CategoriesContextValue } from '@/context/financialContracts';
import type { PersistentTransaction } from '@/models/Transaction';

export function resolveTransactionCategory(transaction: PersistentTransaction, categories: CategoriesContextValue) {
  const category = categories.categories.find((item) => item.id === transaction.categoryId && item.userId === transaction.userId);
  const name = category?.name ?? null;
  const label = name ?? (transaction.categoryId === null ? 'No category'
    : categories.isLoading ? 'Loading category…'
    : categories.retrievalError ? 'Category information unavailable'
    : 'Unavailable category');
  return { name, label };
}
