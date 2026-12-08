import { useEffect, useRef, useState } from 'react';

import { useBudgets } from '@/context/budgets';
import { usePreferences } from '@/context/preferences';
import { calculateBudgetStatus, isInPeriod } from '@/features/budget/budgetSpending';
import { errorFeedback, selectionFeedback, successFeedback, warningFeedback } from '@/lib/haptics';
import { useAuth } from '@/context/auth';
import type { CategoriesContextValue } from '@/context/financialContracts';
import { cleanCategoryName, normalizeCategoryName } from '@/features/categories/categoryRules';
import { usePersistentTransactions } from '@/context/persistentTransactions';
import {
  validateTransaction,
  type TransactionFormInput,
  type TransactionValidationErrors,
} from '@/features/transactions/utils/transactionValidation';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const emptyForm: TransactionFormInput = { type: 'expense', amount: '', categoryId: null, date: '', note: '' };

function usePersistentTransactionFormViewModel(
  categories: CategoriesContextValue,
  onSaved: () => void,
  mode: 'add' | 'edit',
  routeId?: string,
) {
  const { user } = useAuth();
  const transactions = usePersistentTransactions();
  const budgets = useBudgets();
  const { preferences } = usePreferences();
  const latestFeedback = useRef({ budgets, preferences });
  useEffect(() => { latestFeedback.current = { budgets, preferences }; }, [budgets, preferences]);
  const userId = user?.id ?? null;
  const id = typeof routeId === 'string' && uuidPattern.test(routeId) ? routeId.toLowerCase() : null;
  const identity = `${userId}:${mode}:${routeId ?? ''}`;
  const transaction = transactions.transactions.find((item) => item.id === id && item.userId === userId);
  const [formState, setFormState] = useState({ identity, form: emptyForm });
  const [errors, setErrors] = useState<TransactionValidationErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [operation, setOperation] = useState<string | null>(null);
  const lifecycle = useRef<object | null>(null);
  const initialized = useRef<string | null>(null);
  const pending = useRef<object | null>(null);
  const latestIdentity = useRef(identity);
  latestIdentity.current = identity;
  const form = formState.identity === identity ? formState.form : emptyForm;
  const selection = useRef({ identity, type: form.type, categoryId: form.categoryId });

  useEffect(() => {
    selection.current = { identity, type: form.type, categoryId: form.categoryId };
  }, [identity, form.type, form.categoryId]);

  useEffect(() => {
    const token = {};
    lifecycle.current = token;
    initialized.current = null;
    pending.current = null;
    setFormState({ identity, form: emptyForm });
    setErrors({});
    setError(null);
    setCategoryName('');
    setCategoryError(null);
    setOperation(null);
    return () => {
      if (lifecycle.current === token) {
        lifecycle.current = null;
        pending.current = null;
      }
    };
  }, [identity]);

  useEffect(() => {
    if (mode !== 'edit' || !transaction || initialized.current === identity) return;
    initialized.current = identity;
    setFormState({ identity, form: {
      type: transaction.type,
      amount: String(transaction.amount),
      categoryId: transaction.categoryId,
      date: transaction.date,
      note: transaction.note ?? '',
    } });
  }, [identity, mode, transaction]);

  const availableCategories = categories.categories.filter((item) => item.userId === userId && uuidPattern.test(item.id));
  const selectedCategory = availableCategories.find((item) => item.id === form.categoryId);
  const isBusy = operation !== null || transactions.isLoading || transactions.isSaving || categories.isSaving;
  const transactionError = transactions.retrievalError;
  const status = !userId ? 'signed-out'
    : mode === 'add' ? 'ready'
    : !id ? 'invalid'
    : transactions.isLoading ? 'loading'
    : transactionError ? 'error'
    : !transaction ? 'missing'
    : formState.identity !== identity || initialized.current !== identity ? 'loading'
    : 'ready';

  function changeField(field: keyof TransactionFormInput, value: string | null) {
    if (pending.current || isBusy || !userId || latestIdentity.current !== identity) return;
    if (field === 'type' || field === 'categoryId') {
      const previous = selection.current.identity === identity ? selection.current[field] : form[field];
      selection.current = { ...selection.current, identity, [field]: value };
      if (previous !== value) void selectionFeedback();
    }
    setFormState((current) => current.identity === identity
      ? { identity, form: { ...current.form, [field]: value } } : current);
  }

  function changeCategoryName(value: string) {
    if (!pending.current && !isBusy && latestIdentity.current === identity) setCategoryName(value);
  }

  async function submit(): Promise<boolean> {
    const token = lifecycle.current;
    if (!token || pending.current || isBusy || transactionError || status !== 'ready' || latestIdentity.current !== identity) return false;
    const validation = validateTransaction(form);
    const nextErrors: TransactionValidationErrors = validation.success ? {} : { ...validation.errors };
    if (form.categoryId && categories.isLoading) {
      nextErrors.categoryId = 'Wait for categories to load successfully, then try again.';
    } else if (form.categoryId && !selectedCategory) {
      nextErrors.categoryId = 'This category is unavailable. Select another category.';
    }
    setErrors(nextErrors);
    setError(null);
    if (!validation.success || Object.keys(nextErrors).length > 0) {
      void errorFeedback();
      return false;
    }

    const request = {};
    pending.current = request;
    setOperation('save');
    const beforeTransactions = transactions.transactions;
    const beforeBudgets = budgets.budgets;
    const canCheckBudget = !budgets.isLoading && !budgets.isSaving && !budgets.retrievalError;
    const isCurrent = () => lifecycle.current === token && latestIdentity.current === identity;
    try {
      const saved = mode === 'edit' && id
        ? await transactions.updateTransaction(id, validation.data)
        : await transactions.addTransaction(validation.data);
      if (!isCurrent()) return false;
      const current = latestFeedback.current;
      const afterTransactions = [...beforeTransactions.filter((item) => item.id !== saved.id), saved];
      const crossedBudget = saved.type === 'expense' && current.preferences.budgetAlerts && canCheckBudget
        && current.budgets.budgets === beforeBudgets && !current.budgets.isLoading
        && !current.budgets.isSaving && !current.budgets.retrievalError
        && beforeBudgets.some((budget) => {
          if (budget.userId !== userId || budget.categoryId !== saved.categoryId || !isInPeriod(saved.date, budget)) return false;
          const before = calculateBudgetStatus(budget, beforeTransactions).level;
          const after = calculateBudgetStatus(budget, afterTransactions).level;
          return (before === 'ok' && after !== 'ok') || (before === 'warning' && after === 'exceeded');
        });
      if (crossedBudget) void warningFeedback();
      else void successFeedback();
      onSaved();
      return true;
    } catch {
      if (isCurrent()) {
        void errorFeedback();
        setError(`Unable to ${mode === 'edit' ? 'update' : 'add'} transaction. Please try again.`);
      }
      return false;
    } finally {
      if (isCurrent() && pending.current === request) {
        pending.current = null;
        setOperation(null);
      }
    }
  }

  async function createCategory(): Promise<void> {
    const token = lifecycle.current;
    if (!token || pending.current || isBusy || categories.isLoading || status !== 'ready' || latestIdentity.current !== identity) return;
    const name = cleanCategoryName(categoryName);
    if (!name) {
      void errorFeedback();
      setCategoryError('Category name is required.');
      return;
    }
    if (availableCategories.some((item) => normalizeCategoryName(item.name) === normalizeCategoryName(name))) {
      void errorFeedback();
      setCategoryError('A category with this name already exists. Select it above.');
      return;
    }
    const request = {};
    pending.current = request;
    setOperation('category');
    setCategoryError(null);
    const isCurrent = () => lifecycle.current === token && latestIdentity.current === identity;
    try {
      const category = await categories.addCategory({ name, isCustom: true });
      if (!isCurrent()) return;
      if (category.userId !== userId || !uuidPattern.test(category.id) || normalizeCategoryName(category.name) !== normalizeCategoryName(name)) {
        throw new Error('Invalid confirmed category.');
      }
      setFormState((current) => current.identity === identity
        ? { identity, form: { ...current.form, categoryId: category.id } } : current);
      void successFeedback();
      setCategoryName('');
      setErrors((current) => ({ ...current, categoryId: undefined }));
    } catch {
      if (isCurrent()) {
        void errorFeedback();
        setCategoryError('Unable to create category. Please try again.');
      }
    } finally {
      if (isCurrent() && pending.current === request) {
        pending.current = null;
        setOperation(null);
      }
    }
  }

  async function retry(target: 'categories' | 'transactions'): Promise<void> {
    const token = lifecycle.current;
    if (!token || pending.current || isBusy || !userId || latestIdentity.current !== identity) return;
    const request = {};
    pending.current = request;
    setOperation(target);
    const isCurrent = () => lifecycle.current === token && latestIdentity.current === identity;
    try {
      if (target === 'categories') {
        setCategoryError(null);
        await categories.refreshCategories();
      } else {
        setError(null);
        await transactions.refreshTransactions();
      }
    } catch {
      if (isCurrent()) {
        if (target === 'categories') setCategoryError('Unable to load categories. Please try again.');
        else setError('Unable to load transactions. Please try again.');
      }
    } finally {
      if (isCurrent() && pending.current === request) {
        pending.current = null;
        setOperation(null);
      }
    }
  }

  return {
    form, errors, error, status, isBusy, operation,
    transactionsError: transactionError,
    categories: availableCategories, selectedCategory,
    categoriesLoading: categories.isLoading,
    categoriesError: categories.retrievalError ? 'Category service reported an error. Use an available category or retry.' : null,
    categoryName, categoryError, changeField, changeCategoryName,
    submit, createCategory,
    retryCategories: () => retry('categories'),
    retryTransactions: () => retry('transactions'),
  };
}

export function usePersistentAddTransactionViewModel(categories: CategoriesContextValue, onSaved: () => void) {
  return usePersistentTransactionFormViewModel(categories, onSaved, 'add');
}

export function usePersistentEditTransactionViewModel(id: string | undefined, categories: CategoriesContextValue, onSaved: () => void) {
  return usePersistentTransactionFormViewModel(categories, onSaved, 'edit', id);
}
