export interface Transaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  category: string;
  date: string;
  note: string;
}

export interface PersistentTransaction {
  id: string;
  userId: string;
  type: 'income' | 'expense';
  amount: number;
  categoryId: string | null;
  date: string;
  note: string | null;
  createdAt: string;
}

export interface TransactionInput {
  type: 'income' | 'expense';
  amount: number;
  categoryId: string | null;
  date: string;
  note: string | null;
}
