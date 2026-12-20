import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { dataProvider } from '../services';
import type {
  AuthSession,
  SignInCredentials,
  SignUpInput,
  UserRole,
} from '../types';
import { AuthContext, type AuthContextValue } from './useAuth';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const next = await dataProvider.getSession();
      setSession(next);
    } catch {
      setSession(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    dataProvider
      .getSession()
      .then((next) => {
        if (active) setSession(next);
      })
      .catch(() => {
        if (active) setSession(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (credentials: SignInCredentials) => {
    const next = await dataProvider.signIn(credentials);
    setSession(next);
    return next;
  }, []);

  const signInDemoRole = useCallback(async (role: UserRole) => {
    if (!dataProvider.signInDemoRole) {
      throw new Error(
        'Demo role switching is only available in Demonstration Mode.'
      );
    }
    const next = await dataProvider.signInDemoRole(role);
    setSession(next);
    return next;
  }, []);

  const requestPhoneOtp = useCallback(async (phone: string) => {
    return dataProvider.requestPhoneOtp(phone);
  }, []);

  const verifyPhoneOtp = useCallback(async (phone: string, otp: string) => {
    const next = await dataProvider.verifyPhoneOtp(phone, otp);
    setSession(next);
    return next;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    await dataProvider.signInWithGoogle();
    const next = await dataProvider.getSession();
    setSession(next);
  }, []);

  const signUp = useCallback(async (input: SignUpInput) => {
    const next = await dataProvider.signUp(input);
    setSession(next);
    return next;
  }, []);

  const signUpWithVerification = useCallback(async (input: SignUpInput) => {
    if (dataProvider.signUpWithVerification) {
      const res = await dataProvider.signUpWithVerification(input);
      if (res.session) {
        setSession(res.session);
      }
      return res;
    }
    const next = await dataProvider.signUp(input);
    setSession(next);
    return {
      status: 'authenticated' as const,
      session: next,
    };
  }, []);

  const signOut = useCallback(async () => {
    await dataProvider.signOut();
    setSession(null);
  }, []);

  const role: UserRole = session?.role ?? 'guest';
  const isAuthenticated = session !== null;
  const isAdminStaff =
    role === 'scheme_editor' || role === 'admin' || role === 'super_admin';

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile: session?.profile ?? null,
      role,
      isAuthenticated,
      isAdminStaff,
      isLoading,
      refreshSession,
      signIn,
      signInDemoRole,
      requestPhoneOtp,
      verifyPhoneOtp,
      signInWithGoogle,
      signUp,
      signUpWithVerification,
      signOut,
    }),
    [
      session,
      role,
      isAuthenticated,
      isAdminStaff,
      isLoading,
      refreshSession,
      signIn,
      signInDemoRole,
      requestPhoneOtp,
      verifyPhoneOtp,
      signInWithGoogle,
      signUp,
      signUpWithVerification,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
