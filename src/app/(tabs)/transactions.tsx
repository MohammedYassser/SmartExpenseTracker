import { useCategories } from '@/context/categories';
import { PersistentTransactionsScreen } from '@/features/transactions/components/PersistentTransactionScreens';

export default function Screen() {
  const categories = useCategories();
  return <PersistentTransactionsScreen categories={categories} statisticsAvailable />;
}
