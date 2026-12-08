import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  clearPreferences,
  loadPreferences,
  preferencesKey,
  sanitizePreferences,
  savePreferences,
} from '../preferencesStorage';
import { DEFAULT_PREFERENCES } from '@/models/Preferences';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

describe('preferences storage', () => {
  it('returns the defaults when nothing has been saved', async () => {
    await expect(loadPreferences('user-1')).resolves.toEqual(DEFAULT_PREFERENCES);
  });

  it('saves preferences and loads them back after a restart', async () => {
    const changed = { budgetAlerts: false, showDecimals: false, defaultReportPeriod: 'all' as const };
    await savePreferences('user-1', changed);

    expect(await AsyncStorage.getItem(preferencesKey('user-1'))).toBe(JSON.stringify(changed));
    await expect(loadPreferences('user-1')).resolves.toEqual(changed);
  });

  it('keeps each user preferences separate', async () => {
    await savePreferences('user-1', { ...DEFAULT_PREFERENCES, showDecimals: false });
    await expect(loadPreferences('user-2')).resolves.toEqual(DEFAULT_PREFERENCES);
  });

  it('falls back to the defaults when the stored data is corrupted', async () => {
    await AsyncStorage.setItem(preferencesKey('user-1'), '{not valid json');
    await expect(loadPreferences('user-1')).resolves.toEqual(DEFAULT_PREFERENCES);
  });

  it('replaces invalid stored values with defaults and keeps the valid ones', () => {
    expect(sanitizePreferences({ budgetAlerts: 'yes', showDecimals: false, defaultReportPeriod: 'week' })).toEqual({
      budgetAlerts: true, showDecimals: false, defaultReportPeriod: 'month',
    });
    expect(sanitizePreferences(null)).toEqual(DEFAULT_PREFERENCES);
  });

  it('removes saved preferences on reset', async () => {
    await savePreferences('user-1', { ...DEFAULT_PREFERENCES, budgetAlerts: false });
    await clearPreferences('user-1');
    expect(await AsyncStorage.getItem(preferencesKey('user-1'))).toBeNull();
  });

  it('shows a clear error message when saving fails', async () => {
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValueOnce(new Error('disk full'));
    await expect(savePreferences('user-1', DEFAULT_PREFERENCES)).rejects.toThrow('Unable to save your preferences. Please try again.');
  });

  it('shows a clear error message when loading fails', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValueOnce(new Error('storage unavailable'));
    await expect(loadPreferences('user-1')).rejects.toThrow('Unable to load your preferences.');
  });
});
