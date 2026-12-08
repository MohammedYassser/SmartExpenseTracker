import { useMemo } from 'react';

import { useBudgets } from '@/context/budgets';
import { useTransactions } from '@/context/transactions';
import { toReportData, type ReportData } from '@/features/reports/reportData';

export interface ReportDataState extends ReportData {
  isLoading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useReportData(): ReportDataState {
  const { transactions } = useTransactions();
  const { budgets } = useBudgets();
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth() + 1;

  const data = useMemo(() => toReportData(transactions, budgets, year, month), [transactions, budgets, year, month]);

  return { ...data, isLoading: false, error: null, refresh: async () => {} };
}
