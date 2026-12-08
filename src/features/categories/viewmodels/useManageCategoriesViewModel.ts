import { useState } from 'react';

import { useCategories } from '@/context/categories';
import { validateCategoryName } from '@/features/categories/categoryRules';

export function useManageCategoriesViewModel() {
  const { categories, isLoading, isSaving, error, refreshCategories, addCategory, updateCategory, deleteCategory } = useCategories();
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
    const validationError = validateCategoryName(newName, categories);
    if (validationError) {
      setAddError(validationError);
      return;
    }
    try {
      await addCategory({ name: newName, isCustom: true });
      setNewName('');
      setAddError(null);
    } catch (saveError) {
      setAddError(saveError instanceof Error ? saveError.message : 'Unable to add the category.');
    }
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
    if (!editingId) return;
    const validationError = validateCategoryName(editName, categories, editingId);
    if (validationError) {
      setEditError(validationError);
      return;
    }
    try {
      await updateCategory(editingId, { name: editName, isCustom: true });
      setEditingId(null);
      setEditError(null);
    } catch (saveError) {
      setEditError(saveError instanceof Error ? saveError.message : 'Unable to rename the category.');
    }
  }

  function askDelete(id: string) {
    setConfirmDeleteId(id);
    setDeleteError(null);
    setEditingId(null);
  }

  async function confirmDelete() {
    if (!confirmDeleteId) return;
    try {
      await deleteCategory(confirmDeleteId);
      setConfirmDeleteId(null);
      setDeleteError(null);
    } catch (removeError) {
      setDeleteError(removeError instanceof Error ? removeError.message : 'Unable to delete the category.');
    }
  }

  return {
    predefined, custom, isLoading, isSaving, loadError: error, refreshCategories,
    newName, setNewName, addError, submitNew,
    editingId, editName, setEditName, editError, startEdit, cancelEdit, submitEdit,
    confirmDeleteId, deleteError, askDelete, cancelDelete: () => setConfirmDeleteId(null), confirmDelete,
  };
}
