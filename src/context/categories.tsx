import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { useAuth } from '@/context/auth';
import type { CategoriesContextValue } from '@/context/financialContracts';
import {
  cleanCategoryName,
  findMissingDefaultCategories,
  sortCategories,
  toCategoryErrorMessage,
  validateCategoryName,
} from '@/features/categories/categoryRules';
import { supabase } from '@/lib/supabase';
import { withTimeout } from '@/lib/withTimeout';
import type { Category, CategoryInput } from '@/models/Category';

interface CategoryRow {
  id: string;
  user_id: string;
  name: string;
  is_custom: boolean;
}

const CATEGORY_COLUMNS = 'id, user_id, name, is_custom';

function toCategory(row: CategoryRow): Category {
  return { id: row.id, userId: row.user_id, name: row.name, isCustom: row.is_custom };
}

const LOAD_ERROR = 'Unable to load categories. Please try again.';

async function selectCategories(userId: string): Promise<Category[]> {
  const { data, error } = await withTimeout((signal) => supabase
    .from('categories')
    .select(CATEGORY_COLUMNS)
    .eq('user_id', userId)
    .abortSignal(signal));
  if (error) throw error;
  return (data ?? []).map(toCategory);
}

/** Loads the user's categories, first adding any predefined ones they are missing. */
async function fetchCategories(userId: string): Promise<Category[]> {
  let loaded = await selectCategories(userId);
  const missing = findMissingDefaultCategories(loaded);
  if (missing.length > 0) {
    const { error } = await withTimeout((signal) => supabase
      .from('categories')
      .insert(missing.map((name) => ({ user_id: userId, name, is_custom: false })))
      .abortSignal(signal));
    // 23505 = another load inserted them at the same moment; the re-read below picks them up.
    if (error && error.code !== '23505') throw error;
    loaded = await selectCategories(userId);
  }
  return sortCategories(loaded);
}

const CategoriesContext = createContext<CategoriesContextValue | undefined>(undefined);

export function CategoriesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(userId !== null);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initial load. The provider is keyed by user id, so it remounts on login/logout.
  useEffect(() => {
    if (!userId) return;
    let isCurrent = true;
    fetchCategories(userId)
      .then((loaded) => {
        if (isCurrent) setCategories(loaded);
      })
      .catch((loadError: unknown) => {
        if (isCurrent) setError(toCategoryErrorMessage(loadError, LOAD_ERROR));
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
    };
  }, [userId]);

  const refreshCategories = useCallback(async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);
    try {
      setCategories(await fetchCategories(userId));
    } catch (loadError) {
      setError(toCategoryErrorMessage(loadError, LOAD_ERROR));
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  function requireUser(): string {
    if (!userId) throw new Error('Please log in to manage categories.');
    return userId;
  }

  async function addCategory(input: CategoryInput): Promise<Category> {
    const ownerId = requireUser();
    if (!input.isCustom) throw new Error('Predefined categories are created by the app and cannot be added manually.');
    const validationError = validateCategoryName(input.name, categories);
    if (validationError) throw new Error(validationError);

    setIsSaving(true);
    try {
      const { data, error: insertError } = await withTimeout((signal) => supabase
        .from('categories')
        .insert({ user_id: ownerId, name: cleanCategoryName(input.name), is_custom: true })
        .select(CATEGORY_COLUMNS)
        .abortSignal(signal)
        .single());
      if (insertError) throw insertError;
      const created = toCategory(data);
      setCategories((current) => sortCategories([...current, created]));
      return created;
    } catch (saveError) {
      throw new Error(toCategoryErrorMessage(saveError, 'Unable to add the category. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function updateCategory(id: string, input: CategoryInput): Promise<Category> {
    const ownerId = requireUser();
    const existing = categories.find((category) => category.id === id);
    if (!existing) throw new Error('Category not found.');
    if (!existing.isCustom || !input.isCustom) throw new Error('Predefined categories cannot be changed.');
    const validationError = validateCategoryName(input.name, categories, id);
    if (validationError) throw new Error(validationError);

    setIsSaving(true);
    try {
      const { data, error: updateError } = await withTimeout((signal) => supabase
        .from('categories')
        .update({ name: cleanCategoryName(input.name) })
        .eq('id', id)
        .eq('user_id', ownerId)
        .select(CATEGORY_COLUMNS)
        .abortSignal(signal)
        .single());
      if (updateError) throw updateError;
      const updated = toCategory(data);
      setCategories((current) => sortCategories(current.map((category) => category.id === id ? updated : category)));
      return updated;
    } catch (saveError) {
      throw new Error(toCategoryErrorMessage(saveError, 'Unable to rename the category. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteCategory(id: string): Promise<void> {
    const ownerId = requireUser();
    const existing = categories.find((category) => category.id === id);
    if (!existing) throw new Error('Category not found.');
    if (!existing.isCustom) throw new Error('Predefined categories cannot be deleted.');

    setIsSaving(true);
    try {
      const { error: deleteError } = await withTimeout((signal) => supabase
        .from('categories')
        .delete()
        .eq('id', id)
        .eq('user_id', ownerId)
        .abortSignal(signal));
      if (deleteError) throw deleteError;
      setCategories((current) => current.filter((category) => category.id !== id));
    } catch (deleteError) {
      throw new Error(toCategoryErrorMessage(deleteError, 'Unable to delete the category. Please try again.'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <CategoriesContext.Provider value={{
      categories, isLoading, isSaving, error,
      refreshCategories, addCategory, updateCategory, deleteCategory,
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

/** Looks up a category by id; shared by budgets and transactions to show names from category_id. */
export function useCategoryLookup() {
  const { categories } = useCategories();
  return useCallback(
    (id: string | null | undefined) => (id ? categories.find((category) => category.id === id) : undefined),
    [categories],
  );
}
