import { expect, type Page } from '@playwright/test';

export const ANSWERS = {
  teddy: [/Think through every possibility/, /Solving a mysterious puzzle/, /Calm, logical/],
  kite: [/Jump straight into action/, /spontaneous road trip/, /Curious and imaginative/],
  soldier: [/Take charge/, /Leading a mission/, /Loyal and dependable/],
} as const;

/** Home → quiz → reveal → customise → card. Returns once the card screen shows. */
export async function playThrough(page: Page, opts: { answers: readonly RegExp[]; name: string; optIn?: boolean; submit?: boolean }) {
  await page.getByTestId('start').click();
  for (const a of opts.answers) {
    await page.getByRole('button', { name: a }).click();
  }
  await page.getByTestId('reveal').click();
  await page.getByRole('button', { name: /make it mine/i }).click();
  const input = page.getByRole('textbox', { name: 'Your name on the card' });
  await expect(input).toBeFocused();
  await input.fill(opts.name);
  if (opts.optIn) await page.getByRole('switch').check({ force: true });
  if (opts.submit !== false) await input.press('Enter');
}

export async function qrUrl(page: Page): Promise<string> {
  const qr = page.getByTestId('qr');
  await expect(qr).toBeVisible({ timeout: 20_000 });
  const url = await qr.getAttribute('data-url');
  if (!url) throw new Error('QR has no URL');
  return url;
}
