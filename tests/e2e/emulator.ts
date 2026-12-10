export const PROJECT = 'demo-toy-universe';
const FS = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const AUTH = 'http://127.0.0.1:9099';
const owner = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };

export async function resetFirestore() {
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
}

export async function setEventConfig(galleryEnabled = true) {
  const r = await fetch(`${FS}/config/event`, {
    method: 'PATCH',
    headers: owner,
    body: JSON.stringify({
      fields: { eventName: { stringValue: 'E2E Fest' }, eventYear: { integerValue: '2027' }, galleryEnabled: { booleanValue: galleryEnabled } },
    }),
  });
  if (!r.ok) throw new Error(`seed config failed: ${r.status}`);
}

export async function resetAuth() {
  await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
}

export async function createUser(email: string, password: string) {
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  if (!r.ok) throw new Error(`create user failed: ${r.status}`);
}

/** Cards whose displayName equals `name` (admin view of the emulator). */
export async function cardsNamed(name: string): Promise<number> {
  const r = await fetch(`${FS}:runQuery`, {
    method: 'POST',
    headers: owner,
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'cards' }],
        where: { fieldFilter: { field: { fieldPath: 'displayName' }, op: 'EQUAL', value: { stringValue: name } } },
      },
    }),
  });
  const rows = (await r.json()) as { document?: unknown }[];
  return rows.filter((x) => x.document).length;
}
