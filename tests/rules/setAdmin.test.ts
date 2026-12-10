import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { beforeAll, describe, expect, it } from 'vitest';

const run = promisify(execFile);
const AUTH = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? '127.0.0.1:9099';
const PROJECT = 'demo-toy-universe';
const env = { ...process.env, FIREBASE_AUTH_EMULATOR_HOST: AUTH, GCLOUD_PROJECT: PROJECT, GOOGLE_APPLICATION_CREDENTIALS: '' };

async function script(args: string[], extraEnv: Record<string, string | undefined> = {}) {
  try {
    const r = await run('npx', ['tsx', 'scripts/set-admin.ts', ...args], { env: { ...env, ...extraEnv } });
    return { code: 0, out: r.stdout + r.stderr };
  } catch (e) {
    const x = e as { code: number; stdout: string; stderr: string };
    return { code: x.code, out: x.stdout + x.stderr };
  }
}

async function claimsFor(email: string): Promise<Record<string, unknown>> {
  const r = await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:lookup`, {
    method: 'POST',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: [email] }),
  });
  const json = (await r.json()) as { users?: { customAttributes?: string }[] };
  return JSON.parse(json.users?.[0]?.customAttributes ?? '{}');
}

beforeAll(async () => {
  await fetch(`http://${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
  await fetch(`http://${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'organiser@example.com', password: 'secret-pass-123', returnSecureToken: true }),
  });
});

describe('scripts/set-admin.ts', () => {
  it('sets the admin claim for an existing user', async () => {
    const r = await script(['organiser@example.com']);
    expect(r.code).toBe(0);
    expect(r.out).toMatch(/admin claim set/i);
    expect(await claimsFor('organiser@example.com')).toMatchObject({ admin: true });
  }, 60_000);

  it('revokes the claim with --revoke', async () => {
    const r = await script(['organiser@example.com', '--revoke']);
    expect(r.code).toBe(0);
    expect(await claimsFor('organiser@example.com')).not.toHaveProperty('admin');
  }, 60_000);

  it('fails clearly for an unknown email', async () => {
    const r = await script(['ghost@example.com']);
    expect(r.code).toBe(2);
    expect(r.out).toMatch(/no user/i);
  }, 60_000);

  it('rejects a malformed email', async () => {
    const r = await script(['not-an-email']);
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/usage/i);
  }, 60_000);

  it('requires GOOGLE_APPLICATION_CREDENTIALS outside the emulator', async () => {
    const r = await script(['organiser@example.com'], { FIREBASE_AUTH_EMULATOR_HOST: '' });
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/GOOGLE_APPLICATION_CREDENTIALS/);
  }, 60_000);
});
