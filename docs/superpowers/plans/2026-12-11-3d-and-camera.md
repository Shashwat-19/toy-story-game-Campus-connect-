# v2: 3D look, toy selfie and hand-gesture answers — plan

**Goal:** Make the game feel more 3D and more interactive: tilting holographic cards, deeper toys, a face-tracked
"toy selfie" photo card at the end, and opt-in hand-gesture answers in the quiz.

**User request (2026-12-11):** "make it more 3d", "in the last thing ask to click picture and make that", "use any
computer vision thing to make this game more interactive". User opted out of questions and gave full permission.

## Decisions (mine, stated to the user)

- 3D via CSS 3D transforms + Framer Motion springs (critically damped, `bounce: 0`), not Three.js — the brief bans
  Three.js to keep Home fast on cheap phones. Lighthouse Home must stay ≥ 85.
- Computer vision: MediaPipe Tasks Vision (Apache-2.0), on-device. Engine (`vision_wasm_internal.*`, ~15 MB) is copied
  from node_modules into `public/mediapipe/wasm` at dev/build time (git-ignored); the face (3.7 MB) and hand (7.8 MB)
  models are committed under `public/mediapipe/`. Self-hosted: no third-party requests at the event.
  Loaded only when a camera feature is opened; never in the participant entry bundle (bundle check enforces it).
- Photos never leave the device and are never stored: the brief's "name only" data rule stands. Firestore schema and
  rules are unchanged.
- Toy selfie lives on the phone card screen and on the public card page (so kiosk players do it on their own phone
  after scanning the QR). The kiosk shows no selfie (it has no download; a photo there would be lost on reset).
- Gesture answers: opt-in toggle on the quiz; hold up 1–4 fingers (index→pinky) for A–D; hold steady 900 ms to pick;
  must drop the hand (or change count) before the next pick. Tap answers always keep working.
- Selfie: live mirrored camera, the player's toy accessory tracks their head; smile (blendshapes) held 600 ms or the
  shutter button takes the photo; tracking failure falls back to a fixed accessory position and the button.
- Reduced motion: no tilt, no flip, no spin — static depth only.

## Tasks

1. **3D depth.** `src/utils/tilt.ts` (pure pointer/orientation → rotation + glare), `src/hooks/useTilt.ts`,
   `src/components/TiltCard.tsx` (perspective, holographic glare, flip-in entrance with a card back), used by
   CardScreen, CardPage and Customise. Bevel/plastic SVG filter on every toy; 3D spin-in on the reveal; 3D press on
   quiz options. Tests: `tests/unit/tilt.test.ts`, `tests/unit/tiltCard.test.tsx`.
2. **Vision infrastructure.** `scripts/copy-mediapipe.mjs` (predev/prebuild), `src/vision/mediapipe.ts` (cached lazy
   loaders, GPU→CPU fallback), `src/vision/camera.ts` (`openCamera`, `cameraErrorKind`), bundle-check marker, Vercel
   cache header. Tests: `tests/unit/camera.test.ts`.
3. **Toy selfie.** `src/components/Toys/accessories.ts` (8 accessories, shared style), `src/vision/faceAnchor.ts`,
   `src/vision/smile.ts`, `src/vision/compose.ts`, `drawCard` photo variant, lazy `src/components/SelfieBooth.tsx`,
   wired into CardScreen (phone) and CardPage. Tests: `faceAnchor`, `smile`, `accessories`, `selfieCard` layout,
   `selfieBooth` (denied / no camera / capture via button).
4. **Gesture answers.** `src/vision/fingers.ts`, `src/vision/holdSelect.ts`, lazy `src/components/GestureControl.tsx`,
   pending-ring in `QuizQuestion`, toggle in `Quiz`. Tests: `fingers`, `holdSelect`, `quizGesture`.
5. **Verify and ship.** Playwright with Chromium's fake camera (selfie capture → selfie card; gesture toggle opens and
   closes the camera), README, full gate, Lighthouse, fresh review, merge, push (auto-deploys).

## Review focus

- Camera tracks stopped on every exit path (close, unmount, route change, kiosk reset).
- Permission denied / no camera / insecure origin / model load failure each show a friendly message, never a blank.
- MediaPipe never in the entry chunk; Home Lighthouse ≥ 85.
- Mirrored preview vs. captured photo: the accessory lands in the same place in both.
- A held gesture does not answer two questions in a row.
