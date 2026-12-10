import { expect, test, type Page } from '@playwright/test';

/**
 * Fails if the page scrolls, or if any result line is clipped, runs past the screen edge,
 * rides up over the trainer switch / category chips, or slides under the roll bar.
 */
const overflow = (page: Page) =>
  page.evaluate(() => {
    const el = document.scrollingElement!;
    const ceiling = Math.max(
      ...[...document.querySelectorAll('.switch, .chips')].map((n) => n.getBoundingClientRect().bottom),
    );
    const floor = document.querySelector('.rollbar')!.getBoundingClientRect().top;
    const lines = [...document.querySelectorAll<HTMLElement>('.result-value, .result-label')];
    const clipped = lines.some((l) => l.scrollWidth > l.clientWidth + 1 || l.getBoundingClientRect().right > innerWidth);
    const covered = lines.some((l) => {
      const r = l.getBoundingClientRect();
      return r.top < ceiling - 1 || r.bottom > floor + 1;
    });
    return {
      tall: el.scrollHeight > innerHeight || covered,
      wide: el.scrollWidth > innerWidth || clipped,
    };
  });

async function closeSheet(page: Page) {
  await page.getByRole('button', { name: 'Close' }).click();
  await expect(page.locator('.sheet')).toHaveCount(0);
}

async function setCountTo5(page: Page) {
  const more = page.getByRole('button', { name: 'More', exact: true });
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
  await closeSheet(page);
  await page.getByRole('button', { name: 'ROLL' }).click();
  await page.waitForTimeout(900);
  await expect(page.getByTestId('results')).toContainText(long);
  expect(await overflow(page)).toEqual({ tall: false, wide: false });
});

async function addBodyMoves(page: Page, labels: string[]) {
  await page.getByRole('button', { name: 'Edit lists' }).click();
  const body = page.getByRole('region', { name: 'Body' });
  const field = body.getByRole('textbox', { name: 'Add to Body' });
  for (const l of labels) {
    await field.fill(l);
    await field.press('Enter');
  }
  return body;
}

const LONG = [
  'Wave through both arms then pop the chest',
  'Slow isolation of the left rib cage out',
  'Ripple from the head down into the knees',
  'Sharp hit on the right shoulder then hold',
  'Body roll backwards into a low groove dip',
].map((l) => l.slice(0, 38));

test('five long custom moves at count 5 stay between switch and roll bar (review 1)', async ({ page }) => {
  await page.goto('./');
  const body = await addBodyMoves(page, LONG);
  await body.getByRole('button', { name: `More for ${LONG[0]}` }).click();
  await page.getByRole('menuitem', { name: 'Only this on' }).click();
  for (const l of LONG.slice(1)) await body.getByRole('switch', { name: l }).click();
  await closeSheet(page);
  await setCountTo5(page);
  await page.getByRole('button', { name: 'ROLL' }).click();
  await page.waitForTimeout(900);
  expect(await overflow(page)).toEqual({ tall: false, wide: false });
});

test('stepping the count down after a roll does not enlarge the shown result (review 1)', async ({ page }) => {
  await page.goto('./');
  await addBodyMoves(page, LONG.slice(0, 3));
  await closeSheet(page);
  await setCountTo5(page);
  await page.getByRole('button', { name: 'ROLL' }).click();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: 'Fewer', exact: true }).click();
  await page.getByRole('button', { name: 'Fewer', exact: true }).click();
  await page.waitForTimeout(300);
  expect(await overflow(page)).toEqual({ tall: false, wide: false });
});
