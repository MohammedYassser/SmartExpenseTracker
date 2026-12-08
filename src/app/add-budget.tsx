import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text } from 'react-native';

import { ui } from '@/constants/styles';
import { isValidPeriod, type BudgetPeriod } from '@/features/budget/budgetRules';
import BudgetForm from '@/features/budget/components/BudgetForm';

export default function AddBudgetScreen() {
  const params = useLocalSearchParams<{ month?: string; year?: string }>();
  const fromParams = { month: Number(params.month), year: Number(params.year) };
  const initialPeriod: BudgetPeriod | undefined = isValidPeriod(fromParams) ? fromParams : undefined;

  function returnToBudget() {
    if (router.canGoBack()) router.back();
    else router.replace('/budget');
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Add Budget' }} />
      <ScrollView style={ui.container} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        <Text style={ui.subtitle}>Choose a category and month, then set your spending limit.</Text>
        <BudgetForm initialPeriod={initialPeriod} onSaved={returnToBudget} />
      </ScrollView>
    </>
  );
}
