import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import { currentPeriod, formatPeriod, type BudgetPeriod } from '@/features/budget/budgetRules';
import BudgetCard from '@/features/budget/components/BudgetCard';
import MonthYearPicker from '@/features/budget/components/MonthYearPicker';
import { useBudgetViewModel } from '@/features/budget/viewmodels/useBudgetViewModel';

export default function BudgetScreen() {
  const [period, setPeriod] = useState<BudgetPeriod>(currentPeriod);
  const { budgetSummaries, totalBudget, totalSpent, remaining, warningCount, exceededCount, isLoading, error, refreshBudgets, showTotals, isStale, showBudgetAlerts } = useBudgetViewModel(period);
  const format = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

  return (
    <FlatList
      style={ui.container}
      contentContainerStyle={ui.content}
      data={showTotals ? budgetSummaries : []}
      keyExtractor={(item) => item.budget.id}
      refreshing={isLoading && budgetSummaries.length > 0}
      onRefresh={() => void refreshBudgets()}
      ListHeaderComponent={
        <View>
          <Text style={ui.title}>Budget</Text>
          <Text style={[ui.subtitle, { marginTop: 8, marginBottom: 16 }]}>Plan your spending and keep track of your limits.</Text>
          <MonthYearPicker value={period} onChange={setPeriod} />
          {showTotals ? <View style={[ui.card, { marginTop: 16 }]}>
            <Text style={ui.sectionTitle}>Total Budget</Text>
            <Text style={[ui.title, { marginTop: 8, color: Colors.accent }]}>{totalBudget.toLocaleString('en-US', format)}</Text>
            <View style={{ flexDirection: 'row', gap: 16 }}>
              <View style={{ flex: 1 }}>
                <Text style={ui.label}>Total Spent</Text>
                <Text style={ui.subtitle}>{totalSpent.toLocaleString('en-US', format)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={ui.label}>Remaining</Text>
                <Text style={[ui.sectionTitle, remaining < 0 && ui.expense]}>{remaining.toLocaleString('en-US', format)}</Text>
              </View>
            </View>
            <Text style={ui.hint}>Budgets and spending for {formatPeriod(period)}.</Text>
            {showBudgetAlerts && exceededCount > 0 ? <Text style={[ui.hint, ui.expense]}>{exceededCount} {exceededCount === 1 ? 'budget' : 'budgets'} exceeded.</Text> : null}
            {showBudgetAlerts && warningCount > 0 ? <Text style={[ui.hint, { color: Colors.warning }]}>{warningCount} {warningCount === 1 ? 'budget is' : 'budgets are'} at 80% or more.</Text> : null}
          </View> : null}
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/add-budget', params: { month: String(period.month), year: String(period.year) } })}
            style={({ pressed }) => [ui.button, ui.iconRow, { marginVertical: 20 }, pressed && ui.pressed]}>
            <AppIcon name="add" color={Colors.surface} size={18} /><Text style={ui.buttonText}>Add Budget</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push('/manage-categories')} style={({ pressed }) => [ui.secondaryButton, { marginTop: -8, marginBottom: 20 }, pressed && ui.pressed]}>
            <Text style={ui.link}>Manage Categories</Text>
          </Pressable>
          <Text style={[ui.sectionTitle, { marginBottom: 16 }]}>Category Budgets</Text>
          {error ? (
            <View style={{ marginBottom: 16 }}>
              <Text style={ui.error}>{error}</Text>
              {isStale ? <Text style={ui.hint}>Previously loaded budget information may be outdated.</Text> : null}
              <Pressable accessibilityRole="button" onPress={() => void refreshBudgets()} style={ui.linkButton}>
                <Text style={ui.link}>Try again</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <BudgetCard
          budget={item.budget}
          categoryName={item.categoryName}
          status={item.status}
          showAlerts={showBudgetAlerts}
          onPress={() => router.push({ pathname: '/budget-details', params: { id: item.budget.id } })}
        />
      )}
      ListEmptyComponent={
        isLoading ? <ActivityIndicator color={Colors.accent} style={{ marginTop: 24 }} />
          : error ? undefined
          : <Text style={ui.emptyText}>No budgets for {formatPeriod(period)} yet.</Text>
      }
    />
  );
}
