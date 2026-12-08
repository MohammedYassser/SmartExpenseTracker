import type { PersistentTransaction } from '@/models/Transaction';

export type TransactionAmount = Pick<PersistentTransaction, 'type' | 'amount'>;

export interface FinancialTotals {
  totalIncome: number;
  totalExpenses: number;
  balance: number;
  incomeCount: number;
  expenseCount: number;
}

function toPiastres(amount: number) {
  return Math.round(amount * 100);
}

function isValidAmount(amount: number) {
  return Number.isFinite(amount) && amount > 0;
}

export function calculateTotals(transactions: readonly TransactionAmount[]): FinancialTotals {
  let incomePiastres = 0;
  let expensePiastres = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  for (const transaction of transactions) {
    if (!isValidAmount(transaction.amount)) continue;
    if (transaction.type === 'income') {
      incomePiastres += toPiastres(transaction.amount);
      incomeCount += 1;
    } else if (transaction.type === 'expense') {
      expensePiastres += toPiastres(transaction.amount);
      expenseCount += 1;
    }
  }

  return {
    totalIncome: incomePiastres / 100,
    totalExpenses: expensePiastres / 100,
    balance: (incomePiastres - expensePiastres) / 100,
    incomeCount,
    expenseCount,
  };
}
