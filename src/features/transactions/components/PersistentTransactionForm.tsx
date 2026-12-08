import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, type ComponentRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { Colors, transactionFormStyles as styles } from '@/constants/styles';
import type { CategoriesContextValue } from '@/context/financialContracts';
import {
  usePersistentAddTransactionViewModel,
  usePersistentEditTransactionViewModel,
} from '@/features/transactions/viewmodels/usePersistentTransactionFormViewModel';

interface ScreenProps {
  categories: CategoriesContextValue;
  onSaved: () => void;
  onBack: () => void;
}

export function PersistentAddTransactionScreen({ categories, onSaved, onBack }: ScreenProps) {
  const viewModel = usePersistentAddTransactionViewModel(categories, onSaved);
  return <PersistentTransactionForm viewModel={viewModel} editing={false} onBack={onBack} />;
}

export function PersistentEditTransactionScreen({ categories, onSaved, onBack }: ScreenProps) {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const viewModel = usePersistentEditTransactionViewModel(typeof id === 'string' ? id : undefined, categories, onSaved);
  return <PersistentTransactionForm viewModel={viewModel} editing onBack={onBack} />;
}

function PersistentTransactionForm({ viewModel: vm, editing, onBack }: {
  viewModel: ReturnType<typeof usePersistentAddTransactionViewModel>;
  editing: boolean;
  onBack: () => void;
}) {
  const amountInput = useRef<ComponentRef<typeof TextInput>>(null);
  const categoryInput = useRef<ComponentRef<typeof TextInput>>(null);
  const dateInput = useRef<ComponentRef<typeof TextInput>>(null);
  const form = vm.form;
  const categoryDisabled = vm.isBusy || vm.categoriesLoading;

  useEffect(() => {
    if (vm.errors.amount) amountInput.current?.focus();
    else if (!vm.errors.categoryId && vm.errors.date) dateInput.current?.focus();
  }, [vm.errors]);

  useEffect(() => {
    if (vm.categoryError) categoryInput.current?.focus();
  }, [vm.categoryError]);

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: editing ? 'Edit Transaction' : 'Add Transaction', headerBackVisible: !vm.isBusy, gestureEnabled: !vm.isBusy }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
        {vm.transactionsError && vm.status !== 'error' ? (
          <View>
            <Text style={styles.error}>{vm.transactionsError}</Text>
            <Pressable accessibilityRole="button" disabled={vm.isBusy} onPress={() => void vm.retryTransactions()} style={styles.linkButton}>
              <Text style={styles.link}>Retry transactions</Text>
            </Pressable>
          </View>
        ) : null}
        {vm.status !== 'ready' ? (
          <View>
            {vm.status === 'loading' ? <ActivityIndicator color={Colors.accent} /> : null}
            <Text style={styles.label}>{vm.status === 'loading' ? 'Loading transaction…'
              : vm.status === 'error' ? 'Unable to load transactions. Please try again.'
              : vm.status === 'invalid' ? 'Invalid transaction ID.'
              : vm.status === 'signed-out' ? 'Please log in to manage transactions.'
              : 'Transaction not found.'}</Text>
            {vm.status === 'error' ? (
              <Pressable accessibilityRole="button" disabled={vm.isBusy} onPress={() => void vm.retryTransactions()} style={styles.secondaryButton}>
                <Text style={styles.link}>Retry</Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <>
            <Text style={styles.label}>Transaction Type</Text>
            <View style={styles.typeRow}>
              {(['expense', 'income'] as const).map((type) => (
                <Pressable key={type} accessibilityRole="button" disabled={vm.isBusy}
                  accessibilityState={{ selected: form.type === type, disabled: vm.isBusy }}
                  onPress={() => vm.changeField('type', type)}
                  style={[styles.typeButton, form.type === type && styles.selectedType]}>
                  <Text style={[styles.typeText, form.type === type && styles.selectedTypeText]}>{type === 'income' ? 'Income' : 'Expense'}</Text>
                </Pressable>
              ))}
            </View>
            {vm.errors.type ? <Text style={styles.error}>{vm.errors.type}</Text> : null}
            <Text style={styles.label}>Amount</Text>
            <TextInput ref={amountInput} accessibilityLabel="Amount" style={styles.input} placeholder="Amount"
              placeholderTextColor={Colors.secondary} keyboardType="decimal-pad" editable={!vm.isBusy}
              value={form.amount} onChangeText={(value) => vm.changeField('amount', value)} />
            {vm.errors.amount ? <Text style={styles.error}>{vm.errors.amount}</Text> : null}
            <View>
              <Text style={styles.label}>Category{form.type === 'income' ? ' (optional)' : ''}</Text>
              {vm.categoriesLoading ? (
                <View style={styles.iconRow}><ActivityIndicator color={Colors.accent} /><Text style={styles.hint}>Loading categories…</Text></View>
              ) : vm.categoriesError ? (
                <View>
                  <Text style={styles.error}>{vm.categoriesError}</Text>
                  <Pressable accessibilityRole="button" disabled={vm.isBusy} onPress={() => void vm.retryCategories()} style={styles.linkButton}>
                    <Text style={styles.link}>Retry categories</Text>
                  </Pressable>
                </View>
              ) : vm.categories.length === 0 ? <Text style={styles.hint}>No categories available. Create a category below.</Text> : null}
              <View style={{ gap: 8 }}>
                {form.type === 'income' ? (
                  <Pressable accessibilityRole="button" disabled={vm.isBusy}
                    accessibilityState={{ selected: form.categoryId === null, disabled: vm.isBusy }}
                    onPress={() => vm.changeField('categoryId', null)}
                    style={[styles.typeButton, form.categoryId === null && styles.selectedType]}>
                    <Text style={styles.typeText}>No category</Text>
                  </Pressable>
                ) : null}
                {vm.categories.map((category) => (
                  <Pressable key={category.id} accessibilityRole="button" disabled={categoryDisabled}
                    accessibilityState={{ selected: category.id === form.categoryId, disabled: categoryDisabled }}
                    onPress={() => vm.changeField('categoryId', category.id)}
                    style={[styles.typeButton, category.id === form.categoryId && styles.selectedType]}>
                    <Text style={[styles.typeText, category.id === form.categoryId && styles.selectedTypeText]}>{category.name}</Text>
                  </Pressable>
                ))}
              </View>
              {form.categoryId && !vm.selectedCategory ? (
                <Text style={styles.hint}>{vm.categoriesLoading ? 'Keeping the existing category selection while categories load.' : 'Selected category is unavailable. Select another category or clear it for income.'}</Text>
              ) : null}
              {vm.errors.categoryId ? <Text style={styles.error}>{vm.errors.categoryId}</Text> : null}
              <Text style={styles.label}>Custom category</Text>
              <TextInput ref={categoryInput} accessibilityLabel="Custom category name" style={styles.input}
                placeholder="Category name" placeholderTextColor={Colors.secondary} editable={!categoryDisabled}
                value={vm.categoryName} onChangeText={vm.changeCategoryName} />
              {vm.categoryError ? <Text style={styles.error}>{vm.categoryError}</Text> : null}
              <Pressable accessibilityRole="button" disabled={categoryDisabled} onPress={() => void vm.createCategory()}
                style={[styles.secondaryButton, { marginTop: 8 }, categoryDisabled && styles.pressed]}>
                <Text style={styles.link}>{vm.operation === 'category' ? 'Creating category…' : 'Create category'}</Text>
              </Pressable>
            </View>
            <Text style={styles.label}>Date</Text>
            <TextInput ref={dateInput} accessibilityLabel="Date" style={styles.input} placeholder="YYYY-MM-DD"
              placeholderTextColor={Colors.secondary} editable={!vm.isBusy}
              value={form.date} onChangeText={(value) => vm.changeField('date', value)} />
            <Text style={styles.hint}>For example: 2026-10-26</Text>
            {vm.errors.date ? <Text style={styles.error}>{vm.errors.date}</Text> : null}
            <Text style={styles.label}>Note (optional)</Text>
            <TextInput accessibilityLabel="Note" style={[styles.input, styles.noteInput]} placeholder="Note"
              placeholderTextColor={Colors.secondary} editable={!vm.isBusy} value={form.note}
              onChangeText={(value) => vm.changeField('note', value)} multiline textAlignVertical="top" />
            {vm.isBusy && vm.operation === null ? <Text style={styles.hint}>Please wait for the current operation to finish.</Text> : null}
            <Pressable accessibilityRole="button" disabled={vm.isBusy || !!vm.transactionsError} onPress={() => void vm.submit()}
              style={[styles.submitButton, (vm.isBusy || !!vm.transactionsError) && styles.pressed]}>
              <Text style={styles.submitText}>{vm.operation === 'save' ? 'Saving…' : editing ? 'Save Changes' : 'Add Transaction'}</Text>
            </Pressable>
          </>
        )}
        {vm.error ? <Text style={styles.error}>{vm.error}</Text> : null}
        <Pressable accessibilityRole="button" disabled={vm.isBusy} onPress={onBack} style={styles.linkButton}>
          <Text style={styles.link}>Back to Transactions</Text>
        </Pressable>
      </ScrollView>
    </>
  );
}
