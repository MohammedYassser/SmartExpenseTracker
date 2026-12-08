import { calculateBudgetSummary, calculateMonthlySummary } from '../reportCalculations';
import { toReportData } from '../reportData';

const transactions = [
  { id: '1', type: 'income' as const, amount: 5000, category: 'Salary', date: '2026-12-01', note: 'Monthly salary' },
  { id: '2', type: 'expense' as const, amount: 1000, category: 'Food', date: '2026-12-02', note: '' },
  { id: '3', type: 'expense' as const, amount: 500, category: ' food ', date: '2026-12-20', note: 'Groceries' },
  { id: '4', type: 'expense' as const, amount: 300, category: 'Transport', date: '2026-11-15', note: 'Taxi' },
];
const budgets = [{ id: 'b1', category: 'Food', amount: 1200 }];

describe('toReportData', () => {
  const data = toReportData(transactions, budgets, 2026, 12);

  it('turns category names into shared category IDs, ignoring case and spaces', () => {
    expect(data.categories).toEqual([
      { id: 'salary', name: 'Salary' },
      { id: 'food', name: 'Food' },
      { id: 'transport', name: 'Transport' },
    ]);
    expect(data.transactions.map((item) => item.categoryId)).toEqual(['salary', 'food', 'food', 'transport']);
    expect(data.transactions[1].note).toBeNull();
  });

  it('gives a 3,500 EGP balance for the December report and keeps November out', () => {
    const summary = calculateMonthlySummary(data.transactions, data.categories, 2026, 12);
    expect(summary.totalIncome).toBe(5000);
    expect(summary.totalExpenses).toBe(1500);
    expect(summary.balance).toBe(3500);
    expect(summary.categorySpending).toEqual([{ categoryId: 'food', name: 'Food', amount: 1500, percentage: 100 }]);
  });

  it('links budgets to the same categories so budget spending is correct', () => {
    const summary = calculateBudgetSummary(data.budgets, data.transactions, data.categories, 2026, 12);
    expect(summary.items[0]).toMatchObject({ categoryName: 'Food', budgeted: 1200, spent: 1500, remaining: -300, isOverBudget: true });
  });
});
