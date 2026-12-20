import { createContext, useContext } from 'react';
import type { PhoneOtpRequestResult, SignUpVerificationResult } from '../services';
import type {
  AuthSession,
  SignInCredentials,
  SignUpInput,
  UserProfile,
  UserRole,
} from '../types';

export interface AuthContextValue {
  session: AuthSession | null;
  profile: UserProfile | null;
  role: UserRole;
  isAuthenticated: boolean;
  isAdminStaff: boolean;
  isLoading: boolean;
  refreshSession: () => Promise<void>;
  signIn: (credentials: SignInCredentials) => Promise<AuthSession>;
  signInDemoRole: (role: UserRole) => Promise<AuthSession>;
  requestPhoneOtp: (phone: string) => Promise<PhoneOtpRequestResult>;
  verifyPhoneOtp: (phone: string, otp: string) => Promise<AuthSession>;
  signInWithGoogle: () => Promise<void>;
  signUp: (input: SignUpInput) => Promise<AuthSession>;
  signUpWithVerification: (
    input: SignUpInput
  ) => Promise<SignUpVerificationResult>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return ctx;
}
