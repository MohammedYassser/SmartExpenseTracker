import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import AppIcon from '@/components/AppIcon';
import { Colors, ui } from '@/constants/styles';
import type { CategoriesContextValue } from '@/context/financialContracts';
import PersistentTransactionItem from '@/features/transactions/components/PersistentTransactionItem';
import {
  usePersistentTransactionDetailsViewModel,
  usePersistentTransactionsViewModel,
} from '@/features/transactions/viewmodels/usePersistentTransactionsViewModel';

export function PersistentTransactionsScreen({ categories, statisticsAvailable = false }: {
  categories: CategoriesContextValue;
  statisticsAvailable?: boolean;
}) {
  const vm = usePersistentTransactionsViewModel(categories);
  return (
    <View style={styles.listContainer}>
      <View style={styles.header}>
        <Text style={styles.title}>Transactions</Text>
        <Pressable accessibilityRole="button" disabled={!statisticsAvailable || vm.isBusy}
          accessibilityHint={statisticsAvailable ? 'Opens transaction statistics' : 'Statistics is not available yet'}
          onPress={() => { if (statisticsAvailable) vm.navigate(() => router.push('/transaction-statistics')); }}
          style={[ui.linkButton, ui.iconRow, (!statisticsAvailable || vm.isBusy) && ui.pressed]}>
          <AppIcon name="info" size={18} /><Text style={ui.link}>Statistics</Text>
        </Pressable>
      </View>
      <Text style={styles.subtitle}>Manage your income and expenses. Amounts in EGP.</Text>
      <TextInput style={styles.searchInput} placeholder="Search transactions..." placeholderTextColor={Colors.secondary}
        accessibilityLabel="Search transactions" value={vm.searchText} onChangeText={vm.setSearchText}
        autoCapitalize="none" autoCorrect={false} />
      <Pressable accessibilityRole="button" disabled={vm.isBusy || !vm.userId}
        onPress={() => vm.navigate(() => router.push('/add-transaction'))}
        style={[styles.addButton, ui.iconRow, vm.isBusy && ui.pressed]}>
        <AppIcon name="add" color={Colors.surface} size={18} /><Text style={ui.buttonText}>Add Transaction</Text>
      </Pressable>
      <FlatList data={vm.filteredTransactions} keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PersistentTransactionItem transaction={item} categories={categories} disabled={vm.isBusy}
            onPress={() => vm.navigate(() => router.push({ pathname: '/transaction-details', params: { id: item.id } }))}
            onEdit={() => vm.navigate(() => router.push({ pathname: '/edit-transaction', params: { id: item.id } }))} />
        )}
        ListHeaderComponent={
          <View>
            <TransactionFeedback vm={vm} hasRecords={vm.transactions.length > 0} />
            {vm.categorySearchIncomplete ? <Text style={ui.hint}>Category-name search may be incomplete. You can still search notes and dates.</Text> : null}
            <Pressable accessibilityRole="button" disabled={vm.isBusy || !vm.userId}
              onPress={() => void vm.refreshTransactions()} style={ui.linkButton}>
              <Text style={ui.link}>Refresh transactions</Text>
            </Pressable>
          </View>
        }
        ListEmptyComponent={vm.status === 'empty' || vm.status === 'ready'
          ? <Text style={ui.emptyText}>{vm.status === 'empty' ? 'No transactions yet.' : 'No matching transactions.'}</Text>
          : vm.status === 'signed-out' ? <Text style={ui.emptyText}>Please log in to view transactions.</Text> : undefined}
        keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" contentContainerStyle={styles.listContent} />
    </View>
  );
}

export function PersistentTransactionDetailsScreen({ categories }: { categories: CategoriesContextValue }) {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const vm = usePersistentTransactionDetailsViewModel(id, categories);
  const transaction = vm.transaction;

  function goBack() {
    vm.navigate(() => {
      if (router.canGoBack()) router.back();
      else router.replace('/transactions');
    });
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Transaction Details' }} />
      <ScrollView style={ui.container} contentContainerStyle={ui.content}>
        {vm.status !== 'invalid' && vm.status !== 'signed-out' ? <TransactionFeedback vm={vm} hasRecords={!!transaction} /> : null}
        {vm.status === 'ready' && transaction ? (
          <View style={ui.card}>
            <Text style={styles.label}>Type</Text>
            <Text style={styles.value}>{transaction.type === 'income' ? 'Income' : 'Expense'}</Text>
            <Text style={styles.label}>Amount</Text>
            <Text style={[styles.amount, transaction.type === 'income' ? ui.income : ui.expense]}>
              {transaction.type === 'income' ? '+ ' : '- '}
              {transaction.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} EGP
            </Text>
            <Text style={styles.label}>Category</Text>
            <Text style={styles.value}>{vm.categoryLabel}</Text>
            <Text style={styles.label}>Date</Text>
            <Text style={styles.value}>{transaction.date}</Text>
            <Text style={styles.label}>Note</Text>
            <Text style={styles.value}>{transaction.note?.trim() || 'No note.'}</Text>
            <Pressable accessibilityRole="button" disabled={vm.isBusy}
              onPress={() => vm.navigate(() => router.push({ pathname: '/edit-transaction', params: { id: transaction.id } }))}
              style={ui.linkButton}>
              <Text style={ui.link}>Edit Transaction</Text>
            </Pressable>
          </View>
        ) : vm.status === 'invalid' || vm.status === 'missing' || vm.status === 'signed-out' ? (
          <Text style={styles.value}>{vm.status === 'invalid' ? 'Invalid transaction ID.'
            : vm.status === 'signed-out' ? 'Please log in to view transactions.' : 'Transaction not found.'}</Text>
        ) : null}
        <Pressable accessibilityRole="button" disabled={vm.isNavigationDisabled} onPress={goBack}
          style={[styles.backButton, vm.isNavigationDisabled && ui.pressed]}>
          <Text style={ui.buttonText}>Back to Transactions</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}

function TransactionFeedback({ vm, hasRecords }: {
  vm: ReturnType<typeof usePersistentTransactionDetailsViewModel> | ReturnType<typeof usePersistentTransactionsViewModel>;
  hasRecords: boolean;
}) {
  return (
    <View>
      {vm.isLoading ? (
        <View style={ui.iconRow}><ActivityIndicator color={Colors.accent} /><Text style={ui.hint}>{hasRecords ? 'Refreshing transactions…' : 'Loading transactions…'}</Text></View>
      ) : null}
      {vm.transactionError ? (
        <View>
          <Text style={ui.error}>{vm.transactionError}</Text>
          {hasRecords ? <Text style={ui.hint}>Showing previously loaded information. It may be outdated.</Text> : null}
          <Pressable accessibilityRole="button" disabled={vm.isBusy} onPress={() => void vm.refreshTransactions()} style={ui.linkButton}>
            <Text style={ui.link}>Retry transactions</Text>
          </Pressable>
        </View>
      ) : null}
      {vm.isSaving ? <Text style={ui.hint}>Saving transaction…</Text> : null}
      {vm.categoriesLoading ? <Text style={ui.hint}>Loading categories…</Text> : null}
      {vm.categoryError ? (
        <View>
          <Text style={ui.error}>{vm.categoryError}</Text>
          <Pressable accessibilityRole="button" disabled={vm.isBusy || vm.categoriesLoading}
            onPress={() => void vm.refreshCategories()} style={ui.linkButton}>
            <Text style={ui.link}>Retry categories</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  listContainer: { ...ui.container, paddingHorizontal: 24, paddingTop: 24 },
  title: { ...ui.title, marginBottom: 8 },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8 },
  subtitle: { ...ui.subtitle, marginBottom: 20 },
  searchInput: { ...ui.input, marginBottom: 12 },
  addButton: { ...ui.button, marginBottom: 16 },
  listContent: { paddingBottom: 24 },
  label: { ...ui.label, marginTop: 12, marginBottom: 4 },
  value: { fontSize: 16, lineHeight: 24, color: Colors.text },
  amount: { fontSize: 28, fontWeight: '600' },
  backButton: { ...ui.button, marginTop: 24 },
});
