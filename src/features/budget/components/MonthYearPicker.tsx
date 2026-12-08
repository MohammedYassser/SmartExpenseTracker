import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, ui } from '@/constants/styles';
import {
  formatPeriod,
  MAX_BUDGET_YEAR,
  MIN_BUDGET_YEAR,
  shiftPeriod,
  type BudgetPeriod,
} from '@/features/budget/budgetRules';

interface MonthYearPickerProps {
  value: BudgetPeriod;
  onChange: (period: BudgetPeriod) => void;
}

/** "‹  December 2026  ›" selector. Steps by month; the outer buttons jump a whole year. */
export default function MonthYearPicker({ value, onChange }: MonthYearPickerProps) {
  function move(months: number) {
    const next = shiftPeriod(value, months);
    if (next.year >= MIN_BUDGET_YEAR && next.year <= MAX_BUDGET_YEAR) onChange(next);
  }

  return (
    <View style={styles.row}>
      <StepButton label="«" a11y="Previous year" onPress={() => move(-12)} />
      <StepButton label="‹" a11y="Previous month" onPress={() => move(-1)} />
      <Text style={styles.value} accessibilityRole="text" accessibilityLiveRegion="polite">{formatPeriod(value)}</Text>
      <StepButton label="›" a11y="Next month" onPress={() => move(1)} />
      <StepButton label="»" a11y="Next year" onPress={() => move(12)} />
    </View>
  );
}

function StepButton({ label, a11y, onPress }: { label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={a11y} hitSlop={6} onPress={onPress} style={({ pressed }) => [styles.step, pressed && ui.pressed]}>
      <Text style={styles.stepText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, backgroundColor: Colors.surface },
  value: { flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '600', color: Colors.text },
  step: { width: 40, height: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.accentLight },
  stepText: { fontSize: 20, fontWeight: '700', color: Colors.accent },
});
