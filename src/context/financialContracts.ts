import type { BudgetInput, PersistentBudget } from '@/models/Budget';
import type { Category, CategoryInput } from '@/models/Category';
import type { PersistentTransaction, TransactionInput } from '@/models/Transaction';

export interface CategoriesContextValue {
  categories: Category[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  retrievalError: string | null;
  refreshCategories: () => Promise<void>;
  addCategory: (input: CategoryInput) => Promise<Category>;
  updateCategory: (id: string, input: CategoryInput) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;
}

export interface TransactionsContextValue {
  transactions: PersistentTransaction[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  retrievalError: string | null;
  refreshTransactions: () => Promise<void>;
  addTransaction: (input: TransactionInput) => Promise<PersistentTransaction>;
  updateTransaction: (id: string, input: TransactionInput) => Promise<PersistentTransaction>;
  deleteTransaction: (id: string) => Promise<void>;
}

export interface BudgetsContextValue {
  budgets: PersistentBudget[];
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  retrievalError: string | null;
  refreshBudgets: () => Promise<void>;
  addBudget: (input: BudgetInput) => Promise<PersistentBudget>;
  updateBudget: (id: string, input: BudgetInput) => Promise<PersistentBudget>;
  deleteBudget: (id: string) => Promise<void>;
}
