import { envConfig } from '../config/env';
import { getDataProviderOverride, type DataProvider } from './dataProvider';
import { demoDataProvider } from './demoProvider';
import { supabaseDataProvider } from './supabaseProvider';

export * from './dataProvider';
export { demoDataProvider, DemoDataProvider } from './demoProvider';
export { supabaseDataProvider, SupabaseDataProvider } from './supabaseProvider';
export {
  evaluateSchemeEligibility,
  evaluateAllSchemes,
} from './eligibilityEngine';

export function getDataProvider(): DataProvider {
  const override = getDataProviderOverride();
  if (override) return override;
  return envConfig.isDemoMode ? demoDataProvider : supabaseDataProvider;
}

export const dataProvider: DataProvider = {
  get mode() {
    return getDataProvider().mode;
  },
  getHealthSummary: () => getDataProvider().getHealthSummary(),
  getGlossaryTerms: () => getDataProvider().getGlossaryTerms(),
  getGovernmentSources: () => getDataProvider().getGovernmentSources(),
  listSchemes: (params) => getDataProvider().listSchemes(params),
  getFeaturedSchemes: (limit) => getDataProvider().getFeaturedSchemes(limit),
  getRecentlyUpdatedSchemes: (limit) =>
    getDataProvider().getRecentlyUpdatedSchemes(limit),
  getDisasterSchemes: (stateCode, districtCode) =>
    getDataProvider().getDisasterSchemes(stateCode, districtCode),
  getSchemeBySlug: (slug, includeDrafts) =>
    getDataProvider().getSchemeBySlug(slug, includeDrafts),
  getSchemeById: (id) => getDataProvider().getSchemeById(id),
  evaluateEligibility: (input) => getDataProvider().evaluateEligibility(input),
  getSession: () => getDataProvider().getSession(),
  signIn: (credentials) => getDataProvider().signIn(credentials),
  signInDemoRole: (role) => {
    const provider = getDataProvider();
    if (!provider.signInDemoRole) {
      return Promise.reject(
        new Error('Demo role sign-in is only supported in Demonstration Mode.')
      );
    }
    return provider.signInDemoRole(role);
  },
  requestPhoneOtp: (phone) => getDataProvider().requestPhoneOtp(phone),
  verifyPhoneOtp: (phone, otp) => getDataProvider().verifyPhoneOtp(phone, otp),
  signInWithGoogle: () => getDataProvider().signInWithGoogle(),
  signUp: (input) => getDataProvider().signUp(input),
  signUpWithVerification: (input) => {
    const provider = getDataProvider();
    if (provider.signUpWithVerification) {
      return provider.signUpWithVerification(input);
    }
    return provider.signUp(input).then((session) => ({
      status: 'authenticated' as const,
      session,
    }));
  },
  signOut: () => getDataProvider().signOut(),
  requestPasswordReset: (email) =>
    getDataProvider().requestPasswordReset(email),
  updateProfile: (patch) => getDataProvider().updateProfile(patch),
  getUserPreferences: () => getDataProvider().getUserPreferences(),
  updateUserPreferences: (patch) =>
    getDataProvider().updateUserPreferences(patch),
  recordRecentlyViewed: (schemeId) =>
    getDataProvider().recordRecentlyViewed(schemeId),
  getSavedSchemes: () => getDataProvider().getSavedSchemes(),
  getSavedSchemesWithDetails: () =>
    getDataProvider().getSavedSchemesWithDetails(),
  saveScheme: (schemeId, notes) =>
    getDataProvider().saveScheme(schemeId, notes),
  unsaveScheme: (schemeId) => getDataProvider().unsaveScheme(schemeId),
  requestAccountDeletion: () => getDataProvider().requestAccountDeletion(),
  getAdminDashboardStats: () => getDataProvider().getAdminDashboardStats(),
  upsertScheme: (payload) => getDataProvider().upsertScheme(payload),
  publishSchemeWithValidation: (schemeId) =>
    getDataProvider().publishSchemeWithValidation(schemeId),
  archiveScheme: (schemeId) => getDataProvider().archiveScheme(schemeId),
  listSchemeVersions: (schemeId) =>
    getDataProvider().listSchemeVersions(schemeId),
  updateSchemeTranslation: (schemeId, translation) =>
    getDataProvider().updateSchemeTranslation(schemeId, translation),
  listPendingUpdates: (statusFilter) =>
    getDataProvider().listPendingUpdates(statusFilter),
  reviewPendingUpdate: (pendingUpdateId, decision, notes) =>
    getDataProvider().reviewPendingUpdate(pendingUpdateId, decision, notes),
  listPendingTranslations: () => getDataProvider().listPendingTranslations(),
  verifyTranslation: (schemeId, language, status) =>
    getDataProvider().verifyTranslation(schemeId, language, status),
  listAdminActivityLogs: (limit) =>
    getDataProvider().listAdminActivityLogs(limit),
  listSystemJobLogs: (limit) => getDataProvider().listSystemJobLogs(limit),
  listUsers: () => getDataProvider().listUsers(),
  assignUserRole: (userId, role) =>
    getDataProvider().assignUserRole(userId, role),
  setUserAccountStatus: (userId, status) =>
    getDataProvider().setUserAccountStatus(userId, status),
  initiateUserDeletion: (userId) =>
    getDataProvider().initiateUserDeletion(userId),
  upsertGovernmentSource: (source) =>
    getDataProvider().upsertGovernmentSource(source),
  toggleSourceEnabled: (sourceId, isEnabled) =>
    getDataProvider().toggleSourceEnabled(sourceId, isEnabled),
  triggerManualSync: (sourceId) =>
    getDataProvider().triggerManualSync(sourceId),
  upsertGlossaryTerm: (entry) => getDataProvider().upsertGlossaryTerm(entry),
};
