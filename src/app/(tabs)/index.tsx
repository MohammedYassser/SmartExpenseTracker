import { useCategories } from '@/context/categories';
import PersistentDashboardScreen from '@/features/dashboard/components/PersistentDashboardScreen';

export default function Screen() {
  const categories = useCategories();
  return <PersistentDashboardScreen categories={categories} />;
}
