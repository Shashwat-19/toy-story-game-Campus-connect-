import { createUser, resetAuth, resetFirestore, setEventConfig } from './emulator';

export default async function globalSetup() {
  await resetFirestore();
  await resetAuth();
  await setEventConfig(true);
  await createUser('student@example.com', 'secret-pass-123');
}
