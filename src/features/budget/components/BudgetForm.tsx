import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Colors, ui } from '@/constants/styles';
import type { BudgetPeriod } from '@/features/budget/budgetRules';
import MonthYearPicker from '@/features/budget/components/MonthYearPicker';
import { useBudgetFormViewModel } from '@/features/budget/viewmodels/useBudgetFormViewModel';
import CategoryPicker from '@/features/categories/components/CategoryPicker';
import type { PersistentBudget } from '@/models/Budget';

interface BudgetFormProps {
  budget?: PersistentBudget;
  initialPeriod?: BudgetPeriod;
  onSaved: () => void;
  onCancel?: () => void;
}

export default function BudgetForm({ budget, initialPeriod, onSaved, onCancel }: BudgetFormProps) {
  const vm = useBudgetFormViewModel(budget, initialPeriod);

  async function save() {
    if (await vm.submit()) onSaved();
  }

  return (
    <View>
      <Text style={ui.label}>Category</Text>
      <CategoryPicker selectedId={vm.categoryId} onSelect={vm.setCategoryId} />
      {vm.errors.categoryId ? <Text style={ui.error}>{vm.errors.categoryId}</Text> : null}

      <Text style={ui.label}>Month</Text>
      <MonthYearPicker value={vm.period} onChange={vm.setPeriod} />
      {vm.errors.period ? <Text style={ui.error}>{vm.errors.period}</Text> : null}

      <Text style={ui.label}>Budget Amount (EGP)</Text>
      <TextInput
        accessibilityLabel="Budget Amount"
        style={ui.input}
        placeholder="e.g. 2000"
        placeholderTextColor={Colors.secondary}
        keyboardType="decimal-pad"
        value={vm.amount}
        onChangeText={vm.setAmount}
      />
      {vm.errors.amount ? <Text style={ui.error}>{vm.errors.amount}</Text> : null}

      {vm.loadError ? (
        <View>
          <Text style={ui.error}>{vm.loadError}</Text>
          <Pressable accessibilityRole="button" disabled={vm.isBusy} onPress={() => void vm.retryBudgets()} style={ui.linkButton}>
            <Text style={ui.link}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      {vm.submitError ? <Text style={[ui.error, styles.submitError]}>{vm.submitError}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={!vm.canSubmit}
        onPress={() => void save()}
        style={({ pressed }) => [ui.button, ui.iconRow, styles.save, (pressed || vm.isSaving) && ui.pressed]}>
        {vm.isSaving ? <ActivityIndicator color={Colors.surface} /> : null}
        <Text style={ui.buttonText}>{vm.isSaving ? 'Saving…' : 'Save Budget'}</Text>
      </Pressable>
      {onCancel ? (
        <Pressable accessibilityRole="button" onPress={onCancel} style={ui.linkButton}>
          <Text style={ui.link}>Cancel</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  submitError: { marginTop: 20 },
  save: { marginTop: 28 },
});
