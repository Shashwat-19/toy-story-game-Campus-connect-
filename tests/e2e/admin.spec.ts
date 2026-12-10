import { expect, test } from '@playwright/test';

test('admin: a signed-in user without the claim is not authorised', async ({ page }) => {
  await page.goto('/admin');
  await page.getByLabel('Email').fill('student@example.com');
  await page.getByLabel('Password').fill('secret-pass-123');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Not authorised' })).toBeVisible();
  await expect(page.getByText('Organiser dashboard')).toHaveCount(0);
});

test('admin: wrong password shows a friendly error', async ({ page }) => {
  await page.goto('/admin');
  await page.getByLabel('Email').fill('student@example.com');
  await page.getByLabel('Password').fill('wrong-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('alert')).toHaveText(/Wrong email or password/);
});
