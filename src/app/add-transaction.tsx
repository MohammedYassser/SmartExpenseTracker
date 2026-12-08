import { router } from 'expo-router';
import { useCategories } from '@/context/categories';
import { PersistentAddTransactionScreen } from '@/features/transactions/components/PersistentTransactionForm';

export default function Screen() {
  const categories = useCategories();
  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/transactions');
  }
  return <PersistentAddTransactionScreen categories={categories} onSaved={() => router.replace('/transactions')} onBack={goBack} />;
}
