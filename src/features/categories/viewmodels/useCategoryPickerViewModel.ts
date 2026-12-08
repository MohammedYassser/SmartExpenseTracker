import { useCategories } from '@/context/categories';

export function useCategoryPickerViewModel() {
  const { categories, isLoading, isSaving, retrievalError, refreshCategories } = useCategories();

  return {
    categories,
    retrievalError,
    showLoading: isLoading && categories.length === 0,
    showLoadError: !!retrievalError && categories.length === 0,
    isSelectionDisabled: isLoading || isSaving || !!retrievalError,
    isRetryDisabled: isLoading || isSaving,
    retry: () => refreshCategories().catch(() => undefined),
  };
}
