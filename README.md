# Which Toy Are You?

> Every toy has a story. What's yours?

A one-day college event app. Players answer three questions, meet one of eight original toy characters, personalise a collectible card and take it home with a QR code. Opted-in cards appear in a live gallery for the big screen. Organisers get a small dashboard.

**3D and camera play.** Cards tilt with your finger or your phone, with a holographic shine, and flip over when they arrive. Players can answer the quiz by holding up 1–4 fingers (✋ button, optional), and finish with a **toy selfie**: their toy's accessory (teddy ears, the soldier's hat, kaleido-glasses…) tracks their head, a smile takes the photo, and it becomes a photo version of their card. Hand and face tracking run on the device with Google's MediaPipe; **photos and camera frames never leave the phone and are never stored**: the database still holds only the display name.

Built with React 18, Vite, TypeScript (strict), Tailwind, Framer Motion, MediaPipe Tasks Vision (on-device, loaded only when a camera feature opens) and Firebase (Anonymous Auth + Firestore, Spark plan, no Cloud Functions). Hosted on Vercel.

| Route | Who | What |
| --- | --- | --- |
| `/` | players on their phones | the quiz, card and download |
| `/?mode=kiosk` | the event laptop or tablet | big QR, "Next player", auto-reset after 45 s idle |
| `/card/<id>` | anyone with the QR | the saved card |
| `/gallery` | anyone, when switched on | live gallery with filters and search |
| `/gallery?display=1` | the projector | spotlight, chart, join QR |
| `/admin` | organisers with the admin claim | stats, moderation, event settings |

Kiosk mode sticks for the browser tab. Open a new tab without `?mode=kiosk` to return to phone mode.

---

## 1. Requirements

- Node 22.12 or newer, and npm
- Java 21 or newer (the Firebase emulators need it)
- A Firebase project on the free Spark plan
- A Vercel account (for hosting)

```bash
npm install
npx playwright install chromium   # only for the end-to-end tests
```

## 2. Firebase project setup

1. **Create a project** in the [Firebase console](https://console.firebase.google.com/).
2. **Authentication → Sign-in method**: enable **Anonymous** and **Email/Password**.
3. **Firestore Database → Create database**, in production mode, in a region near the event (for India, `asia-south1`).
4. **Project settings → General → Your apps → Web app**: register a web app and copy its config into `.env` (see below).
5. **Deploy the rules and indexes** from this folder:

   ```bash
   npx firebase login
   npx firebase use --add          # pick your project
   npx firebase deploy --only firestore
   ```

   This deploys `firestore.rules` and the three composite indexes in `firestore.indexes.json`. Indexes take a few minutes to build. The gallery shows an error until they're ready.

6. **Create the event config.** Cards can't be saved until it exists. Sign in to `/admin` (see §5) and use **Event settings**, or add it in the console:
   collection `config`, document `event`, fields `eventName` (string), `eventYear` (number), `galleryEnabled` (boolean).

### What the rules enforce

All of this is enforced server-side, so a modified client can't get round it:

- Cards are create-only. Every field is checked: the name is at most 20 characters, the character, title and traits must match the roster, and the event must match `config/event`.
- Rarity must equal the CRC32 of the card ID, so players can't pick "legendary".
- Each anonymous user gets at most 5 cards, at least 10 seconds apart.
- Only approved cards are listed publicly, and only while the gallery is switched on. Anyone with a link can read a single card.
- Only users with the `admin` custom claim can see stats, hide, feature or change the event settings.

## 3. Environment variables

Copy `.env.example` to `.env` and fill it in. `.env` is gitignored; never commit it.

| Variable | Purpose |
| --- | --- |
| `VITE_FIREBASE_API_KEY` … `VITE_FIREBASE_APP_ID` | Firebase web config. These identify the project and aren't secrets; the rules protect the data. |
| `VITE_PUBLIC_BASE_URL` | The public URL the QR codes point to, e.g. `https://toys.example.com`. No trailing slash. **Required in production.** |
| `VITE_EVENT_NAME`, `VITE_EVENT_YEAR` | Shown on first paint until `config/event` loads. |
| `VITE_USE_EMULATORS` | `true` only for local development against the emulators. |

Never put a service-account key in a `VITE_` variable or anywhere in the repo. The only place a key is used is `scripts/set-admin.ts`, on your own machine (see §5).

## 4. Local development with the emulators

```bash
# Terminal 1: Firestore + Auth emulators (project id demo-toy-universe)
npx firebase emulators:start --only firestore,auth --project demo-toy-universe

# Terminal 2: the app, pointed at the emulators
VITE_USE_EMULATORS=true npm run dev
```

Create the event config in the emulator. The `owner` token bypasses the rules, so this works only against the emulator:

```bash
curl -X PATCH -H "Authorization: Bearer owner" -H "Content-Type: application/json" \
  "http://127.0.0.1:8080/v1/projects/demo-toy-universe/databases/(default)/documents/config/event" \
  -d '{"fields":{"eventName":{"stringValue":"Spring Fest"},"eventYear":{"integerValue":"2027"},"galleryEnabled":{"booleanValue":true}}}'
```

### Checks

| Command | What it runs |
| --- | --- |
| `npm run typecheck` | TypeScript, strict |
| `npm run lint` | ESLint |
| `npm test` | unit tests, then the Firestore rules tests and the admin-script tests inside the emulators |
| `npm run build` | production build, then `scripts/check-bundle.mjs`, which fails if admin, gallery or Recharts code reaches the participant bundle |
| `npm run test:e2e` | Playwright: phone and kiosk journeys, card links, offline save, live gallery and admin access (about 1.5 minutes; one kiosk test waits the real 45 s idle time) |

The rules and e2e tests start their own emulators, so stop any emulator you already have running first; they need ports 8080, 9099 and 4173.

## 5. Admin setup

Admin access comes only from a Firebase custom claim, `admin: true`. The client never decides who is an admin.

1. **Create the organiser's account**: Firebase console → Authentication → Users → Add user (email + password).
2. **Download a service-account key**: Project settings → Service accounts → Generate new private key. Save it **outside this folder** or under a name matching `*service-account*.json` (gitignored).
3. **Grant the claim** from your machine:

   ```bash
   GOOGLE_APPLICATION_CREDENTIALS=~/keys/toy-service-account.json \
     npx tsx scripts/set-admin.ts organiser@college.edu

   # remove it again
   GOOGLE_APPLICATION_CREDENTIALS=~/keys/toy-service-account.json \
     npx tsx scripts/set-admin.ts organiser@college.edu --revoke
   ```

4. The organiser signs in at `/admin`. If they were already signed in, they sign out and back in so the new claim takes effect. An account without the claim sees "Not authorised".
5. Delete the key file when you no longer need it, or disable the key in the Google Cloud console.

The dashboard shows participants, cards, opt-in rate, most popular toy and a chart. It also has the latest 20 cards live (hide, unhide, feature for the spotlight), the event name and year, the gallery switch, and **Hide a card fast**: paste a card link or ID.

## 6. Deploy to Vercel

1. Import the repository in Vercel. Framework preset **Vite**; build command `npm run build`; output directory `dist`.
2. Add every `VITE_*` variable from §3 under **Settings → Environment Variables** (Production). Set `VITE_PUBLIC_BASE_URL` to the final domain and leave `VITE_USE_EMULATORS` unset or `false`.
3. Deploy. `vercel.json` already rewrites every path to the SPA and caches `/assets` for a year.
4. Firebase console → Authentication → Settings → **Authorised domains**: add the Vercel domain.
5. Open `/card/AAAAAAAAAA` on the live site. It should say "Card not found", not a Vercel 404.

If you change the domain later, update `VITE_PUBLIC_BASE_URL` and redeploy. QR codes already printed or scanned keep pointing at the old URL.

## 7. Event-day checklist

**The day before**

- [ ] `VITE_PUBLIC_BASE_URL` is the real domain. Scan a test QR with a phone on **mobile data**, not the venue Wi-Fi.
- [ ] `config/event` has the right name and year (`/admin` → Event settings).
- [ ] The organisers' accounts have the admin claim and can sign in at `/admin`.
- [ ] Decide whether the gallery starts on or off.
- [ ] Expecting more than 100 players an hour on one Wi-Fi network? Firebase console → Authentication → Settings → **schedule a temporary increase** of the account-creation limit for the event day.

**At the venue**

- [ ] **Kiosk Wi-Fi test**: open `/?mode=kiosk` on the kiosk device, play once, scan the QR with a phone and check that the card opens. Then switch Wi-Fi off, finish a card, switch it back on, and check the QR appears.
- [ ] Turn off the kiosk's screen lock and sleep. Use the browser's full-screen or kiosk mode.
- [ ] **Pre-warm the gallery screen**: open `/gallery?display=1` on the projector laptop 10 minutes before doors open and leave it running. It updates live; don't refresh it during the event.
- [ ] Keep `/admin` open on an organiser's phone for **fast card hiding**: paste the link of any card that shouldn't be on screen and press **Hide**. It leaves the gallery within seconds.
- [ ] Remove test cards from the gallery with **Hide** (cards can't be deleted from the app).
- [ ] **Camera check on a real phone** (Android Chrome and iPhone Safari): make a toy selfie. The accessory should sit on your head and follow it, and a smile should take the photo. Then try ✋ on the quiz with 2 fingers. Do it once under the venue lighting; dim light makes tracking slower.
- [ ] Make a card with a Devanagari or Tamil name on the kiosk device and check it draws correctly.

**Limits to know**

- A save that can't reach Firestore keeps retrying. The QR appears only once the card is really saved.
- Each anonymous player can make 5 cards. The kiosk starts a fresh anonymous player for each "Next player".
- **New sign-ins**: Firebase allows 100 new accounts per hour per IP address, and players on venue Wi-Fi usually share one IP. Every phone player and every kiosk player signs in anonymously. Firebase's limits page doesn't say whether anonymous sign-ins count, so plan as if they do. If the limit is hit, saving says "We couldn't sign you in" and offers **Try again**; on the kiosk, "Next player" stays available.
- **Spark reads, 50,000 a day.** These are estimates; check them against **Usage** in the Firebase console during the event:

  | What | Reads |
  | --- | --- |
  | Saving a card (rules checks included) | about 5 |
  | Opening a card link | 1–2 |
  | A phone opening `/gallery` | about 70, plus 1 per new card and 9 every 5 minutes while open |
  | The projector on `/gallery?display=1` | about 550 an hour, plus 1 per new card |
  | The admin dashboard left open | about 130 an hour, plus 1 per new card |

  For 500 players, half of whom look at the gallery for a couple of minutes, plus a projector and one dashboard open for 10 hours, that comes to roughly 25–30k reads. A busier event can run out. When reads run out, card saves and card links stop working until the daily reset (midnight Pacific time), so if Usage climbs fast, switch the gallery off early (this stops the projector too).
- **Spark writes, 20,000 a day**: each card is 2 writes.
- **Camera features download extra files the first time** a player opens them: about 15 MB for the vision engine plus 3.7 MB (selfie) or 7.8 MB (hand answers) for the model, served from this site and cached for a week. Nothing loads until someone taps the button, so players who skip the camera features download nothing extra. On slow venue Wi-Fi the first open can take a while; the screen says so ("Loading the toy mirror…") and the Snap button and tap answers work meanwhile.
- **Where the camera can't help**: no camera, a blocked permission or an older phone without the needed graphics support each show a friendly message. The selfie still works with a fixed accessory and the Snap button, and the quiz still works by tapping.
- **The kiosk shows no selfie button** (a photo there would be lost at "Next player"). The kiosk QR invites players to make their selfie on their own phone from the card page.

## 8. Optional add-ons

- **App Check** (recommended for a public event): register the app with reCAPTCHA Enterprise in Firebase → App Check, add the SDK initialisation in `src/services/firebase.ts`, and switch enforcement on for Firestore once metrics look clean. It stops scripts outside the app from writing cards. It isn't set up here because it needs a site key tied to your domain.
- **Pre-moderation**: opted-in cards currently enter the gallery as `approved`, and organisers hide them afterwards. To review cards before they appear, change the create rule so opted-in cards start as `hidden` (and `cardRepository.ts` to match), then approve them from the dashboard.

## Credits

All characters, artwork and copy are original to this project.

The face and hand models in `public/mediapipe/` (`face_landmarker.task`, `hand_landmarker.task`) and the vision engine served from `@mediapipe/tasks-vision` are Google's MediaPipe, Apache License 2.0.
