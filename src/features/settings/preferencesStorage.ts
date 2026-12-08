import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_PREFERENCES, type Preferences } from '@/models/Preferences';

const STORAGE_PREFIX = 'smartexpensetracker:preferences';

export function preferencesKey(userId: string | null) {
  return `${STORAGE_PREFIX}:${userId ?? 'guest'}`;
}

export function sanitizePreferences(value: unknown): Preferences {
  if (!value || typeof value !== 'object') return { ...DEFAULT_PREFERENCES };
  const raw = value as Record<string, unknown>;
  return {
    budgetAlerts: typeof raw.budgetAlerts === 'boolean' ? raw.budgetAlerts : DEFAULT_PREFERENCES.budgetAlerts,
    showDecimals: typeof raw.showDecimals === 'boolean' ? raw.showDecimals : DEFAULT_PREFERENCES.showDecimals,
    defaultReportPeriod: raw.defaultReportPeriod === 'month' || raw.defaultReportPeriod === 'all'
      ? raw.defaultReportPeriod
      : DEFAULT_PREFERENCES.defaultReportPeriod,
  };
}

export async function loadPreferences(userId: string | null): Promise<Preferences> {
  let stored: string | null;
  try {
    stored = await AsyncStorage.getItem(preferencesKey(userId));
  } catch {
    throw new Error('Unable to load your preferences.');
  }
  if (!stored) return { ...DEFAULT_PREFERENCES };
  try {
    return sanitizePreferences(JSON.parse(stored));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export async function savePreferences(userId: string | null, preferences: Preferences): Promise<void> {
  try {
    await AsyncStorage.setItem(preferencesKey(userId), JSON.stringify(sanitizePreferences(preferences)));
  } catch {
    throw new Error('Unable to save your preferences. Please try again.');
  }
}

export async function clearPreferences(userId: string | null): Promise<void> {
  try {
    await AsyncStorage.removeItem(preferencesKey(userId));
  } catch {
    throw new Error('Unable to reset your preferences. Please try again.');
  }
}
