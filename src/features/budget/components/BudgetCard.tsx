import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, ui } from '@/constants/styles';
import { formatPeriod } from '@/features/budget/budgetRules';
import type { BudgetStatus } from '@/features/budget/budgetSpending';
import type { PersistentBudget } from '@/models/Budget';

interface BudgetCardProps {
  budget: PersistentBudget;
  categoryName: string;
  status: BudgetStatus;
  onPress?: () => void;
  showAlerts?: boolean;
}

const money = (value: number) => value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function BudgetCard({ budget, categoryName, status, onPress, showAlerts = true }: BudgetCardProps) {
  const barWidth = Math.min(100, Math.max(0, status.percentUsed));
  const barColor = status.level === 'exceeded' ? Colors.expense : status.level === 'warning' ? Colors.warning : Colors.accent;
  const percentText = `${Math.round(status.percentUsed)}% used`;

  const content = (
    <>
      <Text style={ui.sectionTitle}>{categoryName}</Text>
      <Text style={ui.hint}>{formatPeriod(budget)}</Text>
      <Text style={styles.budgetAmount}>Budget: {money(budget.amount)} EGP</Text>
      <Text style={ui.subtitle}>Spent: {money(status.spent)} EGP</Text>
      <Text style={[ui.subtitle, status.remaining < 0 && ui.expense]}>Remaining: {money(status.remaining)} EGP</Text>
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={`${categoryName} budget used`}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(barWidth), text: percentText }}
        style={styles.track}>
        <View style={[styles.fill, { width: `${barWidth}%`, backgroundColor: barColor }]} />
      </View>
      <Text style={ui.hint}>{percentText}</Text>
      {showAlerts && status.level === 'warning' ? (
        <Text accessibilityRole="alert" style={[styles.banner, styles.warning]}>
          Warning: you have used {Math.round(status.percentUsed)}% of this budget.
        </Text>
      ) : null}
      {status.level === 'exceeded' ? (
        <Text accessibilityRole={showAlerts ? "alert" : "text"} style={showAlerts ? [styles.banner, styles.exceeded] : ui.expense}>
          Budget exceeded by {money(status.exceededBy)} EGP.
        </Text>
      ) : null}
    </>
  );

  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [ui.card, styles.card, pressed && ui.pressed]}>
      {content}
    </Pressable>
  ) : <View style={[ui.card, styles.card]}>{content}</View>;
}

const styles = StyleSheet.create({
  card: { marginBottom: 16, gap: 6 },
  budgetAmount: { fontSize: 17, fontWeight: '600', color: Colors.accent },
  track: { height: 8, borderRadius: 4, backgroundColor: Colors.accentLight, overflow: 'hidden', marginTop: 8 },
  fill: { height: '100%' },
  banner: { marginTop: 6, padding: 10, borderRadius: 8, fontSize: 14, fontWeight: '600', lineHeight: 20, overflow: 'hidden' },
  warning: { color: Colors.warning, backgroundColor: Colors.warningLight },
  exceeded: { color: Colors.expense, backgroundColor: Colors.expenseLight },
});
