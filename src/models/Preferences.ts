export type ReportPeriod = 'month' | 'all';

export interface Preferences {
  budgetAlerts: boolean;
  showDecimals: boolean;
  defaultReportPeriod: ReportPeriod;
}

export const DEFAULT_PREFERENCES: Preferences = {
  budgetAlerts: true,
  showDecimals: true,
  defaultReportPeriod: 'month',
};
