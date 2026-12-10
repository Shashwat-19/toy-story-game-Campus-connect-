import { expect, test } from '@playwright/test';
import { ANSWERS, playThrough, qrUrl } from './helpers';

test('gallery updates live after a new opt-in card', async ({ page, browser }) => {
  await page.goto('/gallery');
  await expect(page.getByRole('heading', { name: 'THE TOY UNIVERSE' })).toBeVisible();

  const player = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await player.goto('/');
  await playThrough(player, { answers: ANSWERS.kite, name: 'Gallery Gita', optIn: true });
  await qrUrl(player);

  await expect(page.getByTestId('gallery-name').filter({ hasText: 'Gallery Gita' })).toBeVisible();
});

test('gallery leaves out private cards', async ({ page, browser }) => {
  const player = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await player.goto('/');
  await playThrough(player, { answers: ANSWERS.teddy, name: 'Private Pia', optIn: false });
  await qrUrl(player);
  await page.goto('/gallery');
  await expect(page.getByTestId('gallery-grid')).toBeVisible();
  await expect(page.getByTestId('gallery-name').filter({ hasText: 'Private Pia' })).toHaveCount(0);
});
