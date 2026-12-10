# "Which Toy Are You?" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A one-day college-event web app: 3-question quiz → original toy character → personalised collectible card (PNG + QR) stored in Firestore, with a live gallery and an admin dashboard.

**Architecture:** Vite + React SPA. The participant flow (`/`) is one route with step state in a React context; `/card/:id`, `/gallery` and `/admin` are lazy routes. Firebase is imported dynamically, so it never blocks Home's first paint. All trust lives in `firestore.rules`. The client is untrusted, and admin rights come from a custom claim that a local Node script sets. Cards are re-rendered from Firestore metadata with a deterministic canvas renderer. No PNGs are stored.

**Tech Stack:** React 18, Vite, TypeScript strict, Tailwind, Framer Motion, react-router-dom 6, Firebase JS SDK (Anonymous + Email Auth, Firestore with `persistentLocalCache`), `qrcode`, Recharts (admin only), `nanoid`, `@fontsource/fredoka` + `@fontsource/nunito`, Vitest, `@firebase/rules-unit-testing`, `firebase-tools` (devDep, for emulators; Java 21 is installed), Playwright, ESLint (typescript-eslint flat config), `firebase-admin` + `tsx` (script only).

**Spec:** `task.md` (repo root). Read it alongside this plan. Every requirement there applies even if not repeated here.

## Global Constraints

- Original IP only: no Toy Story/Pixar/Disney names, art, places, fonts or likenesses in code, copy or metadata. Theme: "toys come alive in a toy universe".
- Tagline exactly: **Every toy has a story. What's yours?** Home heading exactly: **WHICH TOY ARE YOU?** Gallery title exactly: **THE TOY UNIVERSE**.
- Quiz wording verbatim from spec §3.
- Firebase config only from `VITE_FIREBASE_*`; `.env.example` committed with placeholders; `.env*` (except `.env.example`) and `*-service-account*.json` gitignored.
- Spark plan: no Cloud Functions. No analytics SDKs. Personal data = display name only (≤ 20 chars).
- No state library, no SSR, no component library, no Three.js.
- Participant bundle must not contain admin, gallery, Recharts or firebase-admin code.
- Non-interactive animation total ≤ 6000 ms; every auto-advance ≤ 400 ms; kiosk idle reset 45 s.
- Card canvas 1080×1350. Rarity: 70% common / 25% rare / 5% legendary, from a hash of `cardId`.
- Gate per phase: `npm run typecheck && npm run lint && npm test && npm run build`, then commit, then a 3–5 line report.
- British spelling in copy and docs (customise, colour, organise).

## Decisions that differ from or sharpen the brief (need approval)

1. **Kiosk vs `cardCount ≤ 5`**: one kiosk device would hit the per-user cap after 5 players. On "Next player"/idle reset, kiosk mode calls `signOut()` and then `signInAnonymously()`, so each player gets their own uid. This also makes "participants = count of `users`" correct.
2. **Name regex adds `\p{M}`**: `^[\p{L}\p{M}\p{N} ._-]{1,20}$`. Without combining marks, most Devanagari/Tamil names (e.g. "अनन्या") are rejected. The card renderer falls back to a self-hosted `@fontsource/noto-sans` subset, loaded only when the name has non-Latin characters.
3. **Gallery totals are counts of approved cards**: rules can't let the public count all cards without also letting them list private ones. Gallery "total cards" and the mini chart use `getCountFromServer` with `galleryStatus == 'approved'`. True totals are admin-only.
4. **Rate limit is per anonymous uid**: clearing site data yields a new uid. Rules can't prevent that without App Check. v1 accepts it, with admin moderation as the backstop; App Check (reCAPTCHA v3, free) is a documented optional add-on.
5. **Character honesty**: rules can't verify quiz answers. Rules do check that `characterName`, `personalityTitle` and `traits` exactly match `characterId` (a map in the rules; a unit test checks it against `characters.ts`). That stops arbitrary text appearing in the gallery.
6. **Rarity enforced in rules** via `hashing.crc32(cardId) % 100` (<70 common, <95 rare, else legendary), with the same CRC32 in `utils/hash.ts`. If the emulator shows `hashing.crc32` doesn't behave as expected, fall back to enum-only validation and tell you.
7. **Admin moderation only on opted-in cards**: admin may toggle `approved ↔ hidden` only when `galleryOptIn == true`, so an admin can't publish a private card. A hidden card's own `/card/:id` link keeps working; hiding removes it from the gallery and projector.
8. **Gallery list also requires `config/event.galleryEnabled == true` in rules**, not just in the UI. A screen open when it's switched off shows "The gallery is taking a nap" instead of crashing.
9. **`config/event` must exist before cards can be made** (card `eventName/eventYear` must equal it). Admin dashboard has an event settings form; the README checklist covers it.
10. **Git**: `git init`, initial commit on `main` (gitignore + `task.md` + this plan), phases on branch `feat/v1`; merge when you say.
11. **Deploys are yours**: I build and test everything against emulators. I can't create your Firebase project or log in to Firebase/Vercel. The README gives the exact commands.
12. **Added deps beyond the brief**: `react-router-dom`, `firebase-tools`, `tsx`, `@fontsource/*`, `eslint`/`typescript-eslint`, `@vitejs/plugin-react`. Nothing else.

## Review Focus

1. **Indian-script names** ("अनन्या", "தமிழ்") must pass validation, the rules and the profanity filter, and render on the card without tofu boxes. Tests in Tasks 4 and 5.
2. **One kiosk, many players within a minute**: the 2nd–20th players must not hit the rate limit or the 5-card cap. Test in Task 5 (fresh uid per reset) and e2e in Task 8.
3. **Lost write ack**: the server committed the card but the client saw an error. A retry gets `permission-denied` (the card is create-only). Expected: `getDocFromServer(cardId)` finds it and treats it as confirmed, and the QR appears. Test in Task 5.
4. **Event Wi-Fi drops after the customise screen**: the card preview shows with "Saving…", the QR stays hidden, and it saves and shows the QR on reconnect without a duplicate card. e2e in Task 8 (`context.setOffline`).
5. **Gallery switched off while the projector is open**: the snapshot listener gets `permission-denied`, and the screen shows the paused state, not a blank or crash. Test in Task 6.

---

## File tree

```
.env.example  .gitignore  vercel.json  firebase.json  firestore.rules  firestore.indexes.json
index.html  package.json  tsconfig.json  vite.config.ts  tailwind.config.ts  postcss.config.js
eslint.config.js  playwright.config.ts  README.md
scripts/set-admin.ts
src/
  main.tsx  App.tsx (routes; Gallery, AdminDashboard, CardPage lazy)  index.css
  config/   timing.ts  env.ts (reads + validates import.meta.env)
  data/     characters.ts  questions.ts  scoringConfig.ts  cardThemes.ts
  services/ firebase.ts (lazy init, emulator switch)  scoringEngine.ts  cardGenerator.ts
            qrGenerator.ts  cardRepository.ts  analyticsService.ts (admin counts only)
  hooks/    useSession.tsx (context + provider)  useGallery.ts  useEventConfig.ts  useAdmin.ts
            useIdleReset.ts
  utils/    validation.ts  profanity.ts  hash.ts (crc32, rarity)
  components/ Navbar  ToyBox  AnimatedBackground  QuizQuestion  ProgressIndicator
            CharacterReveal  CharacterCard (live canvas preview)  CardCustomizer  QRDisplay
            GalleryCard  SaveStatus
            Toys/ style.ts (shared palette/stroke/defs)  tinSoldier.ts … spinningTop.ts
                  index.ts (toySvg(id): string, toyDataUrl(id): string)  Toy.tsx (<Toy id/>)
  pages/    Home  Quiz  Result  Customise  CardPage  Gallery  AdminDashboard  Flow.tsx (step switch)
tests/
  unit/   scoring.test.ts  timing.test.ts  validation.test.ts  profanity.test.ts  hash.test.ts
          layout.test.ts  characters.test.ts  rulesMap.test.ts  cardRepository.test.ts
  rules/  firestore.rules.test.ts
  e2e/    journey.spec.ts  kiosk.spec.ts  gallery.spec.ts  admin.spec.ts
```

**Toy art, one source**: each toy is a TS module that returns SVG markup built from `Toys/style.ts` (shared cream/warm gradients, 6 px stroke `#5b3a29`, rounded joins, the same eye/cheek construction). `toyDataUrl(id)` gives `data:image/svg+xml;utf8,…` for the canvas, and `<Toy id>` renders it inside Framer Motion layers (float, soft drop shadow, parallax). `characters.ts` is the only place names, titles, traits, descriptions and art ids live.

## Data model

| Path | Fields | Access |
|---|---|---|
| `cards/{cardId}` | per spec §6: `cardId, displayName, characterId, characterName, personalityTitle, traits[3], cardTheme, rarity, eventName, eventYear, createdAt, galleryOptIn, galleryStatus, featured` | get: anyone · list: approved + gallery enabled, or admin · create: rules below · update: admin, 2 fields · delete: never |
| `users/{uid}` | `lastCardAt: timestamp, cardCount: int` | read: owner/admin · write: only as part of a card batch |
| `config/event` | `eventName: string ≤ 60, eventYear: int 2020–2100, galleryEnabled: bool` | read: anyone · write: admin |

Indexes: `cards(galleryStatus ASC, createdAt DESC)`; `cards(galleryStatus ASC, featured ASC, createdAt DESC)`; `cards(galleryStatus ASC, characterId ASC)`.

## Firestore rules outline

```
isAdmin()    = request.auth != null && request.auth.token.admin == true
validName(n) = n is string && n.matches('^[\\p{L}\\p{M}\\p{N} ._-]{1,20}$') && n.trim() == n && n.size() > 0
CHAR = { 'tin-soldier': {name, title, traits}, … }          // exact copy of characters.ts (unit-tested)
rarityFor(id) = crc32(id) % 100 < 70 ? 'common' : (< 95 ? 'rare' : 'legendary')

match /cards/{id}
  allow get:    if true
  allow list:   if isAdmin() || (resource.data.galleryStatus == 'approved'
                                 && get(/config/event).data.galleryEnabled == true)
  allow create: if signedIn
     && keys().hasOnly(14 fields) && hasAll(14 fields) && d.cardId == id && id.matches('^[A-Za-z0-9_-]{10}$')
     && validName(d.displayName) && d.characterId in CHAR && name/title/traits == CHAR[characterId]
     && d.cardTheme in ['classic','galactic','golden'] && d.rarity == rarityFor(id)
     && d.eventName == cfg.eventName && d.eventYear == cfg.eventYear
     && d.createdAt == request.time && d.galleryOptIn is bool
     && d.galleryStatus == (d.galleryOptIn ? 'approved' : 'private') && d.featured == false
     && getAfter(/users/uid).data.lastCardAt == request.time
     && getAfter(/users/uid).data.cardCount == (exists(/users/uid) ? get(..).cardCount + 1 : 1)
     && getAfter(/users/uid).data.cardCount <= 5
     && (!exists(/users/uid) || get(/users/uid).data.lastCardAt + duration.value(10,'s') <= request.time)
  allow update: if isAdmin() && diff.affectedKeys().hasOnly(['galleryStatus','featured'])
     && resource.data.galleryOptIn == true && new.galleryStatus in ['approved','hidden'] && new.featured is bool
  allow delete: if false

match /users/{uid}
  allow get:  if request.auth.uid == uid || isAdmin()
  allow list: if isAdmin()                                   // count query for participants
  allow create, update: if request.auth.uid == uid && keys().hasOnly(['lastCardAt','cardCount'])
     && lastCardAt == request.time && cardCount == (resource == null ? 1 : resource.cardCount + 1)
     && cardCount <= 5
  allow delete: if false

match /config/event   allow read: if true;  allow write: if isAdmin() && validConfig()
```

Note: the users rule can't see which card is in the batch, so `existsAfter` isn't expressible there without the id. The users rule enforces only monotonic `+1` and `request.time`, which can only ever hurt the writer. The card rule is what ties the two together.

## Scoring weights approach

Integer weights per answer: the specific character gets the highest weight, its pair partner the next, and a few 1-point cross-weights settle mixed answers. Q3 ×1.5. A scratch search over this structure found a set with **exactly 8 wins per character across all 64 combinations, and 5 combinations decided by the tie-break** (so the tie path gets exercised). Starting config:

| | A | B | C | D |
|---|---|---|---|---|
| Q1 | TS 3, RD 2 | PR 4, ST 2, CK 1 | Kite 3, Kal 2, RD 1 | Teddy 4, CK 2, PR 1 |
| Q2 | TS 4, RD 1 | PR 3, ST 2 | Kite 4, Kal 1 | CK 4, Teddy 3 |
| Q3 (×1.5) | RD 3, TS 2, CK 1 | ST 3, PR 2 | Kal 3, Kite 2 | CK 2, Teddy 2 |

(TS Tin Soldier, RD Rubber Duck, PR Paper Rocket, ST Spinning Top, Kal Kaleidoscope, CK Chess Knight.) The test reproduces the distribution; if implementation details shift it, retune inside these affinities, never loosen 5–11.

---

## Task 1: Scaffold, design system, toy art, Home (Phase 1)

**Files:** project config files from the tree, `src/main.tsx`, `App.tsx`, `index.css`, `config/env.ts`, `config/timing.ts`, `data/characters.ts`, `components/Toys/*`, `ToyBox`, `AnimatedBackground`, `Navbar`, `pages/Home.tsx`, `tests/unit/characters.test.ts`, `tests/unit/timing.test.ts`.

**Interfaces — Produces:**
- `type CharacterId = 'tin-soldier'|'paper-rocket'|'kite'|'teddy'|'chess-knight'|'rubber-duck'|'kaleidoscope'|'spinning-top'`
- `interface Character { id; name; title; traits: [string,string,string]; description: string; accent: string }`; `CHARACTERS: readonly Character[]` in roster-table order; `getCharacter(id): Character`
- `toySvg(id: CharacterId): string`, `toyDataUrl(id): string`, `<Toy id size? animate? />`
- `timing.ts`: `SCREEN_TRANSITION_MS = 300`, `ANSWER_ADVANCE_MS = 350`, `REVEAL_MS = 2200`, `KIOSK_IDLE_MS = 45_000`, `QUIZ_SCREENS = 3`, `TRANSITIONS_IN_FLOW = 6`, `totalNonInteractiveMs(): number`
- `env.ts`: `env.firebase` (all six `VITE_FIREBASE_*`), `env.publicBaseUrl` (no trailing slash), `env.useEmulators: boolean`; throws a readable error listing missing vars.
- Tailwind colours: `sky #7cc6f2`, `sun #ffd24a`, `toyred #e8483b`, `mint #a8e0b5`, `cream #fff6e5`, `beige #f1dfc4`, `gold #d4a531`; fonts `display: Fredoka`, `body: Nunito`.

- [ ] Step 1: `git init`, write `.gitignore` (`node_modules dist .env* !.env.example *service-account*.json playwright-report test-results .firebase *.log`), commit on `main`, `git switch -c feat/v1`.
- [ ] Step 2: Scaffold Vite React-TS, add the deps, scripts `typecheck` (`tsc -b --noEmit`), `lint`, `test` (`vitest run tests/unit`), `build`. Set `"strict": true`.
- [ ] Step 3: Write failing tests: `characters.test.ts` (8 ids in table order; each has exactly 3 traits matching the table; description has ≤ 2 sentences; `toySvg` returns markup starting `<svg` with a `viewBox`; no string in `src/` matches `/toy ?story|pixar|disney|woody|buzz|lightyear|andy'?s room/i`); `timing.test.ts` (`totalNonInteractiveMs() <= 6000`, `ANSWER_ADVANCE_MS <= 400`).
- [ ] Step 4: Implement the characters (warm descriptions, ≤ 2 sentences), the 8 SVGs in the shared style, `timing.ts`, `env.ts`.
- [ ] Step 5: Home: heading, tagline, one intro line, START (≥ 64 px), event name/year from `useEventConfig` (Task 5 swaps in Firestore; until then it reads `VITE_EVENT_NAME`/`VITE_EVENT_YEAR` as the documented fallback), and the ToyBox scene (layered SVG, pointer/gyro parallax, disabled under `prefers-reduced-motion`).
- [ ] Step 6: Gate, commit `feat: scaffold, design tokens, toy art and home`, report.

## Task 2: Scoring engine (Phase 2)

**Files:** `data/questions.ts`, `data/scoringConfig.ts`, `services/scoringEngine.ts`, `tests/unit/scoring.test.ts`.

**Interfaces — Produces:**
- `type AnswerKey = 'A'|'B'|'C'|'D'`; `type Answers = [AnswerKey, AnswerKey, AnswerKey]`
- `QUESTIONS: readonly { id: 'q1'|'q2'|'q3'; text; options: { key: AnswerKey; label; icon: string }[] }[]` (verbatim text)
- `SCORING_CONFIG: { multipliers: [1,1,1.5]; weights: Record<'q1'|'q2'|'q3', Record<AnswerKey, Partial<Record<CharacterId, number>>>> }`
- `validateConfig(cfg, characters): void` (throws `ScoringConfigError`); called at module load
- `score(answers: Answers, cfg = SCORING_CONFIG): { characterId: CharacterId; scores: Record<CharacterId, number>; tieBroken: boolean }` (throws `RangeError` on invalid input)

- [ ] Step 1: Failing tests: enumerate all 64, `console.table` the distribution, each count in `[5, 11]`; at least one combination with `tieBroken === true`, and 100 repeated calls give the same id; `score(['A','B'])`, `score(['A','B','E'])` and `score(null)` throw; `validateConfig` throws for a missing answer, an unknown character id or a negative weight; tie-break order unit cases (Q3 wins, then Q1, then roster order, using a hand-built config).
- [ ] Step 2: Implement with the weights table above. Tie-break per spec, comparing weighted contributions with an epsilon.
- [ ] Step 3: Gate, commit, and paste the distribution table into the report.

## Task 3: Session, Quiz and Reveal (Phase 3)

**Files:** `hooks/useSession.tsx`, `hooks/useIdleReset.ts`, `pages/Flow.tsx`, `Quiz.tsx`, `Result.tsx`, `components/QuizQuestion`, `ProgressIndicator`, `CharacterReveal`.

**Interfaces — Produces:** `useSession(): { mode: 'kiosk'|'phone'; step: 'home'|'quiz'|'reveal'|'customise'|'card'; answers: (AnswerKey|null)[]; result; cardId: string; name; theme: ThemeId; optIn: boolean; answer(q, key); back(); next(); setCustom(patch); reset() }`. `cardId = nanoid(10)` is created when the quiz starts and kept in `sessionStorage` with the rest of the session. `mode` comes from `?mode=kiosk` and stays fixed for the tab.

- [ ] Step 1: Tests (Vitest + Testing Library, jsdom): selecting an option advances after `ANSWER_ADVANCE_MS` (fake timers); back keeps the earlier answers; a tap on the reveal skips to the end state; with reduced motion there's no confetti; `useIdleReset` fires at 45 000 ms in kiosk mode only and is paused while `saveState === 'saving'`.
- [ ] Step 2: Implement. Options are ≥ 64 px with an icon, and confetti is a small custom canvas (no dependency).
- [ ] Step 3: Gate, commit, report.

## Task 4: Card generator, themes, Customise, PNG (Phase 4)

**Files:** `data/cardThemes.ts`, `services/cardGenerator.ts`, `utils/validation.ts`, `utils/profanity.ts`, `utils/hash.ts`, `components/CharacterCard`, `CardCustomizer`, `pages/Customise.tsx`, tests `layout`, `validation`, `profanity`, `hash`.

**Interfaces — Produces:**
- `type ThemeId = 'classic'|'galactic'|'golden'`; `CARD_THEMES: Record<ThemeId, Theme>` (gradient stops, frame, text colours, star/foil pattern params; Classic is the default)
- `interface CardData { cardId; displayName; characterId; cardTheme; rarity; eventName; eventYear }`
- `type Measure = (text: string, font: string) => number`
- `computeLayout(data: CardData, theme: Theme, measure: Measure): Layout`, where every box is `{ x, y, w, h }` and text boxes also carry `{ text, font, size }` after shrink-to-fit (min size per box, then ellipsis)
- `SAFE_AREA = { x: 60, y: 60, w: 960, h: 1230 }`
- `drawCard(ctx: CanvasRenderingContext2D, layout: Layout, assets: CardAssets): void`; `loadCardAssets(characterId, theme, name): Promise<CardAssets>` (awaits `document.fonts.load`, `img.decode()`); `renderCardToCanvas(data): Promise<HTMLCanvasElement>`; `canvasToPngBlob(canvas): Promise<Blob>`
- `normaliseName(raw): string` (NFC, trim, collapse spaces); `validateName(raw): { ok: true; value } | { ok: false; reason: 'empty'|'too_long'|'chars'|'profanity' }`; `NAME_REGEX = /^[\p{L}\p{M}\p{N} ._-]{1,20}$/u`; length counted in code points
- `isProfane(s): boolean` (lowercase, leet map `0o 1i 3e 4a 5s 7t @a $s !i`, strip separators, collapse repeats; whole-token matches plus a short list of root substrings)
- `crc32(s: string): number`; `rarityFor(cardId): 'common'|'rare'|'legendary'`

- [ ] Step 1: Failing tests. **layout**: for every character × theme with name `'W'.repeat(20)`, using a worst-case measurer (every char = 1.0 × font size): no two boxes intersect, and all boxes sit inside `SAFE_AREA`. A 20-char name keeps size ≥ min or ends in `…`. Short names render at full size. **validation**: accepts "Asha", "अनन्या", "தமிழ்", "Jean-Luc", "R2.D2"; rejects "", "   ", 21 chars, "<b>", an emoji. **profanity**: catches leet variants of 3 list words; passes "Scunthorpe", "Cassandra", "Dickens". **hash**: `crc32('123456789') === 0xCBF43926`; over 100 000 nanoids, rarity shares are within ±1.5 points of 70/25/5.
- [ ] Step 2: Implement. Customise: autofocused name, Enter submits, live preview canvas (debounced 100 ms), 3 theme chips, opt-in toggle off by default, "Make my card". Phone-mode PNG download via `toBlob` (the Card screen comes in Task 5; the download is wired now behind the "Make my card" result).
- [ ] Step 3: Gate, commit, report.

## Task 5: Firebase, rules, QR, card page, modes (Phase 5)

**Files:** `services/firebase.ts`, `cardRepository.ts`, `qrGenerator.ts`, `hooks/useEventConfig.ts`, `components/QRDisplay`, `SaveStatus`, `pages/CardPage.tsx`, card step in `Flow.tsx`, `firestore.rules`, `firestore.indexes.json`, `firebase.json`, `vercel.json`, `tests/rules/firestore.rules.test.ts`, `tests/unit/rulesMap.test.ts`, `tests/unit/cardRepository.test.ts`.

**Interfaces — Produces:**
- `getFirebase(): Promise<{ app; auth; db }>` (dynamic import; `persistentLocalCache({ tabManager: persistentMultipleTabManager() })`; connects emulators when `env.useEmulators`)
- `ensureAnonUser(): Promise<string>`; `freshAnonUser(): Promise<string>` (sign out + sign in, for kiosk reset)
- `saveCard(input: CardData & { galleryOptIn: boolean }): Promise<'confirmed'>`: one `writeBatch` (card + `users/{uid}` with `serverTimestamp()` and `increment(1)`); on failure, `getDocFromServer(cards/id)` and treat an existing doc as confirmed. Otherwise it throws a `SaveError` with kind `'offline'|'rate_limited'|'limit_reached'|'unknown'`. The UI retries with backoff 2/4/8/16 s, then a manual "Try again".
- `getCard(id): Promise<CardDoc | null>`; `cardUrl(id) = ${env.publicBaseUrl}/card/${id}`; `qrDataUrl(url, sizePx): Promise<string>` (rejects non-`https?:` URLs)
- `useEventConfig(): { status: 'loading'|'ready'|'missing'|'error'; config?: EventConfig }`

- [ ] Step 1: Add `test:rules` = `firebase emulators:exec --only firestore,auth "vitest run tests/rules"`, and change `test` to run unit then rules. Failing rules tests: valid create (first card, opted-in and private); rejected: extra field, bad enum, `featured: true`, `galleryStatus: 'hidden'`, status/opt-in mismatch, wrong rarity, wrong traits for the character, client `createdAt`, name with `<`, 21-char name; "अनन्या" accepted; update and delete by the owner rejected; a second card within 10 s rejected and accepted after 10 s (use `withSecurityRulesDisabled` to backdate `lastCardAt`); 6th card rejected; card without the users write rejected; users-only write that resets `cardCount` rejected; unauthenticated create rejected; public `get` allowed; list with the approved filter allowed, without it denied, denied when `galleryEnabled` is false; non-admin update/config write denied; admin may set `hidden`/`featured` on an opted-in card, may not change `displayName`, may not approve a private card; `users` readable by owner and admin only.
- [ ] Step 2: `rulesMap.test.ts`: parse the `CHAR` map out of `firestore.rules` and compare it with `CHARACTERS`. `cardRepository.test.ts` (emulator): the same `cardId` saved twice resolves `'confirmed'` both times, and only one card doc exists.
- [ ] Step 3: Implement the rules, repository, Card screen (preview always; `SaveStatus` while saving; QR only after `'confirmed'`), and modes: kiosk shows a large QR plus "Next player" with no download, and calls `freshAnonUser()` on reset. Phone shows Download / Share (`navigator.canShare({ files })` → file, else link) / Copy link, and a small QR. CardPage re-renders from Firestore and has a Not-found state. `vercel.json`: `{ "rewrites": [{ "source": "/(.*)", "destination": "/" }] }`.
- [ ] Step 4: Gate (needs the emulator), commit, report. If `\p{L}`/`\p{M}` or `hashing.crc32` don't work in rules, stop and report with the fallback.

## Task 6: Gallery (Phase 6)

**Files:** `hooks/useGallery.ts`, `components/GalleryCard`, `pages/Gallery.tsx`.

**Interfaces — Produces:** `useGallery(): { status: 'loading'|'live'|'paused'|'error'; cards: CardDoc[]; spotlight: CardDoc | null; approvedTotal: number; perCharacter: Record<CharacterId, number> }`. `paused` covers `galleryEnabled == false` or `permission-denied` from the listener. Counts refresh every 60 s, not per snapshot, to limit reads.

- [ ] Step 1: Tests (emulator + Testing Library): a new approved card appears without reload; filter chips and the name search narrow the set, with the "latest 60" note shown; disabling the gallery mid-session switches to `paused`; `?display=1` cycles the spotlight every 8 s through featured cards (falling back to the latest cards when none are featured) and hides the controls.
- [ ] Step 2: Implement the responsive grid with an entry animation and a small SVG bar mini chart (no Recharts here).
- [ ] Step 3: Gate, commit, report.

## Task 7: Admin dashboard and set-admin (Phase 7)

**Files:** `services/analyticsService.ts`, `hooks/useAdmin.ts`, `pages/AdminDashboard.tsx`, `scripts/set-admin.ts`.

**Interfaces — Produces:** `useAdmin(): { state: 'signed-out'|'checking'|'denied'|'admin'; signIn(email, pw); signOut() }` (claim read from `getIdTokenResult(true)`); `getStats(): Promise<{ participants; totalCards; perCharacter; optIn }>` (11 `getCountFromServer` calls); `setCardModeration(id, patch: { galleryStatus?: 'approved'|'hidden'; featured?: boolean })`; `saveEventConfig(cfg)`. CLI: `npx tsx scripts/set-admin.ts <email> [--revoke]`, which requires `GOOGLE_APPLICATION_CREDENTIALS`, validates the email and prints what it changed.

- [ ] Step 1: Tests: the script against the Auth emulator (sets and revokes the claim; exits non-zero with a clear message for an unknown email or a missing env var); the dashboard shows "Not authorised" for a non-admin; stats match seeded data; hide/feature/galleryEnabled controls work as admin. Rules tests from Task 5 already prove enforcement.
- [ ] Step 2: Implement with Recharts lazy-loaded, recent 20 live, the most popular character and the opt-in rate. Add a `check:bundle` script to the gate: the entry chunk and its static imports contain no `recharts`, `AdminDashboard` or `Gallery` code.
- [ ] Step 3: Gate, commit, report.

## Task 8: E2E, Lighthouse, README (Phase 8)

**Files:** `playwright.config.ts` (projects `mobile` 390×844 and `kiosk` 1280×800; webServer = emulators + `vite preview` with `VITE_USE_EMULATORS=true`), `tests/e2e/*`, `README.md`.

- [ ] Step 1: Specs: full phone journey to a confirmed QR and download; kiosk journey, then "Next player" → home, a second player completes within 15 s (fresh uid), and the first player's QR URL opened in a new context shows the exact card; offline after customise → "Saving…" with no QR → online → QR, and exactly one card doc; gallery shows the new opt-in card live; `/admin` as a non-admin → "Not authorised".
- [ ] Step 2: Lighthouse mobile on Home (`npx lighthouse` against `vite preview`) ≥ 85; record the score in the report.
- [ ] Step 3: README: Firebase project setup (enable Anonymous + Email/Password auth, create Firestore, `firebase deploy --only firestore`), env vars, emulator usage, admin setup, Vercel deploy, and the event-day checklist (kiosk Wi-Fi test, `VITE_PUBLIC_BASE_URL`, create `config/event`, pre-warm the gallery screen, fast card hiding).
- [ ] Step 4: `git log -p | grep -i "apiKey\|private_key"` is clean apart from `.env.example`; IP grep is clean. Gate, commit, final report.
