import type { TransactionInput } from '@/models/Transaction';

export interface TransactionFormInput {
  type: 'income' | 'expense';
  amount: string;
  categoryId: string | null;
  date: string;
  note: string;
}

export interface TransactionValidationErrors {
  type?: string;
  amount?: string;
  categoryId?: string;
  date?: string;
}

export type TransactionValidationResult =
  | { success: true; data: TransactionInput }
  | { success: false; errors: TransactionValidationErrors };

export function validateTransaction(input: TransactionFormInput): TransactionValidationResult {
  const errors: TransactionValidationErrors = {};
  const amountText = input.amount.trim();
  const amount = Number(amountText);
  const categoryId = input.categoryId?.trim() || null;
  const date = input.date.trim();
  const note = input.note.trim() || null;

  if (input.type !== 'income' && input.type !== 'expense') {
    errors.type = 'Please select Expense or Income.';
  }

  if (!amountText) {
    errors.amount = 'Amount is required.';
  } else if (!/^\d*\.?\d+$/.test(amountText) || !Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Please enter a valid amount.';
  } else if ((amountText.split('.')[1]?.length ?? 0) > 2) {
    errors.amount = 'Amount must have at most two decimal places.';
  } else if (amount > 9999999999.99) {
    errors.amount = 'Amount must not exceed 9999999999.99.';
  }

  if (input.type === 'expense' && !categoryId) errors.categoryId = 'Category is required.';

  if (!date) {
    errors.date = 'Date is required.';
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    errors.date = 'Use YYYY-MM-DD for the date.';
  } else {
    const year = Number(date.slice(0, 4));
    const month = Number(date.slice(5, 7));
    const day = Number(date.slice(8, 10));
    const isLeapYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
    const daysInMonth = [31, isLeapYear ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    if (year < 1 || year > 9999 || month < 1 || month > 12 || day < 1 || day > daysInMonth[month - 1]) {
      errors.date = 'Please enter a valid date.';
    }
  }

  if (Object.keys(errors).length > 0) return { success: false, errors };

  return {
    success: true,
    data: { type: input.type, amount, categoryId, date, note },
  };
}
