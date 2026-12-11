import { expect, test } from '@playwright/test';
import { ANSWERS, playThrough, qrUrl } from './helpers';

test('kiosk: big QR, no download, next player within seconds, and the QR still opens after reset', async ({ page, browser }) => {
  await page.goto('/?mode=kiosk');
  await playThrough(page, { answers: ANSWERS.soldier, name: 'Kiosk One' });
  const firstUrl = await qrUrl(page);
  await expect(page.getByText('Scan to take your card home')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Download PNG' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /toy selfie/i })).toHaveCount(0); // photos happen on the player's own phone
  await expect(page.getByAltText(/QR code/)).toHaveAttribute('width', '300');

  await page.getByRole('button', { name: 'Next player' }).click();
  await expect(page.getByTestId('start')).toBeVisible();

  // A second player on the same kiosk straight away: needs a fresh anonymous user (10 s rate limit per user).
  const t0 = Date.now();
  await playThrough(page, { answers: ANSWERS.kite, name: 'Kiosk Two' });
  const secondUrl = await qrUrl(page);
  expect(Date.now() - t0).toBeLessThan(15_000);
  expect(secondUrl).not.toBe(firstUrl);

  // The first player's QR, scanned on a different phone after the kiosk reset.
  const phone = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await phone.goto(firstUrl);
  await expect(phone.getByRole('heading', { level: 1 })).toHaveText(/Kiosk One is the Tin Soldier/);
});

// Real time on purpose: Playwright's fake clock fires the idle timer, but Framer Motion's
// frame loop stalls under it, so the screen never leaves the quiz. Costs ~45 s per run.
test('kiosk: idle for 45 s returns to Home, not before', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/?mode=kiosk');
  await page.getByTestId('start').click();
  await expect(page.getByText(/unexpected challenge/)).toBeVisible();
  const t0 = Date.now();
  await expect(page.getByTestId('start')).toBeVisible({ timeout: 50_000 });
  expect(Date.now() - t0).toBeGreaterThan(40_000);
});
