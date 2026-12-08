import type { CategoriesContextValue } from '@/context/financialContracts';
import TransactionItem from '@/features/transactions/components/TransactionItem';
import { useDeletePersistentTransactionViewModel } from '@/features/transactions/viewmodels/useDeletePersistentTransactionViewModel';
import { resolveTransactionCategory } from '@/features/transactions/utils/transactionCategory';
import type { PersistentTransaction } from '@/models/Transaction';

export default function PersistentTransactionItem({ transaction, categories, onPress, onEdit, disabled = false }: {
  transaction: PersistentTransaction;
  categories: CategoriesContextValue;
  onPress: () => void;
  onEdit: () => void;
  disabled?: boolean;
}) {
  const deletion = useDeletePersistentTransactionViewModel(transaction.id);
  const category = resolveTransactionCategory(transaction, categories);

  return (
    <TransactionItem transaction={{
      type: transaction.type,
      amount: transaction.amount,
      category: category.label,
      date: transaction.date,
      note: transaction.note ?? '',
    }} onPress={onPress} onEdit={onEdit} onRequestDelete={deletion.requestDelete}
      disabled={disabled || deletion.isDisabled} isDeleting={deletion.isDeleting} deleteError={deletion.error} />
  );
}
