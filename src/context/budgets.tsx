import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { useAuth } from '@/context/auth';
import type { BudgetsContextValue } from '@/context/financialContracts';
import {
  findDuplicateBudget, formatPeriod, isValidPeriod, parseBudgetAmount, toBudgetErrorMessage,
} from '@/features/budget/budgetRules';
import { supabase } from '@/lib/supabase';
import { withTimeout } from '@/lib/withTimeout';
import type { BudgetInput, PersistentBudget } from '@/models/Budget';

const COLUMNS = 'id, user_id, category_id, amount, month, year, created_at';
const LOAD_ERROR = 'Unable to load budgets. Please try again.';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toBudget(record: unknown, userId: string): PersistentBudget {
  if (!record || typeof record !== 'object') throw new Error('Invalid budget record.');
  const row = record as Record<string, unknown>;
  if (typeof row.id !== 'string' || !UUID.test(row.id) || row.user_id !== userId) {
    throw new Error('Invalid budget owner or ID.');
  }
  const amount = typeof row.amount === 'number' || typeof row.amount === 'string' ? Number(row.amount) : NaN;
  if (typeof row.category_id !== 'string' || !UUID.test(row.category_id)
    || !Number.isFinite(amount) || parseBudgetAmount(String(row.amount)) === null
    || typeof row.month !== 'number' || typeof row.year !== 'number'
    || !isValidPeriod({ month: row.month, year: row.year })
    || typeof row.created_at !== 'string' || !Number.isFinite(Date.parse(row.created_at))) {
    throw new Error('Invalid budget record.');
  }
  return {
    id: row.id.toLowerCase(), userId, categoryId: row.category_id.toLowerCase(),
    amount, month: row.month, year: row.year, createdAt: row.created_at,
  };
}

function sortBudgets(budgets: PersistentBudget[]): PersistentBudget[] {
  return [...budgets].sort((a, b) => b.year - a.year || b.month - a.month
    || a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}

async function selectBudgets(userId: string, isCurrent: () => boolean): Promise<PersistentBudget[]> {
  const loaded: PersistentBudget[] = [];
  const ids = new Set<string>();
  let expectedCount: number | null = null;
  let offset = 0;
  while (true) {
    if (!isCurrent()) throw new Error('Obsolete retrieval.');
    const { data, error, count } = await withTimeout((signal) => supabase.from('budgets')
      .select(COLUMNS, { count: 'exact' }).eq('user_id', userId)
      .order('year', { ascending: false }).order('month', { ascending: false }).order('created_at', { ascending: true }).order('id', { ascending: true })
      .range(offset, offset + 499).abortSignal(signal));
    if (!isCurrent()) throw new Error('Obsolete retrieval.');
    if (error) throw error;
    if (!Array.isArray(data) || typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0) {
      throw new Error('Invalid collection count.');
    }
    if (expectedCount === null) expectedCount = count;
    if (count !== expectedCount || data.length > 500 || loaded.length + data.length > count
      || (data.length === 0 && loaded.length < count)) throw new Error('Incomplete or changed collection.');
    for (const row of data) {
      const item = toBudget(row, userId);
      if (ids.has(item.id)) throw new Error('Duplicate record.');
      ids.add(item.id);
      loaded.push(item);
    }
    offset += data.length;
    if (loaded.length === expectedCount) return sortBudgets(loaded);
  }
}

const BudgetsContext = createContext<BudgetsContextValue | undefined>(undefined);

export function BudgetsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const latestUser = useRef(userId);
  latestUser.current = userId;
  const activeUser = useRef<string | null>(null);
  const operationVersion = useRef(0);
  const savingVersion = useRef<number | null>(null);
  const retrievalPending = useRef(false);
  const retrievalResult = useRef<{ userId: string | null; ready: boolean; error: string | null }>({
    userId: null, ready: false, error: null,
  });
  const confirmed = useRef<PersistentBudget[]>([]);
  const [state, setState] = useState<{
    userId: string | null; version: number; budgets: PersistentBudget[];
    isLoading: boolean; isSaving: boolean; error: string | null; retrievalError: string | null;
  }>({ userId: null, version: 0, budgets: [], isLoading: false, isSaving: false, error: null, retrievalError: null });

  function isCurrent(version: number) {
    return !!userId && latestUser.current === userId && activeUser.current === userId && operationVersion.current === version;
  }

  const refreshBudgets = useCallback(async () => {
    if (!userId || latestUser.current !== userId || activeUser.current !== userId) return;
    if (savingVersion.current !== null) throw new Error('Please wait for the current save to finish.');
    const version = ++operationVersion.current;
    retrievalPending.current = true;
    setState((current) => isCurrent(version) ? {
      ...current, userId, version, budgets: confirmed.current,
      isLoading: true, isSaving: false, error: null,
      retrievalError: retrievalResult.current.userId === userId ? retrievalResult.current.error : null,
    } : current);
    try {
      let loaded = await selectBudgets(userId, () => isCurrent(version));
      if (!isCurrent(version)) return;
      retrievalResult.current = { userId, ready: true, error: null };
      confirmed.current = loaded;
      setState((current) => isCurrent(version) && current.version === version
        ? { ...current, budgets: loaded, error: null, retrievalError: null } : current);
    } catch (loadError) {
      if (!isCurrent(version)) return;
      const message = toBudgetErrorMessage(loadError, LOAD_ERROR);
      retrievalResult.current = { userId, ready: false, error: message };
      setState((current) => isCurrent(version) && current.version === version
        ? { ...current, error: message, retrievalError: message } : current);
      throw new Error(message);
    } finally {
      if (isCurrent(version)) {
        retrievalPending.current = false;
        setState((current) => isCurrent(version) && current.version === version ? { ...current, isLoading: false } : current);
      }
    }
  }, [userId]);

  async function saveBudget(action: 'add' | 'update' | 'delete', id?: string, input?: BudgetInput): Promise<PersistentBudget | undefined> {
    if (!userId || latestUser.current !== userId || activeUser.current !== userId) throw new Error('Please log in to manage budgets.');
    if (savingVersion.current !== null || retrievalPending.current) throw new Error('Please wait for the current operation to finish.');
    if (retrievalResult.current.userId !== userId || !retrievalResult.current.ready) {
      throw new Error('Refresh budgets successfully before making changes.');
    }
    const version = ++operationVersion.current;
    savingVersion.current = version;
    setState((current) => isCurrent(version) ? { ...current, userId, version, budgets: confirmed.current, isLoading: false, isSaving: true, error: null, retrievalError: retrievalResult.current.error } : current);
    let requestStarted = false;
    try {
      if (action !== 'add' && (!id || !UUID.test(id))) throw new Error('Invalid budget ID.');
      id = id?.toLowerCase();
      const existing = confirmed.current.find((item) => item.id === id);
      if (action !== 'add' && !existing) throw new Error('Budget not found.');
      if (action !== 'delete') {
        if (!input || typeof input.categoryId !== 'string' || !UUID.test(input.categoryId)
          || typeof input.amount !== 'number' || parseBudgetAmount(String(input.amount)) === null
          || !isValidPeriod(input)) throw new Error('Please check the category, amount, month and year.');
        input = { ...input, categoryId: input.categoryId.toLowerCase() };
        if (findDuplicateBudget(input, confirmed.current, id)) {
          throw new Error(`You already have a budget for this category in ${formatPeriod(input)}.`);
        }
      }
      requestStarted = true;
      let query;
      if (action === 'add') {
        query = supabase.from('budgets').insert({ user_id: userId, category_id: input!.categoryId, amount: input!.amount, month: input!.month, year: input!.year });
      } else if (action === 'update') {
        query = supabase.from('budgets').update({ category_id: input!.categoryId, amount: input!.amount, month: input!.month, year: input!.year }).eq('id', id!).eq('user_id', userId);
      } else {
        query = supabase.from('budgets').delete().eq('id', id!).eq('user_id', userId);
      }
      const { data, error } = await query.select(COLUMNS).single();
      if (!isCurrent(version)) throw new Error('Obsolete budget operation.');
      if (error) throw error;
      const saved = toBudget(data, userId);
      if (action !== 'add' && saved.id !== id) throw new Error('Unexpected affected record.');
      if (action === 'add' && confirmed.current.some((item) => item.id === saved.id)) throw new Error('Duplicate saved record.');
      if (action !== 'delete' && (saved.categoryId !== input!.categoryId || saved.amount !== input!.amount
        || saved.month !== input!.month || saved.year !== input!.year)) throw new Error('Unexpected saved budget.');
      const next = sortBudgets([
        ...confirmed.current.filter((item) => item.id !== saved.id),
        ...(action === 'delete' ? [] : [saved]),
      ]);
      confirmed.current = next;
      setState((current) => isCurrent(version) && current.version === version ? { ...current, budgets: next } : current);
      return action === 'delete' ? undefined : saved;
    } catch (saveError) {
      const message = !requestStarted && saveError instanceof Error ? saveError.message : toBudgetErrorMessage(saveError, 'Unable to save changes. Refresh budgets before trying again.');
      if (isCurrent(version)) setState((current) => isCurrent(version) && current.version === version ? { ...current, error: message } : current);
      throw new Error(message);
    } finally {
      if (isCurrent(version) && savingVersion.current === version) {
        savingVersion.current = null;
        setState((current) => isCurrent(version) && current.version === version ? { ...current, isSaving: false } : current);
      }
    }
  }

  useEffect(() => {
    activeUser.current = userId;
    operationVersion.current += 1;
    confirmed.current = [];
    retrievalResult.current = { userId, ready: false, error: null };
    savingVersion.current = null;
    retrievalPending.current = false;
    setState({ userId, version: operationVersion.current, budgets: [], isLoading: !!userId, isSaving: false, error: null, retrievalError: null });
    if (userId) void refreshBudgets().catch(() => undefined);
    return () => {
      activeUser.current = null;
      operationVersion.current += 1;
      savingVersion.current = null;
      retrievalPending.current = false;
      confirmed.current = [];
      retrievalResult.current = { userId: null, ready: false, error: null };
    };
  }, [userId, refreshBudgets]);

  return (
    <BudgetsContext.Provider value={{
      budgets: userId && state.userId === userId ? state.budgets : [],
      isLoading: !!userId && (state.userId !== userId || state.isLoading),
      isSaving: !!userId && state.userId === userId && state.isSaving,
      error: userId && state.userId === userId ? state.error : null,
      retrievalError: userId && state.userId === userId ? state.retrievalError : null,
      refreshBudgets,
      addBudget: async (input) => (await saveBudget('add', undefined, input))!,
      updateBudget: async (id, input) => (await saveBudget('update', id, input))!,
      deleteBudget: async (id) => { await saveBudget('delete', id); },
    }}>
      {children}
    </BudgetsContext.Provider>
  );
}

export function useBudgets() {
  const context = useContext(BudgetsContext);
  if (!context) throw new Error('useBudgets must be used within BudgetsProvider.');
  return context;
}
