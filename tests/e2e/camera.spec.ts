import { expect, test } from '@playwright/test';
import { ANSWERS, playThrough, qrUrl } from './helpers';

// Chromium's fake camera shows a test pattern, not a face: these prove the camera, the self-hosted
// MediaPipe engine and models, capture and the photo card work end to end. Tracking a real face
// is checked by hand on a phone (README event-day checklist).

test('phone: toy selfie turns the camera into a downloadable photo card, then lets go of the camera', async ({ page }) => {
  await page.goto('/');
  await playThrough(page, { answers: ANSWERS.teddy, name: 'Selfie Sam' });
  const url = await qrUrl(page);

  await page.getByRole('button', { name: /make a toy selfie/i }).click();
  const booth = page.getByRole('dialog', { name: 'Toy selfie' });
  await expect(booth.getByText(/Teddy ears/)).toBeVisible();
  await expect(booth.getByText(/stays on this phone/)).toBeVisible();
  // the self-hosted face tracker loads and runs (no face in the test pattern)
  await expect(booth.getByTestId('selfie-status')).toHaveText('Find your face in the frame.', { timeout: 45_000 });

  await booth.getByRole('button', { name: /snap/i }).click();
  await expect(booth.getByRole('button', { name: 'Download photo card' })).toBeVisible();
  // camera released as soon as the photo is taken
  expect(await page.evaluate(() => [...document.querySelectorAll('video')].every((v) => {
    const s = v.srcObject as MediaStream | null;
    return !s || s.getTracks().every((t) => t.readyState === 'ended');
  }))).toBe(true);

  const [download] = await Promise.all([page.waitForEvent('download'), booth.getByRole('button', { name: 'Download photo card' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^toy-selfie-[A-Za-z0-9_-]{10}\.png$/);

  await booth.getByRole('button', { name: 'Done' }).click();
  await expect(booth).toHaveCount(0);

  // the public card page (where kiosk players land) offers the selfie too
  await page.goto(url);
  await expect(page.getByRole('button', { name: /make a toy selfie/i })).toBeVisible();
});

test('quiz: hand answers switch on, track, and switch off; tapping still works', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('start').click();
  const toggle = page.getByRole('button', { name: 'Answer with your hand' });
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  const bubble = page.getByRole('region', { name: 'Answer with your hand' });
  await expect(bubble.getByRole('status')).toHaveText(/Hold up 1–4 fingers/, { timeout: 45_000 });
  await expect(page.getByText('✌️ 2')).toBeVisible();

  await bubble.getByRole('button', { name: 'Stop hand answers' }).click();
  await expect(bubble).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: /Jump straight into action/ }).click();
  await expect(page.getByText(/ideal adventure/)).toBeVisible();
});
