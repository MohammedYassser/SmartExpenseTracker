import {
  calculateBudgetStatus,
  calculateSpent,
  getBudgetStatus,
  type SpendingTransaction,
} from '@/features/budget/budgetSpending';

function expense(amount: number, overrides: Partial<SpendingTransaction> = {}): SpendingTransaction {
  return { type: 'expense', amount, categoryId: 'food-id', date: '2026-12-10', ...overrides };
}

const foodBudget = { categoryId: 'food-id', amount: 2000, month: 12, year: 2026 };

describe('budget spending', () => {
  it('marks a 2,000 EGP budget with 2,500 EGP matching monthly spending as exceeded by 500 EGP', () => {
    const transactions = [expense(1500), expense(1000)];

    const status = calculateBudgetStatus(foodBudget, transactions);

    expect(status.spent).toBe(2500);
    expect(status.level).toBe('exceeded');
    expect(status.exceededBy).toBe(500);
    expect(status.remaining).toBe(-500);
  });

  it('only counts expenses in the same category, month and year', () => {
    const transactions = [
      expense(1500),
      expense(1000),
      expense(700, { type: 'income' }),
      expense(400, { categoryId: 'bills-id' }),
      expense(300, { categoryId: null }),
      expense(200, { date: '2026-11-30' }),
      expense(100, { date: '2025-12-10' }),
    ];

    expect(calculateSpent(foodBudget, transactions)).toBe(2500);
  });

  it('warns from 80% and only marks spending above 100% as exceeded', () => {
    expect(getBudgetStatus(2000, 1599).level).toBe('ok');
    expect(getBudgetStatus(2000, 1600).level).toBe('warning');
    expect(getBudgetStatus(2000, 2000).level).toBe('warning');
    expect(getBudgetStatus(2000, 2000.01).level).toBe('exceeded');
  });

  it('adds decimal amounts without rounding errors', () => {
    expect(calculateSpent(foodBudget, [expense(0.1), expense(0.2)])).toBe(0.3);
  });
});
