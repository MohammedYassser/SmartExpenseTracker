import {
  calculateBudgetSummary,
  calculateCategorySpending,
  calculateMonthlySummary,
  calculateTotals,
  filterByDateRange,
  filterByMonth,
  latestTransactionMonth,
  parseTransactionDate,
} from '../reportCalculations';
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

const categories = [
  { id: 'cat-food', name: 'Food' },
  { id: 'cat-transport', name: 'Transport' },
  { id: 'cat-salary', name: 'Salary' },
];

const sampleTransactions = [
  transaction({ id: 'nov-salary', type: 'income', amount: 4000, categoryId: 'cat-salary', date: '2026-11-30' }),
  transaction({ id: 'dec-salary', type: 'income', amount: 5000, categoryId: 'cat-salary', date: '2026-12-01' }),
  transaction({ id: 'dec-food-1', type: 'expense', amount: 600, categoryId: 'cat-food', date: '2026-12-05' }),
  transaction({ id: 'dec-food-2', type: 'expense', amount: 300, categoryId: 'cat-food', date: '2026-12-20' }),
  transaction({ id: 'dec-taxi', type: 'expense', amount: 400, categoryId: 'cat-transport', date: '2026-12-31' }),
  transaction({ id: 'dec-misc', type: 'expense', amount: 200, categoryId: null, date: '2026-12-15' }),
  transaction({ id: 'jan-food', type: 'expense', amount: 999, categoryId: 'cat-food', date: '2027-01-01' }),
  transaction({ id: 'bad-date', type: 'expense', amount: 50, categoryId: 'cat-food', date: '2026-02-30' }),
];

describe('parseTransactionDate', () => {
  it('reads valid dates and timestamps', () => {
    expect(parseTransactionDate('2026-12-08')).toEqual({ year: 2026, month: 12, day: 8 });
    expect(parseTransactionDate('2026-12-08T10:00:00Z')).toEqual({ year: 2026, month: 12, day: 8 });
  });

  it('rejects impossible or badly formatted dates', () => {
    expect(parseTransactionDate('2026-02-30')).toBeNull();
    expect(parseTransactionDate('2026-13-01')).toBeNull();
    expect(parseTransactionDate('08/12/2026')).toBeNull();
    expect(parseTransactionDate('')).toBeNull();
  });

  it('accepts 29 February only in leap years', () => {
    expect(parseTransactionDate('2028-02-29')).not.toBeNull();
    expect(parseTransactionDate('2027-02-29')).toBeNull();
  });
});

describe('filterByMonth', () => {
  it('keeps only transactions from the selected month, including the first and last day', () => {
    const ids = filterByMonth(sampleTransactions, 2026, 12).map((item) => item.id);
    expect(ids).toEqual(['dec-salary', 'dec-food-1', 'dec-food-2', 'dec-taxi', 'dec-misc']);
  });

  it('returns nothing for a month with no transactions', () => {
    expect(filterByMonth(sampleTransactions, 2026, 6)).toEqual([]);
  });
});

describe('filterByDateRange', () => {
  it('includes both the start and end dates', () => {
    const ids = filterByDateRange(sampleTransactions, '2026-11-30', '2026-12-05').map((item) => item.id);
    expect(ids).toEqual(['nov-salary', 'dec-salary', 'dec-food-1']);
  });

  it('throws when the range is invalid or reversed', () => {
    expect(() => filterByDateRange(sampleTransactions, '2026-12-31', '2026-12-01')).toThrow();
    expect(() => filterByDateRange(sampleTransactions, 'not-a-date', '2026-12-01')).toThrow();
  });
});

describe('latestTransactionMonth', () => {
  it('finds the most recent month that has a valid transaction', () => {
    expect(latestTransactionMonth(sampleTransactions)).toEqual({ year: 2027, month: 1 });
    expect(latestTransactionMonth([])).toBeNull();
  });
});

describe('calculateCategorySpending', () => {
  it('groups expenses by category name, sorted from highest to lowest', () => {
    const december = filterByMonth(sampleTransactions, 2026, 12);
    expect(calculateCategorySpending(december, categories)).toEqual([
      { categoryId: 'cat-food', name: 'Food', amount: 900, percentage: 60 },
      { categoryId: 'cat-transport', name: 'Transport', amount: 400, percentage: 26.7 },
      { categoryId: null, name: 'Uncategorized', amount: 200, percentage: 13.3 },
    ]);
  });

  it('puts expenses with a deleted category under Uncategorized', () => {
    const result = calculateCategorySpending(
      [transaction({ type: 'expense', amount: 75, categoryId: 'cat-deleted' })],
      categories,
    );
    expect(result).toEqual([{ categoryId: null, name: 'Uncategorized', amount: 75, percentage: 100 }]);
  });

  it('ignores income', () => {
    expect(calculateCategorySpending([transaction({ type: 'income', amount: 5000, categoryId: 'cat-salary' })], categories)).toEqual([]);
  });
});

describe('calculateBudgetSummary', () => {
  const budgets = [
    { id: 'b-food', categoryId: 'cat-food', amount: 1000, month: 12, year: 2026 },
    { id: 'b-transport', categoryId: 'cat-transport', amount: 300, month: 12, year: 2026 },
    { id: 'b-food-jan', categoryId: 'cat-food', amount: 800, month: 1, year: 2027 },
  ];

  it('compares only the selected month budgets with that month spending', () => {
    const summary = calculateBudgetSummary(budgets, sampleTransactions, categories, 2026, 12);
    expect(summary.items).toEqual([
      { budgetId: 'b-food', categoryId: 'cat-food', categoryName: 'Food', budgeted: 1000, spent: 900, remaining: 100, percentUsed: 90, isOverBudget: false },
      { budgetId: 'b-transport', categoryId: 'cat-transport', categoryName: 'Transport', budgeted: 300, spent: 400, remaining: -100, percentUsed: 133.3, isOverBudget: true },
    ]);
    expect(summary.totalBudget).toBe(1300);
    expect(summary.totalSpent).toBe(1300);
    expect(summary.remaining).toBe(0);
  });

  it('returns empty totals when the month has no budgets', () => {
    expect(calculateBudgetSummary(budgets, sampleTransactions, categories, 2026, 11)).toEqual({
      items: [], totalBudget: 0, totalSpent: 0, remaining: 0,
    });
  });
});

describe('calculateMonthlySummary', () => {
  it('gives the totals, top category and largest transactions for one month only', () => {
    const summary = calculateMonthlySummary(sampleTransactions, categories, 2026, 12);
    expect(summary.totalIncome).toBe(5000);
    expect(summary.totalExpenses).toBe(1500);
    expect(summary.balance).toBe(3500);
    expect(summary.totalCount).toBe(5);
    expect(summary.topCategory?.name).toBe('Food');
    expect(summary.largestIncome?.id).toBe('dec-salary');
    expect(summary.largestExpense?.id).toBe('dec-food-1');
  });
});
