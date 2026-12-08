import { useCategories } from '@/context/categories';
import { PersistentTransactionDetailsScreen } from '@/features/transactions/components/PersistentTransactionScreens';

export default function Screen() {
  const categories = useCategories();
  return <PersistentTransactionDetailsScreen categories={categories} />;
}
