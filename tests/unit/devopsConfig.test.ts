import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

function readRepoFile(...segments: string[]): string {
  return fs.readFileSync(path.join(ROOT, ...segments), 'utf8');
}

describe('DevOps, Cloudflare Pages & Documentation Hygiene (Unit)', () => {
  it('configures Cloudflare Pages SPA fallback routing in public/_redirects', () => {
    const redirects = readRepoFile('public', '_redirects').trim();
    expect(redirects).toBe('/* /index.html 200');
  });

  it('configures strict security headers & Vite/Google-Fonts/Supabase CSP in public/_headers', () => {
    const headers = readRepoFile('public', '_headers');
    expect(headers).toContain('X-Content-Type-Options: nosniff');
    expect(headers).toContain('X-Frame-Options: DENY');
    expect(headers).toContain('Referrer-Policy: strict-origin-when-cross-origin');
    expect(headers).toContain('Permissions-Policy:');
    expect(headers).toContain('Content-Security-Policy:');
    expect(headers).toContain('https://fonts.googleapis.com');
    expect(headers).toContain('https://fonts.gstatic.com');
    expect(headers).toContain('https://*.supabase.co');
    expect(headers).toContain('wss://*.supabase.co');
    expect(headers).toContain("frame-ancestors 'none'");
  });

  it('includes all four GitHub Actions workflows with zero secret echoes', () => {
    const workflowFiles = [
      'ci-quality.yml',
      'deploy-cloudflare.yml',
      'gov-sync-daily.yml',
      'health-check.yml',
    ];

    for (const file of workflowFiles) {
      const yamlContent = readRepoFile('.github', 'workflows', file);
      expect(yamlContent.length).toBeGreaterThan(100);
      expect(yamlContent).not.toMatch(/echo\s+["']?\$\{\{\s*secrets\./i);
      expect(yamlContent).not.toMatch(/sb_secret_[A-Za-z0-9_-]{8,}/);
      expect(yamlContent).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/);
    }

    const ci = readRepoFile('.github', 'workflows', 'ci-quality.yml');
    expect(ci).toContain('npm run lint');
    expect(ci).toContain('npm run typecheck');
    expect(ci).toContain('npm run build');
    expect(ci).toContain('npm test');
    expect(ci).toContain('python -m pytest automation/tests -v');

    const deploy = readRepoFile('.github', 'workflows', 'deploy-cloudflare.yml');
    expect(deploy).toContain('cloudflare/wrangler-action');
    expect(deploy).toContain('CLOUDFLARE_API_TOKEN');
    expect(deploy).toContain('CLOUDFLARE_ACCOUNT_ID');

    const sync = readRepoFile('.github', 'workflows', 'gov-sync-daily.yml');
    expect(sync).toContain('0 2 * * *');
    expect(sync).toContain('--live-sync');
    expect(sync).toContain('--dry-run');
    expect(sync).toContain('upload-artifact');

    const health = readRepoFile('.github', 'workflows', 'health-check.yml');
    expect(health).toContain('0 */12 * * *');
    expect(health).toContain('/functions/v1/health');
  });

  it('provides all required documentation guides without leaked credentials', () => {
    const docs = [
      ['README.md'],
      ['docs', 'architecture.md'],
      ['docs', 'database.md'],
      ['docs', 'security.md'],
      ['docs', 'data-sources.md'],
      ['docs', 'localization.md'],
      ['docs', 'deployment.md'],
      ['docs', 'credentials-setup.md'],
    ];

    for (const segs of docs) {
      const text = readRepoFile(...segs);
      expect(text.length).toBeGreaterThan(500);
      expect(text).not.toMatch(/sb_secret_[A-Za-z0-9_-]{12,}/);
      expect(text).not.toMatch(/sb_publishable_[A-Za-z0-9_-]{12,}/);
      expect(text).not.toMatch(/eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/);
    }

    const credsDoc = readRepoFile('docs', 'credentials-setup.md');
    expect(credsDoc).toContain('Section A:');
    expect(credsDoc).toContain('Section B:');
    expect(credsDoc).toContain('Section C:');
    expect(credsDoc).toContain('Section D:');
    expect(credsDoc).toContain('Section E:');
    expect(credsDoc).toContain('Section F:');
  });
});
