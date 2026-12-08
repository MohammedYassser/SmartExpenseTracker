import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { useAuth } from '@/context/auth';
import type { TransactionsContextValue } from '@/context/financialContracts';
import { supabase } from '@/lib/supabase';
import { validateTransaction } from '@/features/transactions/utils/transactionValidation';
import type { PersistentTransaction, TransactionInput } from '@/models/Transaction';

const PersistentTransactionsContext = createContext<TransactionsContextValue | undefined>(undefined);

function mapTransaction(record: unknown, userId: string): PersistentTransaction {
  if (!record || typeof record !== 'object') throw new Error('Invalid transaction record.');
  const row = record as Record<string, unknown>;
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const amount = typeof row.amount === 'number' || typeof row.amount === 'string'
    ? Number(row.amount)
    : NaN;
  if (
    typeof row.id !== 'string' || !uuidPattern.test(row.id) ||
    row.user_id !== userId ||
    (row.type !== 'income' && row.type !== 'expense') ||
    !Number.isFinite(amount) || amount <= 0 || amount > 9999999999.99 ||
    !/^\d*\.?\d{1,2}$/.test(String(row.amount)) ||
    (row.category_id !== null && (typeof row.category_id !== 'string' || !uuidPattern.test(row.category_id))) ||
    (row.type === 'expense' && row.category_id === null) ||
    typeof row.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
    (row.note !== null && typeof row.note !== 'string') ||
    typeof row.created_at !== 'string' || !Number.isFinite(Date.parse(row.created_at))
  ) throw new Error('Invalid transaction record.');

  const year = Number(row.date.slice(0, 4));
  const month = Number(row.date.slice(5, 7));
  const day = Number(row.date.slice(8, 10));
  const leapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const daysInMonth = [31, leapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth[month - 1]) {
    throw new Error('Invalid transaction date.');
  }

  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    amount,
    categoryId: row.category_id,
    date: row.date,
    note: row.note,
    createdAt: row.created_at,
  };
}

function normalizeTransactionId(id: string): string {
  if (typeof id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    throw new Error('Invalid transaction ID.');
  }
  return id.toLowerCase();
}

function normalizeTransactionInput(input: TransactionInput): TransactionInput {
  if (
    !input || typeof input.amount !== 'number' || !Number.isFinite(input.amount) ||
    typeof input.date !== 'string' ||
    (input.categoryId !== null && typeof input.categoryId !== 'string') ||
    (input.note !== null && typeof input.note !== 'string')
  ) throw new Error('Invalid transaction input.');
  const validation = validateTransaction({
    type: input.type,
    amount: String(input.amount),
    categoryId: input.categoryId,
    date: input.date,
    note: input.note ?? '',
  });
  if (!validation.success) throw new Error('Invalid transaction input.');
  return validation.data;
}

function compareTransactions(left: PersistentTransaction, right: PersistentTransaction): number {
  if (left.date !== right.date) return left.date > right.date ? -1 : 1;
  const difference = Date.parse(right.createdAt) - Date.parse(left.createdAt);
  if (difference !== 0) return difference;
  const leftFraction = (left.createdAt.split('.')[1]?.split(/[Z+-]/)[0] ?? '').padEnd(6, '0');
  const rightFraction = (right.createdAt.split('.')[1]?.split(/[Z+-]/)[0] ?? '').padEnd(6, '0');
  const fractionalDifference = rightFraction.localeCompare(leftFraction);
  if (fractionalDifference !== 0) return fractionalDifference;
  return right.id.localeCompare(left.id);
}

export function PersistentTransactionsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [state, setState] = useState<{
    userId: string | null;
    identityVersion: number;
    operationVersion: number;
    transactions: PersistentTransaction[];
    isLoading: boolean;
    isSaving: boolean;
    error: string | null;
    retrievalError: string | null;
  }>({ userId: null, identityVersion: 0, operationVersion: 0, transactions: [], isLoading: false, isSaving: false, error: null, retrievalError: null });
  const activeUserId = useRef<string | null>(null);
  const requestVersion = useRef(0);
  const identityVersion = useRef(0);
  const retrievalPending = useRef(false);
  const savingVersion = useRef<number | null>(null);

  async function refreshTransactions(): Promise<void> {
    if (!userId || activeUserId.current !== userId) return;
    if (savingVersion.current !== null) throw new Error('A transaction is being saved. Please wait.');
    const version = ++requestVersion.current;
    const identity = identityVersion.current;
    retrievalPending.current = true;
    const isCurrent = () => activeUserId.current === userId && requestVersion.current === version;
    setState((current) => ({
      userId,
      identityVersion: identity,
      operationVersion: version,
      transactions: current.userId === userId && current.identityVersion === identity ? current.transactions : [],
      retrievalError: current.userId === userId && current.identityVersion === identity ? current.retrievalError : null,
      isLoading: true,
      isSaving: false,
      error: null,
    }));

    try {
      const pageSize = 500;
      let offset = 0;
      let expectedCount: number | null = null;
      const transactions: PersistentTransaction[] = [];
      const transactionIds = new Set<string>();

      while (true) {
        if (!isCurrent()) return;
        const { data, error, count } = await supabase
          .from('transactions')
          .select('id, user_id, type, amount, category_id, date, note, created_at', { count: 'exact' })
          .eq('user_id', userId)
          .order('date', { ascending: false })
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(offset, offset + pageSize - 1);
        if (!isCurrent()) return;
        if (error) throw error;
        if (!Array.isArray(data) || typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) {
          throw new Error('Invalid transaction collection.');
        }
        if (expectedCount === null) expectedCount = count;
        if (count !== expectedCount || data.length > pageSize || transactions.length + data.length > expectedCount) {
          throw new Error('Transaction collection changed.');
        }
        if (data.length === 0 && transactions.length < expectedCount) {
          throw new Error('Incomplete transaction collection.');
        }

        for (const record of data) {
          const transaction = mapTransaction(record, userId);
          if (transactionIds.has(transaction.id.toLowerCase())) throw new Error('Duplicate transaction record.');
          transactionIds.add(transaction.id.toLowerCase());
          transactions.push(transaction);
        }
        offset += data.length;
        if (transactions.length === expectedCount) break;
      }

      if (isCurrent()) setState((current) => current.userId === userId && current.identityVersion === identity && current.operationVersion === version
        ? { ...current, transactions, isLoading: false, error: null, retrievalError: null } : current);
    } catch {
      const message = 'Unable to load transactions. Please try again.';
      if (isCurrent()) setState((current) => current.userId === userId && current.identityVersion === identity && current.operationVersion === version
        ? { ...current, error: message, retrievalError: message } : current);
      throw new Error(message);
    } finally {
      if (isCurrent()) {
        retrievalPending.current = false;
        setState((current) => current.userId === userId && current.identityVersion === identity && current.operationVersion === version
          ? { ...current, isLoading: false } : current);
      }
    }
  }

  async function addTransaction(input: TransactionInput): Promise<PersistentTransaction> {
    if (!userId || activeUserId.current !== userId) throw new Error('Please log in to add a transaction.');
    if (savingVersion.current !== null) throw new Error('A transaction is being saved. Please wait.');
    if (retrievalPending.current) throw new Error('Transactions are loading. Please try again.');

    const version = ++requestVersion.current;
    const identity = identityVersion.current;
    savingVersion.current = version;
    const isCurrent = () => activeUserId.current === userId && requestVersion.current === version && savingVersion.current === version;
    setState((current) => current.userId === userId && current.identityVersion === identity
      ? { ...current, operationVersion: version, isSaving: true, error: null } : current);

    try {
      const validatedInput = normalizeTransactionInput(input);

      const { data, error } = await supabase
        .from('transactions')
        .insert({
          user_id: userId,
          type: validatedInput.type,
          amount: validatedInput.amount,
          category_id: validatedInput.categoryId,
          date: validatedInput.date,
          note: validatedInput.note,
        })
        .select('id, user_id, type, amount, category_id, date, note, created_at')
        .single();
      if (error) throw error;
      if (!isCurrent()) throw new Error('Obsolete transaction operation.');
      const transaction = mapTransaction(data, userId);

      setState((current) => {
        if (current.userId !== userId || current.identityVersion !== identity) return current;
        const existing = current.transactions;
        const transactions = [...existing.filter((item) => item.id !== transaction.id), transaction];
        transactions.sort(compareTransactions);
        return { ...current, transactions };
      });
      return transaction;
    } catch {
      const message = 'Unable to add transaction. Please try again.';
      if (isCurrent()) setState((current) => current.userId === userId && current.identityVersion === identity && current.operationVersion === version
        ? { ...current, error: message } : current);
      throw new Error(message);
    } finally {
      if (isCurrent()) {
        savingVersion.current = null;
        setState((current) => current.userId === userId && current.identityVersion === identity && current.operationVersion === version
          ? { ...current, isSaving: false } : current);
      }
    }
  }

  async function updateTransaction(id: string, input: TransactionInput): Promise<PersistentTransaction> {
    if (!userId || activeUserId.current !== userId) throw new Error('Please log in to update a transaction.');
    if (savingVersion.current !== null) throw new Error('A transaction is being saved. Please wait.');
    if (retrievalPending.current) throw new Error('Transactions are loading. Please try again.');

    const version = ++requestVersion.current;
    const identity = identityVersion.current;
    savingVersion.current = version;
    const isCurrent = () => activeUserId.current === userId && requestVersion.current === version && savingVersion.current === version;
    setState((current) => current.userId === userId && current.identityVersion === identity
      ? { ...current, operationVersion: version, isSaving: true, error: null } : current);

    try {
      const transactionId = normalizeTransactionId(id);
      const validatedInput = normalizeTransactionInput(input);
      const { data, error } = await supabase
        .from('transactions')
        .update({
          type: validatedInput.type,
          amount: validatedInput.amount,
          category_id: validatedInput.categoryId,
          date: validatedInput.date,
          note: validatedInput.note,
        })
        .eq('id', transactionId)
        .eq('user_id', userId)
        .select('id, user_id, type, amount, category_id, date, note, created_at')
        .single();
      if (error) throw error;
      if (!isCurrent()) throw new Error('Obsolete transaction operation.');
      const transaction = mapTransaction(data, userId);
      if (transaction.id !== transactionId) throw new Error('Transaction ID mismatch.');

      setState((current) => {
        if (current.userId !== userId || current.identityVersion !== identity) return current;
        const transactions = [...current.transactions.filter((item) => item.id !== transaction.id), transaction];
        transactions.sort(compareTransactions);
        return { ...current, transactions };
      });
      return transaction;
    } catch {
      const message = 'Unable to update transaction. Please try again.';
      if (isCurrent()) setState((current) => current.userId === userId && current.identityVersion === identity && current.operationVersion === version
        ? { ...current, error: message } : current);
      throw new Error(message);
    } finally {
      if (isCurrent()) {
        savingVersion.current = null;
        setState((current) => current.userId === userId && current.identityVersion === identity && current.operationVersion === version
          ? { ...current, isSaving: false } : current);
      }
    }
  }

  async function deleteTransaction(id: string): Promise<void> {
    if (!userId || activeUserId.current !== userId) throw new Error('Please log in to delete a transaction.');
    if (savingVersion.current !== null) throw new Error('A transaction is being saved. Please wait.');
    if (retrievalPending.current) throw new Error('Transactions are loading. Please try again.');

    const version = ++requestVersion.current;
    const identity = identityVersion.current;
    savingVersion.current = version;
    const isCurrent = () => activeUserId.current === userId && requestVersion.current === version && savingVersion.current === version;
    setState((current) => current.userId === userId && current.identityVersion === identity
      ? { ...current, operationVersion: version, isSaving: true, error: null } : current);

    try {
      const transactionId = normalizeTransactionId(id);
      const { data, error } = await supabase
        .from('transactions')
        .delete()
        .eq('id', transactionId)
        .eq('user_id', userId)
        .select('id, user_id')
        .single();
      if (error) throw error;
      if (!isCurrent()) throw new Error('Obsolete transaction operation.');
      if (!data || data.id !== transactionId || data.user_id !== userId) {
        throw new Error('Deleted transaction mismatch.');
      }

      setState((current) => {
        if (current.userId !== userId || current.identityVersion !== identity) return current;
        return { ...current, transactions: current.transactions.filter((item) => item.id !== transactionId) };
      });
    } catch {
      const message = 'Unable to delete transaction. Please try again.';
      if (isCurrent()) setState((current) => current.userId === userId && current.identityVersion === identity && current.operationVersion === version
        ? { ...current, error: message } : current);
      throw new Error(message);
    } finally {
      if (isCurrent()) {
        savingVersion.current = null;
        setState((current) => current.userId === userId && current.identityVersion === identity && current.operationVersion === version
          ? { ...current, isSaving: false } : current);
      }
    }
  }

  useEffect(() => {
    activeUserId.current = userId;
    identityVersion.current += 1;
    if (userId) {
      void refreshTransactions().catch(() => undefined);
    } else {
      setState({ userId: null, identityVersion: 0, operationVersion: 0, transactions: [], isLoading: false, isSaving: false, error: null, retrievalError: null });
    }

    return () => {
      activeUserId.current = null;
      requestVersion.current += 1;
      retrievalPending.current = false;
      savingVersion.current = null;
    };
  }, [userId]);

  return (
    <PersistentTransactionsContext.Provider value={{
      transactions: userId && state.userId === userId ? state.transactions : [],
      isLoading: !!userId && (state.userId !== userId || state.isLoading),
      isSaving: !!userId && state.userId === userId && state.isSaving,
      error: userId && state.userId === userId ? state.error : null,
      retrievalError: userId && state.userId === userId ? state.retrievalError : null,
      refreshTransactions,
      addTransaction,
      updateTransaction,
      deleteTransaction,
    }}>
      {children}
    </PersistentTransactionsContext.Provider>
  );
}

export function usePersistentTransactions() {
  const context = useContext(PersistentTransactionsContext);
  if (!context) throw new Error('usePersistentTransactions must be used within PersistentTransactionsProvider.');
  return context;
}
