import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import { clearPreferences, loadPreferences, savePreferences } from '@/features/settings/preferencesStorage';
import { DEFAULT_PREFERENCES, type Preferences } from '@/models/Preferences';

interface PreferencesContextValue {
  preferences: Preferences;
  isLoading: boolean;
  isSaving: boolean;
  error: string | null;
  updatePreference: <K extends keyof Preferences>(key: K, value: Preferences[K]) => Promise<void>;
  resetPreferences: () => Promise<void>;
  reloadPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | undefined>(undefined);

export function PreferencesProvider({ userId, children }: { userId: string | null; children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(preferences);
  const confirmed = useRef(preferences);
  const lifecycle = useRef(0);
  const latestUserId = useRef(userId);
  latestUserId.current = userId;
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const pending = useRef(0);

  useEffect(() => {
    let isCurrent = true;
    const revision = ++lifecycle.current;
    loadPreferences(userId)
      .then((loaded) => {
        if (!isCurrent || lifecycle.current !== revision || latestUserId.current !== userId) return;
        confirmed.current = loaded;
        latest.current = loaded;
        setPreferences(loaded);
      })
      .catch((loadError: unknown) => {
        if (!isCurrent || lifecycle.current !== revision || latestUserId.current !== userId) return;
        confirmed.current = { ...DEFAULT_PREFERENCES };
        latest.current = confirmed.current;
        setPreferences(latest.current);
        setError(loadError instanceof Error ? loadError.message : 'Unable to load your preferences.');
      })
      .finally(() => {
        if (isCurrent && lifecycle.current === revision && latestUserId.current === userId) setIsLoading(false);
      });
    return () => {
      isCurrent = false;
      lifecycle.current += 1;
    };
  }, [userId, attempt]);

  const persist = useCallback((next: Preferences, save: () => Promise<void>) => {
    const revision = lifecycle.current;
    const isCurrent = () => lifecycle.current === revision && latestUserId.current === userId;
    latest.current = next;
    setPreferences(next);
    pending.current += 1;
    setIsSaving(true);
    setError(null);
    const operation = saveQueue.current.then(async () => {
      if (!isCurrent()) return;
      await save();
      if (isCurrent()) {
        confirmed.current = next;
        setError(null);
      }
    }).catch((saveError: unknown) => {
      if (!isCurrent()) return;
      if (latest.current === next) {
        latest.current = confirmed.current;
        setPreferences(confirmed.current);
      }
      setError(saveError instanceof Error ? saveError.message : 'Unable to save your preferences. Please try again.');
    }).finally(() => {
      pending.current -= 1;
      if (isCurrent() && pending.current === 0) setIsSaving(false);
    });
    saveQueue.current = operation;
    return operation;
  }, [userId]);

  const updatePreference = useCallback(<K extends keyof Preferences>(key: K, value: Preferences[K]) => {
    const previous = latest.current;
    const next = { ...previous, [key]: value };
    return persist(next, () => savePreferences(userId, next));
  }, [persist, userId]);

  const resetPreferences = useCallback(() => {
    return persist({ ...DEFAULT_PREFERENCES }, () => clearPreferences(userId));
  }, [persist, userId]);

  const reloadPreferences = useCallback(() => {
    if (pending.current > 0) return;
    setIsLoading(true);
    setError(null);
    setAttempt((current) => current + 1);
  }, []);

  return (
    <PreferencesContext.Provider value={{ preferences, isLoading, isSaving, error, updatePreference, resetPreferences, reloadPreferences }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('usePreferences must be used within PreferencesProvider.');
  return context;
}
