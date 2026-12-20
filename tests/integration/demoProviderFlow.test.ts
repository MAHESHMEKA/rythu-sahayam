import { beforeEach, describe, expect, it } from 'vitest';
import { demoDataProvider } from '../../src/services/demoProvider';

describe('DemoDataProvider Integration Flows', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('supports farmer phone OTP login, saving schemes, preferences, and clean sign-out', async () => {
    const otpReq = await demoDataProvider.requestPhoneOtp('9000000001');
    expect(otpReq.devOtpPreview).toBe('123456');

    const session = await demoDataProvider.verifyPhoneOtp(
      '+91 90000 00001',
      '123456'
    );
    expect(session.role).toBe('farmer');
    expect(session.isDemoSession).toBe(true);

    const schemes = await demoDataProvider.listSchemes({
      stateCode: 'AP',
      pageSize: 5,
    });
    expect(schemes.items.length).toBeGreaterThan(0);

    const targetScheme = schemes.items[0];
    const saved = await demoDataProvider.saveScheme(
      targetScheme.id,
      'Check at RBK'
    );
    expect(saved.scheme_id).toBe(targetScheme.id);

    const savedWithDetails = await demoDataProvider.getSavedSchemesWithDetails();
    expect(savedWithDetails).toHaveLength(1);
    expect(savedWithDetails[0].record.notes).toBe('Check at RBK');

    await demoDataProvider.recordRecentlyViewed(targetScheme.id);
    const prefs = await demoDataProvider.updateUserPreferences({
      default_district_code: 'KKD',
    });
    expect(prefs.default_district_code).toBe('KKD');
    expect(prefs.recently_viewed_scheme_ids[0]).toBe(targetScheme.id);

    await demoDataProvider.unsaveScheme(targetScheme.id);
    expect(await demoDataProvider.getSavedSchemes()).toHaveLength(0);

    await demoDataProvider.signOut();
    expect(await demoDataProvider.getSession()).toBeNull();
  });

  it('enforces role hierarchy across farmer, scheme_editor, admin, and super_admin', async () => {
    await demoDataProvider.signInDemoRole('farmer');
    await expect(demoDataProvider.getAdminDashboardStats()).rejects.toThrow(
      /Permission denied/
    );
    await expect(demoDataProvider.listPendingUpdates()).rejects.toThrow(
      /Permission denied/
    );

    await demoDataProvider.signInDemoRole('admin');
    const pending = await demoDataProvider.listPendingUpdates('pending');
    expect(pending.length).toBeGreaterThan(0);

    const reviewed = await demoDataProvider.reviewPendingUpdate(
      pending[0].id,
      'needs_verification',
      'Flagged for QA test'
    );
    expect(reviewed.status).toBe('needs_verification');

    const logs = await demoDataProvider.listAdminActivityLogs(10);
    expect(
      logs.some((l) => l.action_type === 'pending_update_needs_verification')
    ).toBe(true);

    const users = await demoDataProvider.listUsers();
    const farmer = users.find((u) => u.role === 'farmer');
    expect(farmer).toBeDefined();
    await expect(
      demoDataProvider.assignUserRole(farmer!.profile.id, 'admin')
    ).rejects.toThrow(/Super Admins/);

    await expect(
      demoDataProvider.initiateUserDeletion(farmer!.profile.id)
    ).rejects.toThrow(/Permission denied/);

    await demoDataProvider.signInDemoRole('super_admin');
    await demoDataProvider.assignUserRole(farmer!.profile.id, 'scheme_editor');
    const updatedUsers = await demoDataProvider.listUsers();
    expect(
      updatedUsers.find((u) => u.profile.id === farmer!.profile.id)?.role
    ).toBe('scheme_editor');
  });

  it('allows editors/admins to trigger manual sync and records job + audit logs', async () => {
    await demoDataProvider.signInDemoRole('admin');
    const job = await demoDataProvider.triggerManualSync();
    expect(job.status).toBe('succeeded');
    expect(job.records_checked).toBeGreaterThan(0);

    const jobLogs = await demoDataProvider.listSystemJobLogs(5);
    expect(jobLogs[0].id).toBe(job.id);
  });
});
