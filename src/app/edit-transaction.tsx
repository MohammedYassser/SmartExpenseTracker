import { router } from 'expo-router';
import { useCategories } from '@/context/categories';
import { PersistentEditTransactionScreen } from '@/features/transactions/components/PersistentTransactionForm';

export default function Screen() {
  const categories = useCategories();
  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/transactions');
  }
  return <PersistentEditTransactionScreen categories={categories} onSaved={() => router.replace('/transactions')} onBack={goBack} />;
}
