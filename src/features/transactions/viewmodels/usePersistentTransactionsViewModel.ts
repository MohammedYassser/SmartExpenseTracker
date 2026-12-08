import { useEffect, useRef, useState } from 'react';

import { useAuth } from '@/context/auth';
import type { CategoriesContextValue } from '@/context/financialContracts';
import { usePersistentTransactions } from '@/context/persistentTransactions';
import { resolveTransactionCategory } from '@/features/transactions/utils/transactionCategory';

export function usePersistentTransactionCollection(categories: CategoriesContextValue, routeIdentity: string) {
  const { user } = useAuth();
  const context = usePersistentTransactions();
  const userId = user?.id ?? null;
  const identity = `${userId}:${routeIdentity}`;
  const [operation, setOperation] = useState<string | null>(null);
  const [categoryRetryError, setCategoryRetryError] = useState<string | null>(null);
  const lifecycle = useRef<object | null>(null);
  const pending = useRef<object | null>(null);
  const latestIdentity = useRef(identity);
  latestIdentity.current = identity;

  useEffect(() => {
    const token = {};
    lifecycle.current = token;
    pending.current = null;
    setOperation(null);
    setCategoryRetryError(null);
    return () => {
      if (lifecycle.current === token) {
        lifecycle.current = null;
        pending.current = null;
      }
    };
  }, [identity]);

  const transactions = context.transactions.filter((item) => item.userId === userId);
  const isBusy = operation !== null || context.isLoading || context.isSaving || categories.isSaving;
  const transactionError = context.retrievalError;
  const categoryError = categoryRetryError ?? (categories.retrievalError ? 'Category information may be incomplete. Retry categories.' : null);

  async function refresh(target: 'transactions' | 'categories') {
    const token = lifecycle.current;
    if (!token || !userId || pending.current || isBusy || latestIdentity.current !== identity || (target === 'categories' && categories.isLoading)) return;
    const request = {};
    pending.current = request;
    setOperation(target);
    const isCurrent = () => lifecycle.current === token && latestIdentity.current === identity;
    try {
      if (target === 'transactions') {
        await context.refreshTransactions();
      } else {
        setCategoryRetryError(null);
        await categories.refreshCategories();
      }
    } catch {
      if (isCurrent() && target === 'categories') setCategoryRetryError('Unable to refresh categories. Please try again.');
    } finally {
      if (isCurrent() && pending.current === request) {
        pending.current = null;
        setOperation(null);
      }
    }
  }

  function navigate(action: () => void) {
    const token = lifecycle.current;
    if (token && userId && latestIdentity.current === identity && !pending.current && !context.isSaving && !categories.isSaving) action();
  }

  return {
    transactions, userId, identity, isBusy, navigate,
    isNavigationDisabled: !userId || operation !== null || context.isSaving || categories.isSaving,
    isLoading: context.isLoading || operation === 'transactions',
    isSaving: context.isSaving,
    transactionError, categoryError,
    categoriesLoading: categories.isLoading || operation === 'categories',
    refreshTransactions: () => refresh('transactions'),
    refreshCategories: () => refresh('categories'),
  };
}

export function usePersistentTransactionsViewModel(categories: CategoriesContextValue) {
  const collection = usePersistentTransactionCollection(categories, 'list');
  const [search, setSearch] = useState({ identity: collection.identity, text: '' });
  const searchText = search.identity === collection.identity ? search.text : '';
  const query = searchText.trim().toLowerCase();
  const filteredTransactions = collection.transactions.filter((transaction) => !query || [
    resolveTransactionCategory(transaction, categories).name ?? '', transaction.note ?? '', transaction.date,
  ].some((value) => value.toLowerCase().includes(query)));
  const status = !collection.userId ? 'signed-out'
    : collection.transactions.length > 0 ? 'ready'
    : collection.isLoading ? 'loading'
    : collection.transactionError ? 'error'
    : 'empty';

  return {
    ...collection, searchText, filteredTransactions, status,
    setSearchText: (text: string) => setSearch({ identity: collection.identity, text }),
    isStale: !!collection.transactionError && collection.transactions.length > 0,
    categorySearchIncomplete: collection.categoriesLoading || !!collection.categoryError,
  };
}

export function usePersistentTransactionDetailsViewModel(id: string | string[] | undefined, categories: CategoriesContextValue) {
  const validId = typeof id === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    ? id.toLowerCase() : null;
  const collection = usePersistentTransactionCollection(categories, `details:${validId ?? 'invalid'}`);
  const transaction = collection.transactions.find((item) => item.id === validId);
  const status = !collection.userId ? 'signed-out'
    : !validId ? 'invalid'
    : transaction ? 'ready'
    : collection.isLoading ? 'loading'
    : collection.transactionError ? 'error'
    : 'missing';

  return {
    ...collection, transaction, status,
    categoryLabel: transaction ? resolveTransactionCategory(transaction, categories).label : '',
    isStale: !!collection.transactionError && !!transaction,
  };
}
