import { router } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import CategoryReportItem from '@/features/reports/components/CategoryReportItem';
import { useReportsViewModel } from '@/features/reports/viewmodels/useReportsViewModel';
import type { ReportPeriod } from '@/models/Preferences';

const periods: { value: ReportPeriod; label: string }[] = [
  { value: 'month', label: 'This month' },
  { value: 'all', label: 'All time' },
];

function ReportRow({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.row}>
      <Text style={[ui.subtitle, styles.rowLabel]}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

export default function ReportsScreen() {
  const report = useReportsViewModel();
  const { format } = report;

  return (
    <FlatList
      style={ui.container}
      contentContainerStyle={ui.content}
      data={report.showData ? report.categoryReports : []}
      keyExtractor={(item) => item.categoryId ?? 'uncategorized'}
      renderItem={({ item }) => <CategoryReportItem report={item} format={format} />}
      refreshControl={<RefreshControl refreshing={report.isLoading} onRefresh={() => { void report.refresh(); }} tintColor={Colors.accent} />}
      ListHeaderComponent={
        <View>
          <Text style={ui.title}>Reports</Text>
          <Text style={[ui.subtitle, styles.intro]}>Understand where your money is going.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/monthly-summary')} style={({ pressed }) => [ui.secondaryButton, ui.iconRow, styles.section, pressed && ui.pressed]}>
            <AppIcon name="wallet" size={18} />
            <Text style={ui.link}>Monthly Summary</Text>
            <AppIcon name="forward" size={18} />
          </Pressable>

          <View accessibilityRole="radiogroup" style={[styles.segment, styles.section]}>
            {periods.map((period) => {
              const selected = report.period === period.value;
              return (
                <Pressable
                  key={period.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  onPress={() => report.setPeriod(period.value)}
                  style={({ pressed }) => [styles.segmentButton, selected && styles.segmentSelected, pressed && ui.pressed]}>
                  <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{period.label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text accessibilityLiveRegion="polite" style={[ui.hint, styles.periodLabel]}>Showing {report.periodLabel}</Text>

          {report.isLoading ? (
            <View style={[ui.iconRow, styles.section]}>
              <ActivityIndicator color={Colors.accent} />
              <Text style={ui.subtitle}>Loading your reports…</Text>
            </View>
          ) : null}
          {report.error ? (
            <View style={[ui.card, styles.section]}>
              <Text style={ui.error}>{report.error}</Text>
                {report.isStale ? <Text style={ui.hint}>Previously loaded reports may be outdated.</Text> : null}
              <Pressable accessibilityRole="button" onPress={() => { void report.refresh(); }} style={ui.linkButton}>
                <Text style={ui.link}>Try again</Text>
              </Pressable>
            </View>
          ) : null}

          {report.showData ? <>
          {!report.isLoading && report.totalCount === 0 ? (
            <View style={[ui.card, styles.section]}>
              <Text style={ui.sectionTitle}>{report.hasAnyTransactions ? `No transactions in ${report.periodLabel}.` : 'No transaction data yet.'}</Text>
              <Text style={[ui.subtitle, styles.emptyText]}>
                {report.hasAnyTransactions ? 'Choose All time to see every transaction.' : 'Add transactions to start seeing your financial reports.'}
              </Text>
              <Pressable accessibilityRole="button" onPress={() => router.navigate('/transactions')} style={({ pressed }) => [ui.button, pressed && ui.pressed]}>
                <Text style={ui.buttonText}>View Transactions</Text>
              </Pressable>
            </View>
          ) : null}

          {report.overBudget.length > 0 ? (
            <View style={[ui.card, styles.section, report.showBudgetAlerts && styles.alertCard]}>
              <View style={ui.iconRow}><AppIcon name="info" color={Colors.expense} size={18} /><Text style={[ui.sectionTitle, ui.expense]}>{report.showBudgetAlerts ? 'Budget exceeded' : 'Over-budget amounts'}</Text></View>
              {report.overBudget.map((item) => (
                <Text key={item.budgetId} style={styles.alertText}>
                  {item.categoryName}: {format(-item.remaining)} EGP over the {format(item.budgeted)} EGP budget
                </Text>
              ))}
            </View>
          ) : null}

          <View style={[ui.card, styles.section]}>
            <Text style={ui.subtitle}>Total Income</Text>
            <Text style={[styles.amount, ui.income]}>{format(report.totalIncome)} EGP</Text>
          </View>
          <View style={[ui.card, styles.section]}>
            <Text style={ui.subtitle}>Total Expenses</Text>
            <Text style={[styles.amount, ui.expense]}>{format(report.totalExpenses)} EGP</Text>
          </View>
          <View style={[ui.card, styles.section, styles.balanceCard]}>
            <Text style={ui.subtitle}>Net Balance</Text>
            <Text style={[styles.amount, styles.balance, report.netBalance < 0 && ui.expense]}>{format(report.netBalance)} EGP</Text>
          </View>
          <Text style={[ui.sectionTitle, styles.section]}>Spending by Category</Text>
          </> : null}
        </View>
      }
      ListEmptyComponent={report.showData ? <Text style={ui.emptyText}>No expenses in {report.periodLabel}.</Text> : undefined}
      ListFooterComponent={report.showData ?
        <View>
          <View style={[ui.card, styles.section]}>
            <Text style={ui.sectionTitle}>Top Spending Category</Text>
            {report.topCategory ? (
              <ReportRow label={report.topCategory.name} value={`${format(report.topCategory.amount)} EGP`} />
            ) : <Text style={[ui.subtitle, styles.emptyNote]}>No expenses yet.</Text>}
          </View>
          <View style={[ui.card, styles.section]}>
            <Text style={ui.sectionTitle}>Transaction Summary</Text>
            <ReportRow label="Income Transactions" value={report.incomeCount} />
            <ReportRow label="Expense Transactions" value={report.expenseCount} />
            <ReportRow label="Total Transactions" value={report.totalCount} />
          </View>
          <View style={ui.card}>
            <Text style={ui.sectionTitle}>Budget Summary · {report.monthLabel}</Text>
            {report.hasBudgets ? (
              <>
                <ReportRow label="Total Budget" value={`${format(report.totalBudget)} EGP`} />
                <ReportRow label="Total Spent" value={`${format(report.budgetSpent)} EGP`} />
                <ReportRow label="Remaining Budget" value={`${format(report.remainingBudget)} EGP`} />
                <Text style={ui.hint}>Spending this month in your budget categories.</Text>
              </>
            ) : <Text style={[ui.subtitle, styles.emptyNote]}>No budgets set for this month.</Text>}
            <Pressable accessibilityRole="button" onPress={() => router.navigate('/budget')} style={ui.linkButton}>
              <Text style={ui.link}>View Budget</Text>
            </Pressable>
          </View>
        </View> : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  intro: { marginTop: 8, marginBottom: 24 },
  section: { marginBottom: 16 },
  periodLabel: { marginTop: -8, marginBottom: 16 },
  amount: { fontSize: 28, fontWeight: '600', marginTop: 8 },
  balanceCard: { backgroundColor: Colors.accentLight },
  balance: { color: Colors.accent },
  alertCard: { gap: 8, borderColor: Colors.expense },
  alertText: { fontSize: 14, lineHeight: 21, color: Colors.text },
  emptyText: { marginVertical: 12 },
  emptyNote: { marginTop: 12 },
  row: { flexDirection: 'row', gap: 12, justifyContent: 'space-between', marginTop: 12 },
  rowLabel: { flex: 1 },
  rowValue: { flexShrink: 1, fontSize: 15, fontWeight: '600', color: Colors.text, textAlign: 'right' },
  segment: { flexDirection: 'row', gap: 8 },
  segmentButton: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8, borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.surface },
  segmentSelected: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  segmentText: { fontSize: 15, fontWeight: '600', color: Colors.secondary },
  segmentTextSelected: { color: Colors.accent },
});
