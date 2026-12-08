import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { useAuth } from '@/context/auth';
import type { CategoriesContextValue } from '@/context/financialContracts';
import {
  CATEGORY_NAME_MAX_LENGTH, cleanCategoryName, findMissingDefaultCategories, sortCategories,
  toCategoryErrorMessage, validateCategoryName,
} from '@/features/categories/categoryRules';
import { supabase } from '@/lib/supabase';
import { withTimeout } from '@/lib/withTimeout';
import type { CategoryInput, Category } from '@/models/Category';

const COLUMNS = 'id, user_id, name, is_custom';
const LOAD_ERROR = 'Unable to load categories. Please try again.';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function toCategory(record: unknown, userId: string): Category {
  if (!record || typeof record !== 'object') throw new Error('Invalid category record.');
  const row = record as Record<string, unknown>;
  if (typeof row.id !== 'string' || !UUID.test(row.id) || row.user_id !== userId) {
    throw new Error('Invalid category owner or ID.');
  }
  if (typeof row.name !== 'string' || !cleanCategoryName(row.name)
    || cleanCategoryName(row.name).length > CATEGORY_NAME_MAX_LENGTH || typeof row.is_custom !== 'boolean') {
    throw new Error('Invalid category record.');
  }
  return { id: row.id.toLowerCase(), userId, name: row.name, isCustom: row.is_custom };
}

async function selectCategories(userId: string, isCurrent: () => boolean): Promise<Category[]> {
  const loaded: Category[] = [];
  const ids = new Set<string>();
  let expectedCount: number | null = null;
  let offset = 0;
  while (true) {
    if (!isCurrent()) throw new Error('Obsolete retrieval.');
    const { data, error, count } = await withTimeout((signal) => supabase.from('categories')
      .select(COLUMNS, { count: 'exact' }).eq('user_id', userId)
      .order('name', { ascending: true }).order('id', { ascending: true })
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
      const item = toCategory(row, userId);
      if (ids.has(item.id)) throw new Error('Duplicate record.');
      ids.add(item.id);
      loaded.push(item);
    }
    offset += data.length;
    if (loaded.length === expectedCount) return sortCategories(loaded);
  }
}

const CategoriesContext = createContext<CategoriesContextValue | undefined>(undefined);

export function CategoriesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const latestUser = useRef(userId);
  latestUser.current = userId;
  const activeUser = useRef<string | null>(null);
  const operationVersion = useRef(0);
  const savingVersion = useRef<number | null>(null);
  const initializationVersion = useRef<number | null>(null);
  const retrievalPending = useRef(false);
  const retrievalResult = useRef<{ userId: string | null; ready: boolean; error: string | null }>({
    userId: null, ready: false, error: null,
  });
  const confirmed = useRef<Category[]>([]);
  const [state, setState] = useState<{
    userId: string | null; version: number; categories: Category[];
    isLoading: boolean; isSaving: boolean; error: string | null; retrievalError: string | null;
  }>({ userId: null, version: 0, categories: [], isLoading: false, isSaving: false, error: null, retrievalError: null });

  function isCurrent(version: number) {
    return !!userId && latestUser.current === userId && activeUser.current === userId && operationVersion.current === version;
  }

  const refreshCategories = useCallback(async () => {
    if (!userId || latestUser.current !== userId || activeUser.current !== userId) return;
    if (savingVersion.current !== null) throw new Error('Please wait for the current save to finish.');
    if (initializationVersion.current !== null) throw new Error('Please wait for category initialization to finish.');
    const version = ++operationVersion.current;
    retrievalPending.current = true;
    setState((current) => isCurrent(version) ? {
      ...current, userId, version, categories: confirmed.current,
      isLoading: true, isSaving: false, error: null,
      retrievalError: retrievalResult.current.userId === userId ? retrievalResult.current.error : null,
    } : current);
    try {
      let loaded = await selectCategories(userId, () => isCurrent(version));
      for (let attempt = 0; attempt < 3; attempt += 1) {
        const missing = findMissingDefaultCategories(loaded);
        if (missing.length === 0) break;
        if (!isCurrent(version)) return;
        initializationVersion.current = version;
        try {
          const { error } = await supabase.from('categories')
            .insert(missing.map((name) => ({ user_id: userId, name, is_custom: false })));
          if (!isCurrent(version)) return;
          if (error && error.code !== '23505') throw error;
        } finally {
          if (initializationVersion.current === version) initializationVersion.current = null;
        }
        loaded = await selectCategories(userId, () => isCurrent(version));
      }
      if (findMissingDefaultCategories(loaded).length > 0) {
        throw new Error('Incomplete predefined categories.');
      }
      if (!isCurrent(version)) return;
      retrievalResult.current = { userId, ready: true, error: null };
      confirmed.current = loaded;
      setState((current) => isCurrent(version) && current.version === version
        ? { ...current, categories: loaded, error: null, retrievalError: null } : current);
    } catch (loadError) {
      if (!isCurrent(version)) return;
      const message = toCategoryErrorMessage(loadError, LOAD_ERROR);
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

  async function saveCategory(action: 'add' | 'update' | 'delete', id?: string, input?: CategoryInput): Promise<Category | undefined> {
    if (!userId || latestUser.current !== userId || activeUser.current !== userId) throw new Error('Please log in to manage categories.');
    if (savingVersion.current !== null || retrievalPending.current) throw new Error('Please wait for the current operation to finish.');
    if (retrievalResult.current.userId !== userId || !retrievalResult.current.ready) {
      throw new Error('Refresh categories successfully before making changes.');
    }
    const version = ++operationVersion.current;
    savingVersion.current = version;
    setState((current) => isCurrent(version) ? { ...current, userId, version, categories: confirmed.current, isLoading: false, isSaving: true, error: null, retrievalError: retrievalResult.current.error } : current);
    let requestStarted = false;
    try {
      if (action !== 'add' && (!id || !UUID.test(id))) throw new Error('Invalid category ID.');
      id = id?.toLowerCase();
      const existing = confirmed.current.find((item) => item.id === id);
      if (action !== 'add' && !existing) throw new Error('Category not found.');
      if (action !== 'add' && !existing?.isCustom) throw new Error('Predefined categories cannot be changed or deleted.');
      if (action !== 'delete') {
        if (!input || input.isCustom !== true || typeof input.name !== 'string') throw new Error('Only custom categories can be saved.');
        const validation = validateCategoryName(input.name, confirmed.current, id);
        if (validation) throw new Error(validation);
      }
      requestStarted = true;
      let query;
      if (action === 'add') {
        query = supabase.from('categories').insert({ user_id: userId, name: cleanCategoryName(input!.name), is_custom: true });
      } else if (action === 'update') {
        query = supabase.from('categories').update({ name: cleanCategoryName(input!.name) }).eq('id', id!).eq('user_id', userId).eq('is_custom', true);
      } else {
        query = supabase.from('categories').delete().eq('id', id!).eq('user_id', userId).eq('is_custom', true);
      }
      const { data, error } = await query.select(COLUMNS).single();
      if (!isCurrent(version)) throw new Error('Obsolete category operation.');
      if (error) throw error;
      const saved = toCategory(data, userId);
      if (action !== 'add' && saved.id !== id) throw new Error('Unexpected affected record.');
      if (action === 'add' && confirmed.current.some((item) => item.id === saved.id)) throw new Error('Duplicate saved record.');
      if (action !== 'delete' && (!saved.isCustom || saved.name !== cleanCategoryName(input!.name))) {
        throw new Error('Unexpected saved category.');
      }
      const next = sortCategories([
        ...confirmed.current.filter((item) => item.id !== saved.id),
        ...(action === 'delete' ? [] : [saved]),
      ]);
      confirmed.current = next;
      setState((current) => isCurrent(version) && current.version === version ? { ...current, categories: next } : current);
      return action === 'delete' ? undefined : saved;
    } catch (saveError) {
      const message = !requestStarted && saveError instanceof Error ? saveError.message : toCategoryErrorMessage(saveError, 'Unable to save changes. Refresh categories before trying again.');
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
    initializationVersion.current = null;
    operationVersion.current += 1;
    confirmed.current = [];
    retrievalResult.current = { userId, ready: false, error: null };
    savingVersion.current = null;
    retrievalPending.current = false;
    setState({ userId, version: operationVersion.current, categories: [], isLoading: !!userId, isSaving: false, error: null, retrievalError: null });
    if (userId) void refreshCategories().catch(() => undefined);
    return () => {
      activeUser.current = null;
      initializationVersion.current = null;
      operationVersion.current += 1;
      savingVersion.current = null;
      retrievalPending.current = false;
      confirmed.current = [];
      retrievalResult.current = { userId: null, ready: false, error: null };
    };
  }, [userId, refreshCategories]);

  return (
    <CategoriesContext.Provider value={{
      categories: userId && state.userId === userId ? state.categories : [],
      isLoading: !!userId && (state.userId !== userId || state.isLoading),
      isSaving: !!userId && state.userId === userId && state.isSaving,
      error: userId && state.userId === userId ? state.error : null,
      retrievalError: userId && state.userId === userId ? state.retrievalError : null,
      refreshCategories,
      addCategory: async (input) => (await saveCategory('add', undefined, input))!,
      updateCategory: async (id, input) => (await saveCategory('update', id, input))!,
      deleteCategory: async (id) => { await saveCategory('delete', id); },
    }}>
      {children}
    </CategoriesContext.Provider>
  );
}

export function useCategories() {
  const context = useContext(CategoriesContext);
  if (!context) throw new Error('useCategories must be used within CategoriesProvider.');
  return context;
}

export function useCategoryLookup() {
  const { categories } = useCategories();
  return useCallback(
    (id: string | null | undefined) => (id ? categories.find((category) => category.id === id) : undefined),
    [categories],
  );
}
