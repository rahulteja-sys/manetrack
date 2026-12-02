import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { makeDemo } from '../src/model';

async function choose(page: Page, question: string, answer: string) {
  await page.getByRole('group', { name: question, exact: true }).getByRole('radio', { name: answer, exact: true }).check();
}

test('the public site and demo are usable, with all chart metrics and labelled history', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const external: string[] = [];
  page.on('request', request => {
    if (!request.url().startsWith('http://127.0.0.1:4173/')) external.push(request.url());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Understand your progress.*Know your next step/);
  await expect(page.locator('.hero-image')).toHaveJSProperty('complete', true);
  expect(await page.locator('.hero-image').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('link', { name: 'How it works' }).click();
  await expect(page.locator('#how-it-works')).toBeInViewport();
  await page.getByRole('link', { name: 'Privacy', exact: true }).click();
  await expect(page.locator('#privacy')).toBeInViewport();
  await expect(page.getByRole('link', { name: 'Man Matters website' })).toHaveAttribute('href', 'https://manmatters.com/');
  await page.getByRole('button', { name: 'Try Live Demo' }).click();
  await expect(page.getByText('Includes fictional sample data.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Week 6', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: '6 of 7 days' })).toBeVisible();
  const chart = page.getByRole('region', { name: 'Hair shedding weekly chart' });
  await expect(chart.locator('.recharts-line-dot')).toHaveCount(5);
  await chart.getByRole('application').focus();
  await page.keyboard.press('ArrowRight');
  await expect(chart.getByText('Shedding severity', { exact: true })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Primary' });
  await nav.getByRole('link', { name: 'Progress' }).click();
  await page.getByRole('button', { name: 'Scalp discomfort' }).click();
  await expect(page.getByRole('region', { name: 'Scalp discomfort weekly chart' })).toBeVisible();
  await page.getByRole('button', { name: 'Routine consistency' }).click();
  await expect(page.getByRole('region', { name: 'Routine consistency weekly chart' })).toBeVisible();
  await expect(page.locator('.history-list li')).toHaveCount(5);
  await nav.getByRole('link', { name: 'Summary' }).click();
  await expect(page.getByRole('article', { name: 'ManeTrack report' })).toHaveText(/Includes fictional sample data/);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Consultation summary' })).toBeVisible();
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});

test('a personal journey validates check-ins, saves changes, exports and resets', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  await page.getByRole('button', { name: 'Start My Journey' }).click();
  await expect(page.getByRole('heading', { name: 'Set up your routine' })).toBeVisible();
  const start = page.getByLabel('Routine start date');
  const today = await start.inputValue();
  await start.fill('2099-01-01');
  await page.getByRole('button', { name: 'Create My Journey' }).click();
  await expect(page.getByRole('heading', { name: 'Set up your routine' })).toBeVisible();
  await start.fill(today);
  await page.getByRole('button', { name: 'Create My Journey' }).click();
  await expect(page.getByRole('heading', { name: 'Week 1', exact: true })).toBeVisible();
  await expect(page.getByText('Your trends will appear here')).toBeVisible();
  await page.getByRole('link', { name: 'Start weekly check-in' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByText('Step 1 of 3')).toBeVisible();
  await choose(page, 'Hair shedding severity', 'High');
  await choose(page, 'Scalp irritation or discomfort', 'Moderate');
  await page.getByRole('button', { name: 'Continue' }).click();
  await choose(page, 'How do things feel compared with the previous week?', 'Worse');
  await page.getByLabel('How many days did you follow your existing routine?').selectOption('4');
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Hair shedding severity', exact: true }).getByRole('radio', { name: 'High', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByLabel('How many days did you follow your existing routine?')).toHaveValue('4');
  await page.getByRole('button', { name: 'Continue' }).click();
  await choose(page, 'Are any symptoms getting worse?', 'Yes');
  await choose(page, 'Do you have any new concerns?', 'Yes');
  await choose(page, 'Would you like clinical support?', 'Yes');
  await page.getByLabel('Notes').fill('More shedding after washing.');
  await page.getByRole('button', { name: 'Save check-in' }).click();
  await expect(page.getByRole('heading', { name: 'Check-in recorded' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Reach out to a healthcare professional' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Visit Man Matters' })).toHaveAttribute('href', 'https://manmatters.com/');
  await page.getByRole('link', { name: 'View progress' }).click();
  await expect(page.getByRole('region', { name: 'Hair shedding weekly chart' }).locator('.recharts-line-dot')).toHaveCount(1);
  await expect(page.getByText('More shedding after washing.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('More shedding after washing.')).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Primary' });
  await nav.getByRole('link', { name: 'Overview' }).click();
  await expect(page.getByRole('heading', { name: '4 of 7 days' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Worse', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Add a review date' }).click();
  await page.getByLabel('Clinician-provided review date').fill('2034-09-07');
  await page.getByRole('button', { name: 'Save review date' }).click();
  await expect(page.getByRole('status')).toHaveText('Review date saved.');
  await nav.getByRole('link', { name: 'Overview' }).click();
  await expect(page.getByRole('heading', { name: '7 Sept 2034' })).toBeVisible();
  await nav.getByRole('link', { name: 'Summary' }).click();
  await page.getByRole('button', { name: 'Copy summary' }).click();
  await expect(page.getByRole('status')).toHaveText('Summary copied to clipboard.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('More shedding after washing.');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download .txt' }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/^manetrack-consultation-.*\.txt$/);
  expect(await readFile((await download.path())!, 'utf8')).toContain('Clinical support requested');
  await nav.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Open demo journey' }).click();
  await expect(page.getByRole('heading', { name: '6 of 7 days' })).toBeVisible();
  await page.getByRole('button', { name: 'Switch to my journey' }).click();
  await expect(page.getByRole('heading', { name: '4 of 7 days' })).toBeVisible();
  await nav.getByRole('link', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Reset all data' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'Reset all data' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete all data' }).click();
  await expect(page.getByRole('button', { name: 'Start My Journey' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('manetrack.v1'))).toBeNull();
  await page.goto('/#/dashboard');
  await expect(page.getByRole('heading', { name: 'Set up your routine' })).toBeVisible();
});

test('mobile navigation and portal layouts fit at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const fits = () => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await fits();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('button', { name: 'Get Started' }).click();
  await page.getByRole('button', { name: 'Try the demo' }).click();
  await fits();
  await expect(page.getByRole('link', { name: 'Start weekly check-in' })).toBeInViewport();
  await page.getByRole('link', { name: 'Check-in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Weekly check-in' })).toBeVisible();
  await fits();
  await page.getByRole('link', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your hair journey' })).toBeVisible();
  await page.getByRole('link', { name: 'Summary', exact: true }).click();
  await fits();
  await page.getByRole('banner').getByRole('link', { name: 'ManeTrack home' }).click();
  await expect(page.getByRole('button', { name: 'Try Live Demo' })).toBeVisible();
  await page.getByRole('banner').getByRole('button', { name: 'Live demo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your hair journey' })).toBeVisible();
});

test('weekly charts leave a break where a check-in was missed', async ({ page }) => {
  const demo = makeDemo();
  demo.entries.splice(2, 1);
  await page.addInitScript(journey => {
    localStorage.setItem('manetrack.v1', JSON.stringify({ mode: 'demo', demo: journey }));
  }, demo);
  await page.goto('/#/progress');
  const chart = page.getByRole('region', { name: 'Hair shedding weekly chart' });
  await expect(chart.locator('.recharts-line-dot')).toHaveCount(4);
  await expect(chart.locator('path.recharts-line-curve')).toHaveAttribute('d', /^M[^M]+M[^M]+$/);
  await expect(page.getByText('Latest · Week 5')).toBeVisible();
});
