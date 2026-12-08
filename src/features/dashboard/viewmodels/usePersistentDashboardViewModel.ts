import { useAuth } from '@/context/auth';
import type { CategoriesContextValue } from '@/context/financialContracts';
import { resolveTransactionCategory } from '@/features/transactions/utils/transactionCategory';
import { usePersistentTransactionCollection } from '@/features/transactions/viewmodels/usePersistentTransactionsViewModel';
import type { PersistentTransaction } from '@/models/Transaction';

export function usePersistentDashboardViewModel(categories: CategoriesContextValue) {
  const { user, profile } = useAuth();
  const collection = usePersistentTransactionCollection(categories, 'dashboard');
  const fullName = profile?.fullName ?? user?.user_metadata?.full_name;
  const displayName = typeof fullName === 'string' && fullName.trim() ? fullName.trim() : 'there';
  let incomeCents = 0;
  let expenseCents = 0;

  for (const transaction of collection.transactions) {
    const amountCents = Math.round(transaction.amount * 100);
    if (transaction.type === 'income') incomeCents += amountCents;
    else expenseCents += amountCents;
  }

  const recentTransactions: PersistentTransaction[] = collection.transactions.slice(0, 3);
  const showTotals = !!collection.userId && (collection.transactions.length > 0 || (!collection.isLoading && !collection.transactionError));

  return {
    ...collection, displayName, recentTransactions, showTotals,
    totalIncome: incomeCents / 100,
    totalExpenses: expenseCents / 100,
    totalBalance: (incomeCents - expenseCents) / 100,
    categoryLabel: (transaction: PersistentTransaction) => resolveTransactionCategory(transaction, categories).label,
    formatAmount: (amount: number) => amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  };
}
