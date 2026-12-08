import { calculateBudgetSummary, calculateMonthlySummary } from '../reportCalculations';
import { toReportData } from '../reportData';

const transactions = [
  { id: '1', type: 'income' as const, amount: 5000, categoryId: '00000000-0000-4000-8000-000000000001', date: '2026-12-01', note: 'Monthly salary' },
  { id: '2', type: 'expense' as const, amount: 1000, categoryId: '00000000-0000-4000-8000-000000000002', date: '2026-12-02', note: '' },
  { id: '3', type: 'expense' as const, amount: 500, categoryId: '00000000-0000-4000-8000-000000000002', date: '2026-12-20', note: 'Groceries' },
  { id: '4', type: 'expense' as const, amount: 300, categoryId: '00000000-0000-4000-8000-000000000003', date: '2026-11-15', note: 'Taxi' },
];
const budgets = [{ id: 'b1', categoryId: '00000000-0000-4000-8000-000000000002', amount: 1200, month: 12, year: 2026 }];
const categories = [
  { id: '00000000-0000-4000-8000-000000000001', name: 'Salary' },
  { id: '00000000-0000-4000-8000-000000000002', name: 'Food' },
  { id: '00000000-0000-4000-8000-000000000003', name: 'Transport' },
];

describe('toReportData', () => {
  const data = toReportData(transactions, budgets, categories);

  it('preserves actual category IDs, budget periods and nullable notes', () => {
    expect(data.categories).toEqual(categories);
    expect(data.transactions.map((item) => item.categoryId)).toEqual([
      categories[0].id, categories[1].id, categories[1].id, categories[2].id,
    ]);
    expect(data.transactions[1].note).toBeNull();
    expect(data.budgets[0]).toEqual(budgets[0]);
  });

  it('gives a 3,500 EGP balance for the December report and keeps November out', () => {
    const summary = calculateMonthlySummary(data.transactions, data.categories, 2026, 12);
    expect(summary.totalIncome).toBe(5000);
    expect(summary.totalExpenses).toBe(1500);
    expect(summary.balance).toBe(3500);
    expect(summary.categorySpending).toEqual([{ categoryId: categories[1].id, name: 'Food', amount: 1500, percentage: 100 }]);
  });

  it('links budgets to the same categories so budget spending is correct', () => {
    const summary = calculateBudgetSummary(data.budgets, data.transactions, data.categories, 2026, 12);
    expect(summary.items[0]).toMatchObject({ categoryName: 'Food', budgeted: 1200, spent: 1500, remaining: -300, isOverBudget: true });
  });
});
