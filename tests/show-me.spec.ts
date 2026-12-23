// "Show me the bug": is the red box where it should be?
import type { Page } from '@playwright/test';
import { bugs, expect, test } from './portfolio';

/** How far the box is from the thing it should be around, in px. It leaves 8 px of air, but stays in the window. */
const distance = (page: Page, culprit: string) =>
  page.evaluate((selector) => {
    const [box, thing] = ['#spot', selector].map((it) => document.querySelector(it)!.getBoundingClientRect());
    const left = Math.max(thing.left - 8, 4);
    const right = Math.min(left + thing.width + 16, document.documentElement.clientWidth - 8);
    const gaps = [thing.top - 8 - box.top, thing.bottom + 8 - box.bottom, left - box.left, right - box.right];
    return Math.max(...gaps.map(Math.abs));
  }, culprit);

/** Waits until the page has stopped gliding. */
const standsStill = (page: Page) =>
  page.evaluate(async () => {
    let before: number | undefined;
    while (before !== scrollY) {
      before = scrollY;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  });

/** Words that the box or its label hides. Every line of text has some air of its own, so 4 px do no harm. */
const hiddenWords = (page: Page, culprit: string) =>
  page.evaluate((selector) => {
    const covers = ['#spot', '#spot span'].map((it) => document.querySelector(it)!.getBoundingClientRect());
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const hidden: string[] = [];
    while (texts.nextNode()) {
      const text = texts.currentNode as Text;
      const element = text.parentElement!;
      if (!text.data.trim() || !element.checkVisibility()) continue; // not the code in a closed row
      if (element.closest(`${selector}, #spot, .hidden`)) continue;
      range.selectNodeContents(text);
      const isHidden = [...range.getClientRects()].some((line) =>
        covers.some(
          (it) =>
            line.left < it.right &&
            line.right > it.left &&
            line.top + 4 < it.bottom &&
            line.bottom - 4 > it.top,
        ),
      );
      if (isHidden) hidden.push(text.data.trim());
    }
    return hidden;
  }, culprit);

for (const bug of bugs) {
  test(`shows where it is when you ${bug.name.toLowerCase()}`, async ({ portfolio, page }) => {
    await portfolio.open(`?bug=${bug.id}`);
    await page.evaluate(() => scrollBy({ left: 100, behavior: 'instant' })); // moves only a page that is too wide
    await portfolio.showMe.click();
    await expect.poll(() => page.evaluate(() => scrollX), 'the page must not stay sideways').toBe(0);
    await expect(portfolio.box).toBeInViewport({ ratio: 1 });
    await expect(page.getByText('Here it is')).toBeInViewport({ ratio: 1 });
    await standsStill(page);
    expect(await distance(page, bug.culprit)).toBeLessThan(1);
    expect(await hiddenWords(page, bug.culprit)).toEqual([]);

    await page.locator('summary').first().click(); // opens a row and moves everything below it
    await expect.poll(() => distance(page, bug.culprit)).toBeLessThan(1);
  });
}

test('leads straight back from the bug to the next test', async ({ portfolio, page }) => {
  await portfolio.open('?bug=fits'); // the last one on the page
  await portfolio.showMe.click();
  await expect(page.locator('#car')).not.toBeInViewport();
  await expect(portfolio.again).toBeInViewport({ ratio: 1 });

  const visiblePartOfCar = page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        const watcher = new MutationObserver(() => {
          const { top, height } = document.querySelector('#car')!.getBoundingClientRect();
          if (document.querySelector('.jar')) resolve(1 + Math.min(top, 0) / height);
        });
        watcher.observe(document.body, { childList: true, subtree: true });
      }),
  );
  await portfolio.again.click();
  expect(await visiblePartOfCar, 'the jar waits until the car is in sight').toBeGreaterThan(0.35);
  await expect(portfolio.sign).toContainText('All 10 checks pass');
  await expect(portfolio.box).toBeHidden();
  await expect(portfolio.again).toBeHidden();
});

test('needs no way back once the bug is repaired by hand', async ({ portfolio }) => {
  await portfolio.open('?bug=dates');
  await portfolio.showMe.click();
  await expect(portfolio.again).toBeVisible();
  await portfolio.bug('Mix up my dates').click();
  await expect(portfolio.again).toBeHidden();
});
