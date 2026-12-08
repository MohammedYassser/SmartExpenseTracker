import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';

import { Colors, ui } from '@/constants/styles';
import BudgetCard from '@/features/budget/components/BudgetCard';
import BudgetForm from '@/features/budget/components/BudgetForm';
import { useBudgetDetailsViewModel } from '@/features/budget/viewmodels/useBudgetDetailsViewModel';

export default function BudgetDetailsScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const {
    summary, editing, confirmingDelete, deleteError, isLoading, isSaving,
    retrievalError, retry, showTotals, isStale, showBudgetAlerts,
    startEditing, cancelEditing, requestDelete, cancelDelete, confirmDelete,
  } = useBudgetDetailsViewModel(id);

  function returnToBudget() {
    if (router.canGoBack()) router.back();
    else router.replace('/budget');
  }

  async function deleteAndReturn() {
    if (await confirmDelete()) returnToBudget();
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: editing ? 'Edit Budget' : 'Budget Details' }} />
      <ScrollView style={ui.container} contentContainerStyle={ui.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {retrievalError ? (
          <View style={ui.card}>
            <Text style={ui.error}>{retrievalError}</Text>
            {isStale ? <Text style={ui.hint}>Previously loaded budget information may be outdated.</Text> : null}
            <Pressable accessibilityRole="button" disabled={isLoading || isSaving} onPress={() => void retry()} style={ui.linkButton}>
              <Text style={ui.link}>Try again</Text>
            </Pressable>
          </View>
        ) : null}
        {!summary || !showTotals ? (
          isLoading ? <ActivityIndicator color={Colors.accent} /> : retrievalError ? null : (
            <>
              <Text style={ui.emptyText}>Budget not found.</Text>
              <Pressable accessibilityRole="button" onPress={() => router.replace('/budget')} style={ui.button}>
                <Text style={ui.buttonText}>Back to Budget</Text>
              </Pressable>
            </>
          )
        ) : editing ? (
          <BudgetForm key={summary.budget.id} budget={summary.budget} onSaved={cancelEditing} onCancel={cancelEditing} />
        ) : (
          <>
            <BudgetCard budget={summary.budget} categoryName={summary.categoryName} status={summary.status} showAlerts={showBudgetAlerts} />
            {confirmingDelete ? (
              <View style={ui.card}>
                <Text style={ui.sectionTitle}>Delete this budget?</Text>
                <Text style={[ui.subtitle, { marginVertical: 12 }]}>This cannot be undone.</Text>
                {deleteError ? <Text style={[ui.error, { marginBottom: 12 }]}>{deleteError}</Text> : null}
                <Pressable accessibilityRole="button" disabled={isSaving || isLoading || !!retrievalError} onPress={() => void deleteAndReturn()} style={({ pressed }) => [ui.button, (pressed || isSaving) && ui.pressed]}>
                  <Text style={ui.buttonText}>{isSaving ? 'Deleting…' : 'Delete'}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={cancelDelete} style={ui.linkButton}>
                  <Text style={ui.link}>Cancel</Text>
                </Pressable>
              </View>
            ) : (
              <>
                <Pressable accessibilityRole="button" disabled={isLoading || !!retrievalError} onPress={startEditing} style={ui.button}>
                  <Text style={ui.buttonText}>Edit Budget</Text>
                </Pressable>
                <Pressable accessibilityRole="button" disabled={isLoading || !!retrievalError} onPress={requestDelete} style={ui.linkButton}>
                  <Text style={[ui.link, ui.expense]}>Delete Budget</Text>
                </Pressable>
              </>
            )}
          </>
        )}
      </ScrollView>
    </>
  );
}
