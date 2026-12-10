# Build: "Which Toy Are You?" — event quiz + collectible card app

You are building a production web app for a one-day college event. Work in phases, verify each phase before moving on, and commit after each one. Start in plan mode: read this whole brief, then show me your plan (file tree, data model, Firestore rules outline, scoring weights approach). Wait for my approval before writing code.

Tagline: **Every toy has a story. What's yours?**

---

## 0. Non-negotiable constraints

1. **Original IP only.** Use no Toy Story or Pixar/Disney characters, names, artwork, logos, locations ("Andy's room"), fonts or likenesses. The theme is a generic "toys come alive in a toy universe". Every illustration is an original SVG drawn by you in one consistent style. Character names and art are loaded from `src/data/characters.ts`, so the roster can be changed without touching components.
2. **No secrets in the repo.** Firebase config comes only from `VITE_FIREBASE_*` env vars. Commit `.env.example` with placeholders and gitignore `.env*`. Never put service-account keys, admin passwords or admin logic that relies on client trust in frontend code.
3. **Firebase Spark (free) plan.** No Cloud Functions. Admin rights come from a custom claim set by a local Node script (see §6).
4. **Minimal personal data.** Store a display name (max 20 chars) and nothing else about the person. No photos, emails or analytics SDKs.
5. **No fake functionality.** Every button works. Nothing is hardcoded to stand in for the backend. When something can't be finished, stop and tell me; don't hide it.
6. **No overengineering.** No state library (React state + context is enough), no SSR, no component library.

## 1. Stack

React 18 + Vite + TypeScript (strict), Tailwind CSS, Framer Motion, Firebase (Anonymous Auth + Firestore with persistent local cache), `qrcode` for QR codes, Recharts (admin only, lazy-loaded), `nanoid` for IDs, Vitest, `@firebase/rules-unit-testing` with the Firestore emulator, Playwright for e2e, deploy on Vercel.

**Do not use Three.js / React Three Fiber in v1.** Get the "3D toy" feel from layered SVG, Framer Motion parallax, soft shadows and gradients. That keeps the landing page fast on cheap Android phones over event Wi-Fi. Use route-level code splitting: admin, gallery and Recharts must not be in the participant bundle.

## 2. Two run modes

- **Kiosk mode** (`/?mode=kiosk`, on an event laptop/tablet): quiz → reveal → name + theme → card + large QR. The participant scans the QR to get the card on their phone. Auto-reset to home after 45 s idle or a "Next player" tap. No download button in kiosk mode.
- **Phone mode** (default): the same flow on the participant's own phone, ending with download PNG, Web Share (share the file where `navigator.canShare({ files })` allows, otherwise the link) and copy link. The QR is shown smaller ("show a friend").

## 3. Participant flow (target: ≤ 30 s)

HOME → QUIZ (3 questions) → REVEAL → CUSTOMISE (name + theme + gallery opt-in) → CARD + QR

Time budget, enforced in code as constants in `src/config/timing.ts`:
- Non-interactive animation time (all transitions + reveal) totals **≤ 6 s**.
- The reveal animation can be skipped with a tap. Every auto-advance is ≤ 400 ms after selection.
- The customise screen has a name field (autofocus, enter submits), 3 theme chips (default: Classic) and an opt-in toggle (default: off). One "Make my card" button.

Screens:
1. **Home**: heading "WHICH TOY ARE YOU?", the tagline, one line of intro, a big START button, event name/year from config, an animated toy-box scene.
2. **Quiz**: one question per screen, 4 large touch cards (min 64 px tall) with an icon each, a progress indicator, animated selection, auto-advance. Back is allowed. Answers live in session state only.
3. **Reveal**: character entrance, confetti (respect `prefers-reduced-motion`), name, personality title, a 1–2 sentence description, 3 traits.
4. **Customise**: as above, with a live card preview that updates as the user types.
5. **Card**: final card, QR, actions per mode.

Questions (keep this wording):

Q1 *Your team is facing an unexpected challenge. What do you do?*
A Take charge and organise everyone · B Explore an unconventional solution · C Jump straight into action · D Think through every possibility

Q2 *Choose your ideal adventure.*
A Leading a mission · B Exploring outer space · C Going on a spontaneous road trip · D Solving a mysterious puzzle

Q3 *What describes you best?*
A Loyal and dependable · B Bold and independent · C Curious and imaginative · D Calm, logical and thoughtful

## 4. Characters (original roster)

| id | Toy | Title | Traits |
|---|---|---|---|
| tin-soldier | Tin Soldier | The Natural Leader | Leadership, Loyalty, Responsibility |
| paper-rocket | Paper Rocket | The Fearless Explorer | Courage, Ambition, Innovation |
| kite | Kite | The Bold Adventurer | Confidence, Energy, Independence |
| teddy | Teddy Bear | The Gentle Overthinker | Empathy, Thoughtfulness, Curiosity |
| chess-knight | Chess Knight | The Strategic Thinker | Logic, Wit, Strategy |
| rubber-duck | Rubber Duck | The Loyal Companion | Trust, Friendship, Reliability |
| kaleidoscope | Kaleidoscope | The Curious Dreamer | Wonder, Imagination, Optimism |
| spinning-top | Spinning Top | The Independent Spirit | Resilience, Confidence, Adaptability |

Write a short, warm description for each (max 2 sentences). Draw each toy as an original SVG with a friendly face, in one shared style: rounded shapes, soft gradients, cream/warm palette, consistent stroke weight. Export the illustrations as components and as data URLs the canvas renderer can draw.

## 5. Scoring engine (`src/services/scoringEngine.ts`, pure, no UI imports)

- Config lives in `src/data/scoringConfig.ts`: for each question and answer, a map of `characterId → weight`. Q3 carries a 1.5× multiplier because it's direct self-description.
- Suggested starting affinities (tune the weights, don't change the idea): A answers lean Tin Soldier/Rubber Duck, B lean Paper Rocket/Spinning Top, C lean Kite/Kaleidoscope, D lean Chess Knight/Teddy. Specific answers split each pair. Q1-A → Tin Soldier, Q1-C → Kite, Q1-D → Teddy (overthinking), Q2-B → Paper Rocket, Q2-D → Chess Knight, Q3-A → Rubber Duck, Q3-B → Spinning Top, Q3-C → Kaleidoscope.
- `score(answers) → { characterId, scores, tieBroken: boolean }`.
- Tie-break, deterministic: (1) the higher Q3 contribution wins, (2) then the higher Q1 contribution, (3) then the fixed order of the roster table.
- **Distribution test (required):** enumerate all 64 combinations. Every character must win between **5 and 11** of them (ideal: 8). Print the distribution table in the test output. Tune the weights until this passes, and don't loosen the bounds.
- Also test: the tie-break path is exercised at least once and gives the same result on repeated runs, invalid input throws, and the config is validated on load (every answer has weights, every character id exists).

## 6. Firebase

### Data model
Firestore rules can't hide individual fields, so public and private data go in separate documents.

- `cards/{cardId}`: **public, read-only once created.** `cardId, displayName, characterId, characterName, personalityTitle, traits[3], cardTheme ('classic'|'galactic'|'golden'), rarity ('common'|'rare'|'legendary'), eventName, eventYear, createdAt (server timestamp), galleryOptIn: bool, galleryStatus ('private'|'approved'|'hidden'), featured: bool`.
- `users/{uid}`: private, owner and admin only. `lastCardAt, cardCount`.
- `config/event`: public read, admin write. `eventName, eventYear, galleryEnabled: bool`.

`cardId` is a nanoid of 10 chars, URL-safe and unguessable. Rarity is deterministic from a hash of `cardId`: 70% common, 25% rare, 5% legendary.

### Write path (idempotent, rate-limited)
- Generate `cardId` once per session, before the first write attempt, so retries reuse it.
- In one batch: create `cards/{cardId}`, and set `users/{uid}` with `lastCardAt = request.time` and `cardCount + 1`.
- Rules check (using `getAfter` / `get`): the user is signed in; the card doc is create-only (no client updates or deletes); every field is validated for type, length and enum; `displayName` matches `^[\p{L}\p{N} ._-]{1,20}$`-style validation (do it in the client too); `galleryStatus == (galleryOptIn ? 'approved' : 'private')`; `featured == false`; `createdAt == request.time`; the batch updated `users/{uid}`; at least 10 s since the previous `lastCardAt`; `cardCount ≤ 5`.
- Client-side profanity filter on names (a small local word list, plus leetspeak normalisation). Admin moderation is the backstop.

### Reads
- Card page: get `cards/{id}`, readable by anyone.
- Gallery: `where('galleryStatus','==','approved')`, `orderBy('createdAt','desc')`, `limit(60)`, with `onSnapshot`. The rules must only allow list queries carrying that filter. Hide the gallery when `config/event.galleryEnabled` is false.

### Admin
- `request.auth.token.admin == true` (custom claim). Admin can update only `galleryStatus` (→ 'hidden'/'approved') and `featured` on cards, and write `config/event`.
- `scripts/set-admin.ts` uses firebase-admin with `GOOGLE_APPLICATION_CREDENTIALS` pointing to a gitignored key file, and sets the claim for a given email. The admin signs in with email/password, which is enabled in the Firebase console. Document this.
- Admin stats use Firestore **aggregation queries** (`getCountFromServer`): total cards, per-character counts (8 queries), opt-in count. Total participants = count of `users`. Don't write client-incremented counters.

### Resilience
- Enable `persistentLocalCache`. If the card write hasn't been confirmed by the server, still show the card preview, show a "Saving…" state with retries, and **show the QR only after the server has confirmed the write**. The QR must never point to a card that doesn't exist.
- Handle offline / slow network / write errors with clear, friendly states.

## 7. Card generator (`src/services/cardGenerator.ts`)

- 1080×1350 portrait. Contents: toy artwork, display name, character name, title, 3 traits, card ID, rarity badge, event name + year, decorative frame, background.
- Three themes in `src/data/cardThemes.ts`: **Classic Toy Box** (red/yellow/cream), **Galactic Edition** (deep blue + stars, still bright, not dark-mode gloom), **Golden Collector Edition** (cream + gold foil gradients).
- Split the code in two: `computeLayout(data, theme) → boxes` (pure, unit-tested) and `drawCard(ctx, layout, assets)`. Text uses shrink-to-fit with a minimum size, then an ellipsis. Test that no boxes overlap and everything stays inside the safe area, using the longest allowed name (20 wide chars, e.g. "WWWWWWWWWWWWWWWWWWWW") plus every character and theme.
- Self-host fonts (`@fontsource`). Await `document.fonts.load(...)` and image decode before drawing. Preload all toy art and theme assets when the quiz starts.
- **Don't store PNGs.** The public card page re-renders the card from Firestore metadata with the same renderer, which is deterministic. PNG download uses `canvas.toBlob`.

## 8. Public card page and QR

- Route `/card/:cardId`: renders the card and shows character identity, download PNG, share, copy link. Has a "Not found" state.
- The QR encodes the absolute URL `${VITE_PUBLIC_BASE_URL}/card/${cardId}`. Never use blob: or local URLs.
- `vercel.json` has SPA rewrites so deep links work after refresh.

## 9. Gallery (`/gallery`, title "THE TOY UNIVERSE")

Live grid (animated entry for new cards), character filter chips, nickname search (client-side over the loaded set, with a note that it covers the latest 60), total cards, character distribution mini chart, a featured spotlight (latest `featured == true`), responsive layout. A **big-screen mode** (`/gallery?display=1`) auto-cycles the spotlight, for a projector at the event.

## 10. Admin dashboard (`/admin`, lazy route)

Sign-in screen → if the token has no admin claim, show "Not authorised". Shows total participants, total cards, character distribution (Recharts bar), most popular character, gallery opt-in rate, recent cards (latest 20, live), and controls to hide/unhide cards, toggle featured, and toggle `galleryEnabled`. All privileged actions are enforced by the rules, not just hidden in the UI.

## 11. Structure

```
src/
  components/   Navbar, ToyBox, AnimatedBackground, QuizQuestion, ProgressIndicator,
                CharacterReveal, CharacterCard, CardCustomizer, QRDisplay, GalleryCard, Toys/*
  pages/        Home, Quiz, Result, Customise, CardPage, Gallery, AdminDashboard
  data/         characters, questions, scoringConfig, cardThemes
  services/     firebase, scoringEngine, cardGenerator, qrGenerator, cardRepository, analyticsService
  hooks/        useSession, useGallery, useEventConfig, useAdmin
  config/       timing, env
  utils/        validation, profanity, hash
firestore.rules, firestore.indexes.json, firebase.json (emulators), vercel.json
scripts/set-admin.ts
tests/          unit (vitest), rules (emulator), e2e (playwright)
```

## 12. Phases and gates

Work through these in order. **Gate after every phase:** `npm run typecheck && npm run lint && npm test && npm run build` all pass, then commit with a clear message and give me a 3–5 line report: what works, what's left, any decision you made. Don't move to the next phase while the gate fails.

1. Scaffold, design system (Tailwind tokens: sky blue, warm yellow, toy-box red, pastel green, cream, warm beige, gold), toy SVGs, Home.
2. Scoring engine + config + the 64-combination tests (show me the distribution table).
3. Quiz + Reveal screens, animations, timing constants.
4. Card generator (layout tests), themes, Customise screen, PNG download.
5. Firebase: anonymous auth, `cardRepository`, rules + **rules tests in the emulator** (allowed create, rejected bad fields, rejected update, rate limit, gallery query filter, admin-only updates), QR + public card page, kiosk/phone modes.
6. Gallery (live, filters, search, spotlight, big-screen mode).
7. Admin dashboard + `set-admin` script.
8. Playwright e2e at a 390×844 mobile viewport and a kiosk-sized one: full journey, public card page from the QR URL, gallery update after a new opt-in card, admin access denied for non-admins. Lighthouse mobile performance ≥ 85 on Home. Then `README.md` with Firebase setup, env vars, emulator usage, admin setup, Vercel deploy, and an **event-day checklist** (test kiosk Wi-Fi, set `VITE_PUBLIC_BASE_URL`, pre-warm the gallery screen, how to hide a card fast).

## 13. Definition of done

- All gates pass; the 64-combination distribution test passes with every character between 5 and 11.
- The rules tests prove: the public can read cards, can't update or delete them, can't set featured or hidden, can't skip the rate limit; non-admins can't reach admin writes.
- A QR scanned on a different phone opens the exact card after the kiosk has reset.
- No secrets in git history (`git log -p | grep -i "apiKey\|private_key"` comes back clean apart from `.env.example` placeholders).
- No Toy Story/Pixar names, assets or references anywhere in code, copy or metadata.

When something in this brief conflicts with a technical reality (e.g. something Firestore rules can't express), tell me and propose the smallest fix. Don't silently drop the requirement.