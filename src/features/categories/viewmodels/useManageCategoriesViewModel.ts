import { useRef, useState } from 'react';

import { errorFeedback, successFeedback } from '@/lib/haptics';
import { useCategories } from '@/context/categories';
import { validateCategoryName } from '@/features/categories/categoryRules';

export function useManageCategoriesViewModel() {
  const { categories, isLoading, isSaving, retrievalError, refreshCategories, addCategory, updateCategory, deleteCategory } = useCategories();
  const pending = useRef(false);
  const isBusy = isLoading || isSaving;
  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const predefined = categories.filter((category) => !category.isCustom);
  const custom = categories.filter((category) => category.isCustom);

  async function submitNew() {
    if (pending.current || isBusy || retrievalError) return;
    const validationError = validateCategoryName(newName, categories);
    if (validationError) {
      void errorFeedback();
      setAddError(validationError);
      return;
    }
    pending.current = true;
    try {
      await addCategory({ name: newName, isCustom: true });
      void successFeedback();
      setNewName('');
      setAddError(null);
    } catch (saveError) {
      void errorFeedback();
      setAddError(saveError instanceof Error ? saveError.message : 'Unable to add the category.');
    } finally { pending.current = false; }
  }

  function startEdit(id: string, name: string) {
    setEditingId(id);
    setEditName(name);
    setEditError(null);
    setConfirmDeleteId(null);
  }

  function cancelEdit() {
    setEditingId(null);
    setEditError(null);
  }

  async function submitEdit() {
    if (pending.current || isBusy || retrievalError) return;
    if (!editingId) return;
    const validationError = validateCategoryName(editName, categories, editingId);
    if (validationError) {
      void errorFeedback();
      setEditError(validationError);
      return;
    }
    pending.current = true;
    try {
      await updateCategory(editingId, { name: editName, isCustom: true });
      void successFeedback();
      setEditingId(null);
      setEditError(null);
    } catch (saveError) {
      void errorFeedback();
      setEditError(saveError instanceof Error ? saveError.message : 'Unable to rename the category.');
    } finally { pending.current = false; }
  }

  function askDelete(id: string) {
    setConfirmDeleteId(id);
    setDeleteError(null);
    setEditingId(null);
  }

  async function confirmDelete() {
    if (pending.current || isBusy || retrievalError) return;
    if (!confirmDeleteId) return;
    pending.current = true;
    try {
      await deleteCategory(confirmDeleteId);
      void successFeedback();
      setConfirmDeleteId(null);
      setDeleteError(null);
    } catch (removeError) {
      void errorFeedback();
      setDeleteError(removeError instanceof Error ? removeError.message : 'Unable to delete the category.');
    } finally { pending.current = false; }
  }

  return {
    predefined, custom, isLoading, isSaving, isBusy, loadError: retrievalError,
    isStale: !!retrievalError && categories.length > 0,
    refreshCategories: () => refreshCategories().catch(() => undefined),
    newName, setNewName, addError, submitNew,
    editingId, editName, setEditName, editError, startEdit, cancelEdit, submitEdit,
    confirmDeleteId, deleteError, askDelete, cancelDelete: () => setConfirmDeleteId(null), confirmDelete,
  };
}
