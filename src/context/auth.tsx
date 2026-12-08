import type { Session, User } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';

import { saveProfileName } from '@/features/profile/profileService';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/models/Profile';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  isLoading: boolean;
  error: string | null;
  profile: Profile | null;
  isProfileLoading: boolean;
  profileError: string | null;
  retryProfile: () => void;
  updateProfile: (fullName: string) => Promise<Profile>;
  signUp: (name: string, email: string, password: string) => Promise<Session | null>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
let refreshOperation: Promise<void> = Promise.resolve();

export function AuthProvider({ children }: PropsWithChildren) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profileState, setProfileState] = useState<{
    userId: string | null;
    profile: Profile | null;
    isLoading: boolean;
    error: string | null;
  }>({ userId: null, profile: null, isLoading: false, error: null });
  const [profileAttempt, setProfileAttempt] = useState(0);
  const userId = session?.user.id ?? null;
  const latestUserId = useRef(userId);
  latestUserId.current = userId;
  const profileRevision = useRef(0);
  const profileSavePending = useRef(false);
  const profileSaveOwner = useRef<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    let authEventReceived = false;
    let sessionChanged = false;
    let authRevision = 0;

    const { data: listener } = supabase.auth.onAuthStateChange((event, currentSession) => {
      if (!isMounted) return;
      authEventReceived = true;
      authRevision += 1;
      if (event !== 'INITIAL_SESSION' || currentSession) sessionChanged = true;
      setSession(currentSession);
      if (currentSession || event === 'SIGNED_OUT') setError(null);
    });

    async function restoreSession() {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        if (isMounted && !authEventReceived) setSession(data.session);
      } catch (sessionError) {
        if (isMounted && !sessionChanged) {
          setError(sessionError instanceof Error ? sessionError.message : 'Unable to restore your session.');
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    void restoreSession();

    function updateAutoRefresh(state: typeof AppState.currentState) {
      const revision = authRevision;
      refreshOperation = refreshOperation.then(async () => {
        if (isMounted && state === 'active') await supabase.auth.startAutoRefresh();
        else await supabase.auth.stopAutoRefresh();
      }).catch((refreshError) => {
        if (isMounted && revision === authRevision) {
          setError(refreshError instanceof Error ? refreshError.message : 'Unable to manage session refresh.');
        }
      });
    }

    const isNative = Platform.OS === 'ios' || Platform.OS === 'android';
    const appStateListener = isNative
      ? AppState.addEventListener('change', updateAutoRefresh)
      : null;
    if (isNative) updateAutoRefresh(AppState.currentState);

    return () => {
      isMounted = false;
      listener.subscription.unsubscribe();
      appStateListener?.remove();
      if (isNative) updateAutoRefresh(null);
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    if (profileSavePending.current && profileSaveOwner.current === userId) return;
    profileSavePending.current = false;
    const revision = ++profileRevision.current;
    const isCurrent = () => isMounted && latestUserId.current === userId && profileRevision.current === revision;
    const user = session?.user;

    if (!userId || !user) {
      setProfileState({ userId: null, profile: null, isLoading: false, error: null });
      return;
    }

    setProfileState({ userId, profile: null, isLoading: true, error: null });

    async function initializeProfile() {
      try {
        const existing = await supabase
          .from('profiles')
          .select('id, full_name, created_at')
          .eq('id', userId)
          .maybeSingle();
        if (existing.error) throw existing.error;
        if (!isCurrent()) return;
        let record = existing.data;

        if (!record) {
          const metadataName = user?.user_metadata?.full_name;
          const fullName = typeof metadataName === 'string' && metadataName.trim() ? metadataName.trim() : 'User';
          const inserted = await supabase
            .from('profiles')
            .insert({ id: userId, full_name: fullName })
            .select('id, full_name, created_at')
            .single();
          if (!isCurrent()) return;

          if (inserted.error?.code === '23505') {
            const existingAfterConflict = await supabase
              .from('profiles')
              .select('id, full_name, created_at')
              .eq('id', userId)
              .maybeSingle();
            if (existingAfterConflict.error) throw existingAfterConflict.error;
            record = existingAfterConflict.data;
          } else {
            if (inserted.error) throw inserted.error;
            record = inserted.data;
          }
        }

        if (!record || record.id !== userId) throw new Error('Profile unavailable.');
        const profile: Profile = {
          id: record.id,
          fullName: record.full_name,
          createdAt: record.created_at,
        };
        if (isCurrent()) setProfileState((current) => isCurrent() ? { userId, profile, isLoading: false, error: null } : current);
      } catch {
        if (isCurrent()) {
          setProfileState((current) => isCurrent() ? { userId, profile: null, isLoading: false, error: 'Unable to load your profile. Please try again.' } : current);
        }
      } finally {
        if (isCurrent()) setProfileState((current) => isCurrent() ? { ...current, isLoading: false } : current);
      }
    }

    void initializeProfile();

    return () => {
      isMounted = false;
    };
  }, [userId, profileAttempt]);

  function retryProfile() {
    if (userId && !profileSavePending.current) setProfileAttempt((current) => current + 1);
  }

  async function updateProfile(fullName: string): Promise<Profile> {
    if (!userId || latestUserId.current !== userId || profileSavePending.current
      || profileState.userId !== userId || profileState.isLoading || !profileState.profile) {
      throw new Error('Please wait or log in again before updating your profile.');
    }
    profileSavePending.current = true;
    profileSaveOwner.current = userId;
    const revision = ++profileRevision.current;
    try {
      const profile = await saveProfileName(supabase, userId, fullName);
      if (latestUserId.current !== userId || profileRevision.current !== revision) {
        throw new Error('Your session changed. Please reopen your profile.');
      }
      setProfileState((current) => latestUserId.current === userId && profileRevision.current === revision
        ? { userId, profile, isLoading: false, error: null } : current);
      return profile;
    } finally {
      if (profileRevision.current === revision) profileSavePending.current = false;
    }
  }

  async function signUp(name: string, email: string, password: string): Promise<Session | null> {
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    if (signUpError) throw signUpError;
    return data.session;
  }

  async function signIn(email: string, password: string): Promise<void> {
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });
    if (signInError) throw signInError;
  }

  async function signOut(): Promise<void> {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) throw signOutError;
  }

  return (
    <AuthContext.Provider value={{
      session, user: session?.user ?? null, isLoading, error, signUp, signIn, signOut,
      profile: userId && profileState.userId === userId ? profileState.profile : null,
      isProfileLoading: !!userId && (profileState.userId !== userId || profileState.isLoading),
      profileError: userId && profileState.userId === userId ? profileState.error : null,
      retryProfile,
      updateProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider.');
  return context;
}
