import { calculateTotals } from '../reportCalculations';
import type { PersistentTransaction } from '@/models/Transaction';

function transaction(overrides: Partial<PersistentTransaction>): PersistentTransaction {
  return {
    id: 'tx',
    userId: 'user-1',
    type: 'expense',
    amount: 0,
    categoryId: null,
    date: '2026-12-01',
    note: null,
    createdAt: '2026-12-01T00:00:00Z',
    ...overrides,
  };
}

describe('calculateTotals', () => {
  it('gives a 3,500 EGP balance for 5,000 EGP monthly income and 1,500 EGP expenses', () => {
    const decemberTransactions = [
      transaction({ id: 'salary', type: 'income', amount: 5000, date: '2026-12-01' }),
      transaction({ id: 'rent', type: 'expense', amount: 1000, date: '2026-12-03' }),
      transaction({ id: 'food', type: 'expense', amount: 500, date: '2026-12-10' }),
    ];

    const totals = calculateTotals(decemberTransactions);

    expect(totals.totalIncome).toBe(5000);
    expect(totals.totalExpenses).toBe(1500);
    expect(totals.balance).toBe(3500);
    expect(totals.incomeCount).toBe(1);
    expect(totals.expenseCount).toBe(2);
  });

  it('returns zero totals when there are no transactions', () => {
    expect(calculateTotals([])).toEqual({
      totalIncome: 0, totalExpenses: 0, balance: 0, incomeCount: 0, expenseCount: 0,
    });
  });

  it('adds decimal amounts without floating-point errors', () => {
    const totals = calculateTotals([
      transaction({ type: 'expense', amount: 0.1 }),
      transaction({ type: 'expense', amount: 0.2 }),
    ]);
    expect(totals.totalExpenses).toBe(0.3);
  });

  it('ignores invalid amounts such as zero, negative or NaN', () => {
    const totals = calculateTotals([
      transaction({ type: 'income', amount: 100 }),
      transaction({ type: 'income', amount: -50 }),
      transaction({ type: 'expense', amount: Number.NaN }),
      transaction({ type: 'expense', amount: 0 }),
    ]);
    expect(totals).toEqual({ totalIncome: 100, totalExpenses: 0, balance: 100, incomeCount: 1, expenseCount: 0 });
  });
});
