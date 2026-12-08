import { useEffect, useRef } from 'react';

import { selectionFeedback } from '@/lib/haptics';
import { useCategories } from '@/context/categories';

export function useCategoryPickerViewModel(selectedId: string | null, onSelect: (id: string) => void) {
  const { categories, isLoading, isSaving, retrievalError, refreshCategories } = useCategories();

  const selected = useRef(selectedId);
  useEffect(() => { selected.current = selectedId; }, [selectedId]);
  const isSelectionDisabled = isLoading || isSaving || !!retrievalError;

  function selectCategory(id: string) {
    if (isSelectionDisabled || id === selected.current || !categories.some((category) => category.id === id)) return;
    selected.current = id;
    onSelect(id);
    void selectionFeedback();
  }

  return {
    categories,
    retrievalError,
    showLoading: isLoading && categories.length === 0,
    showLoadError: !!retrievalError && categories.length === 0,
    isSelectionDisabled,
    selectCategory,
    isRetryDisabled: isLoading || isSaving,
    retry: () => refreshCategories().catch(() => undefined),
  };
}
