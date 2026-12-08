import { validateTransaction } from '../src/features/transactions/utils/transactionValidation';

describe('validateTransaction', () => {
  test('rejects a negative transaction amount', () => {
    const result = validateTransaction({
      type: 'expense',
      amount: '-100',
      categoryId: 'a0000000-0000-4000-8000-000000000001',
      date: '2026-12-08',
      note: '',
    });

    expect(result).toEqual({
      success: false,
      errors: {
        amount: 'Please enter a valid amount.',
      },
    });
  });
});
