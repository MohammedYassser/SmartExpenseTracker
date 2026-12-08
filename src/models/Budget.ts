export interface Budget {
  id: string;
  category: string;
  amount: number;
}

export interface PersistentBudget {
  id: string;
  userId: string;
  categoryId: string;
  amount: number;
  month: number;
  year: number;
  createdAt: string;
}

export interface BudgetInput {
  categoryId: string;
  amount: number;
  month: number;
  year: number;
}
