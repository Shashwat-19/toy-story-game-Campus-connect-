import { expect, test } from '@playwright/test';
import { cardsNamed } from './emulator';
import { ANSWERS, playThrough, qrUrl } from './helpers';

test('phone: full journey ends in a saved card, PNG download and a working link', async ({ page, browser }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'WHICH TOY ARE YOU?' })).toBeVisible();
  await expect(page.getByText("Every toy has a story. What's yours?")).toBeVisible();
  await expect(page.getByTestId('event-line')).toHaveText('E2E Fest · 2027');

  const started = Date.now();
  await playThrough(page, { answers: ANSWERS.teddy, name: 'Phone Priya' });
  const url = await qrUrl(page);
  expect(Date.now() - started).toBeLessThan(30_000);
  expect(url).toMatch(/^http:\/\/localhost:4173\/card\/[A-Za-z0-9_-]{10}$/);
  await expect(page.getByText('Saved to the Toy Universe')).toBeVisible();

  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download PNG' }).click()]);
  expect(download.suggestedFilename()).toMatch(/^toy-card-[A-Za-z0-9_-]{10}\.png$/);

  // The QR URL opened on "another phone" shows this exact card.
  const other = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await other.goto(url);
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(/Phone Priya is the Teddy Bear/);
  await expect(other.getByTestId('card-canvas')).toBeVisible();
  expect(await cardsNamed('Phone Priya')).toBe(1);
});

test('phone: rejects an unfriendly name and keeps the button working after a fix', async ({ page }) => {
  await page.goto('/');
  await playThrough(page, { answers: ANSWERS.kite, name: 'sh1t', submit: false });
  await page.getByRole('button', { name: 'Make my card' }).click();
  await expect(page.getByRole('alert')).toHaveText(/friendly/);
  await page.getByRole('textbox', { name: 'Your name on the card' }).fill('अनन्या');
  await page.getByRole('button', { name: 'Make my card' }).click();
  await qrUrl(page);
  expect(await cardsNamed('अनन्या')).toBe(1);
});

test('public card page: unknown id shows Not found', async ({ page }) => {
  await page.goto('/card/Zz00000000');
  await expect(page.getByRole('heading', { name: 'Card not found' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Card not found' })).toBeVisible();
});

test('phone: offline after customise shows Saving, no QR, then saves once on reconnect', async ({ page, context }) => {
  await page.goto('/');
  await playThrough(page, { answers: ANSWERS.kite, name: 'Offline Olu', submit: false });
  await context.setOffline(true);
  await page.getByRole('textbox', { name: 'Your name on the card' }).press('Enter');
  await expect(page.getByText('Saving your card…')).toBeVisible();
  await expect(page.getByText(/Waiting for the network/)).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('qr')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Download PNG' })).toBeEnabled();
  await context.setOffline(false);
  await qrUrl(page);
  expect(await cardsNamed('Offline Olu')).toBe(1);
});
