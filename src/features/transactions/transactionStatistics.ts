/** The fields statistics need. Works with both the in-memory Transaction and PersistentTransaction. */
export interface StatsTransaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  date: string;
  note?: string | null;
  categoryId?: string | null;
  category?: string;
}

/** Which category a transaction belongs to: `key` groups rows, `name` is shown to the user. */
export interface ResolvedCategory {
  key: string;
  name: string;
}

export interface CategoryStat extends ResolvedCategory {
  amount: number;
  count: number;
  percentage: number; // share of total expenses, 0-100
}

export interface HighlightTransaction<T extends StatsTransaction> {
  transaction: T;
  categoryName: string;
}

export interface TransactionStatistics<T extends StatsTransaction> {
  totalCount: number;
  incomeCount: number;
  expenseCount: number;
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  averageIncome: number;
  averageExpense: number;
  incomePercentage: number;
  expensePercentage: number;
  categoryBreakdown: CategoryStat[]; // expenses only, largest first
  topCategory: CategoryStat | undefined;
  highestIncome: HighlightTransaction<T> | undefined;
  highestExpense: HighlightTransaction<T> | undefined;
}

const toCents = (amount: number) => Math.round(amount * 100);
const fromCents = (cents: number) => cents / 100;

/** Calculates overall statistics. Money is added in whole cents/piastres to avoid rounding drift. */
export function calculateTransactionStatistics<T extends StatsTransaction>(
  transactions: T[],
  resolveCategory: (transaction: T) => ResolvedCategory,
): TransactionStatistics<T> {
  let incomeCents = 0;
  let expenseCents = 0;
  let incomeCount = 0;
  let expenseCount = 0;
  let highestIncome: T | undefined;
  let highestExpense: T | undefined;
  const byCategory = new Map<string, { name: string; cents: number; count: number }>();

  for (const transaction of transactions) {
    const cents = toCents(transaction.amount);
    if (transaction.type === 'income') {
      incomeCents += cents;
      incomeCount += 1;
      if (!highestIncome || transaction.amount > highestIncome.amount) highestIncome = transaction;
      continue;
    }
    expenseCents += cents;
    expenseCount += 1;
    if (!highestExpense || transaction.amount > highestExpense.amount) highestExpense = transaction;
    const { key, name } = resolveCategory(transaction);
    const group = byCategory.get(key) ?? { name, cents: 0, count: 0 };
    group.cents += cents;
    group.count += 1;
    byCategory.set(key, group);
  }

  const categoryBreakdown: CategoryStat[] = [...byCategory.entries()]
    .map(([key, group]) => ({
      key,
      name: group.name,
      amount: fromCents(group.cents),
      count: group.count,
      percentage: expenseCents > 0 ? (group.cents / expenseCents) * 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name));

  const totalCents = incomeCents + expenseCents;
  const highlight = (transaction: T | undefined) =>
    transaction ? { transaction, categoryName: resolveCategory(transaction).name } : undefined;

  return {
    totalCount: transactions.length,
    incomeCount,
    expenseCount,
    totalIncome: fromCents(incomeCents),
    totalExpenses: fromCents(expenseCents),
    netBalance: fromCents(incomeCents - expenseCents),
    averageIncome: incomeCount > 0 ? fromCents(Math.round(incomeCents / incomeCount)) : 0,
    averageExpense: expenseCount > 0 ? fromCents(Math.round(expenseCents / expenseCount)) : 0,
    incomePercentage: totalCents > 0 ? (incomeCents / totalCents) * 100 : 0,
    expensePercentage: totalCents > 0 ? (expenseCents / totalCents) * 100 : 0,
    categoryBreakdown,
    topCategory: categoryBreakdown[0],
    highestIncome: highlight(highestIncome),
    highestExpense: highlight(highestExpense),
  };
}
