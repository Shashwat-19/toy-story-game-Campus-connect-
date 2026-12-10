/**
 * Grant or revoke the admin custom claim.
 *
 *   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json npx tsx scripts/set-admin.ts organiser@college.edu
 *   GOOGLE_APPLICATION_CREDENTIALS=./service-account.json npx tsx scripts/set-admin.ts organiser@college.edu --revoke
 *
 * The user must already exist (create them under Authentication → Users with
 * email/password). The key file is gitignored; never commit it.
 * Against the Auth emulator: FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 GCLOUD_PROJECT=demo-toy-universe
 */
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fail(code: number, message: string): never {
  console.error(message);
  process.exit(code);
}

async function main() {
  const args = process.argv.slice(2);
  const revoke = args.includes('--revoke');
  const email = args.find((a) => !a.startsWith('--'))?.trim().toLowerCase();
  if (!email || !EMAIL_RE.test(email)) fail(1, 'Usage: npx tsx scripts/set-admin.ts <email> [--revoke]');

  const emulator = Boolean(process.env.FIREBASE_AUTH_EMULATOR_HOST);
  if (!emulator && !process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    fail(1, 'Set GOOGLE_APPLICATION_CREDENTIALS to the path of your service-account key file (kept out of git).');
  }

  initializeApp(emulator ? { projectId: process.env.GCLOUD_PROJECT ?? 'demo-toy-universe' } : { credential: applicationDefault() });
  const auth = getAuth();

  let user;
  try {
    user = await auth.getUserByEmail(email);
  } catch (e) {
    if ((e as { code?: string }).code === 'auth/user-not-found') {
      fail(2, `No user with email ${email}. Create them in Firebase Console → Authentication → Users first.`);
    }
    throw e;
  }

  const claims: Record<string, unknown> = { ...(user.customClaims ?? {}) };
  if (revoke) delete claims.admin;
  else claims.admin = true;
  await auth.setCustomUserClaims(user.uid, claims);

  console.log(
    revoke
      ? `Admin claim removed for ${email} (${user.uid}).`
      : `Admin claim set for ${email} (${user.uid}). They need to sign out and back in on /admin for it to take effect.`,
  );
}

main().catch((e: unknown) => fail(3, `Failed: ${e instanceof Error ? e.message : String(e)}`));
