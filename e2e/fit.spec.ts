import { expect, test, type Page } from '@playwright/test';

/** The trainer clips overflow, so also measure every result line against the viewport. */
const overflow = (page: Page) =>
  page.evaluate(() => {
    const el = document.scrollingElement!;
    const lines = [...document.querySelectorAll<HTMLElement>('.result-value, .row-label')];
    const clipped = lines.some((l) => {
      const r = l.getBoundingClientRect();
      return l.scrollWidth > l.clientWidth + 1 || r.right > innerWidth || r.bottom > innerHeight;
    });
    return { tall: el.scrollHeight > innerHeight || clipped, wide: el.scrollWidth > innerWidth || clipped };
  });

async function setCountTo5(page: Page) {
  const more = page.getByRole('button', { name: 'More' });
  while (await more.isEnabled()) await more.click();
}

test('freestyle at count 5 fits a 360x640 screen', async ({ page }) => {
  await page.goto('./');
  await setCountTo5(page);
  await page.getByRole('button', { name: 'ROLL' }).click();
  await page.waitForTimeout(900);
  expect(await overflow(page)).toEqual({ tall: false, wide: false });
});

test('party at count 5 fits a 360x640 screen', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Party' }).click();
  await setCountTo5(page);
  await page.getByRole('button', { name: 'ROLL' }).click();
  await page.waitForTimeout(900);
  expect(await overflow(page)).toEqual({ tall: false, wide: false });
});

test('a 40-character custom move wraps inside the screen (Review Focus 4)', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'Edit lists' }).click();
  const body = page.getByRole('region', { name: 'Body' });
  const long = 'W'.repeat(40);
  await body.getByRole('textbox', { name: 'Add to Body' }).fill(long);
  await body.getByRole('textbox', { name: 'Add to Body' }).press('Enter');
  await body.getByRole('button', { name: `More for ${long}` }).click();
  await page.getByRole('menuitem', { name: 'Only this on' }).click();
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'ROLL' }).click();
  await page.waitForTimeout(900);
  await expect(page.getByTestId('results')).toContainText(long);
  expect(await overflow(page)).toEqual({ tall: false, wide: false });
});
