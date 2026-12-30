// Does the page catch its own bugs?
import { allBugs, bugs, expect, github, test } from './portfolio';

test('a healthy page passes its own crash test', async ({ portfolio, page, browserName }) => {
  await portfolio.open();
  await expect(portfolio.sign).toContainText('All 10 checks pass');
  await expect(portfolio.failures).toHaveCount(0);
  await expect(portfolio.check('My Mac app can be downloaded')).toContainText('Riffle v9.9.9, 3.2 MB');
  await expect(page.locator('.track.is-passed .car.happy')).toBeVisible(); // green lamp, thumbs up
  await expect(page.locator('.dial')).toHaveText('10 of 10 pass');
  await expect(page.locator('.dial .passed')).toHaveCount(10);
  await expect(page.locator('#checks .mark').last()).toHaveCSS('opacity', '1'); // the last lamp to light up
  await expect(page.locator('h1 svg').first()).toBeVisible();
  const browser = { chromium: 'Chrome', firefox: 'Firefox', webkit: 'Safari' }[browserName];
  await expect(page.locator('#ran')).toContainText(`ms in ${browser} on`);
});

for (const bug of bugs) {
  test(`catches it when you ${bug.name.toLowerCase()}, and only that`, async ({ portfolio, page }) => {
    await portfolio.open(`?bug=${bug.id}`);
    await expect(portfolio.bug(bug.name)).toBeChecked();
    await expect(portfolio.sign).toContainText('1 bug found');
    await expect(portfolio.failures).toHaveCount(1);
    await expect(page.locator('.dial')).toHaveText('9 of 10 pass');
    await expect(page.locator('.hud')).toHaveCSS('color', 'rgb(212, 43, 34)'); // the frame around the car is red
    await expect(portfolio.check(bug.check).getByRole('img')).toHaveAccessibleName('Failed:');
    await expect(portfolio.check(bug.check)).toContainText(/Expected .+Found/);
    await expect(portfolio.check(bug.check)).toContainText(bug.found);

    await portfolio.crash.click();
    await expect(portfolio.sign).toContainText('All 10 checks pass');
    await expect(portfolio.bug(bug.name)).not.toBeChecked();
    await expect(portfolio.check(bug.check)).not.toContainText('Found'); // nothing is left of the last result
    await expect(page.getByRole('button', { name: 'Show me' })).toHaveCount(0);
  });
}

/** Faults that no switch makes. Without them, nobody would notice a check that always says yes. */
const faults: Record<string, () => unknown> = {
  'The headings make sense': () => (document.querySelector('#tools h3')!.outerHTML = '<h4>Testing</h4>'),
  'Every link leads somewhere': () =>
    document.querySelector('footer a')!.setAttribute('href', 'http://example.com'),
  'All text is easy to read': () =>
    document.querySelector('.job li')!.setAttribute('style', 'color: #8a8a8a'), // 3.4 to 1
  'It works without a mouse': () => document.querySelector('footer a')!.setAttribute('tabindex', '-1'),
  'Buttons are big enough for a thumb': () =>
    document.querySelector('footer a')!.setAttribute('style', 'min-height: 0; height: 20px; padding: 0'),
  'My dates add up': () => document.querySelectorAll('.job time')[3].setAttribute('datetime', '2025-06'), // two jobs at once
  'The page is lightweight': () =>
    Promise.all(
      Array.from({ length: 7 }, (_, i) => Object.assign(new Image(), { src: `img/share.png?${i}` }).decode()),
    ), // 90 KB each
};

for (const [check, breakIt] of Object.entries(faults)) {
  test(`“${check}” can fail`, async ({ portfolio, page }) => {
    await portfolio.open();
    await page.evaluate(breakIt);
    await portfolio.crash.click();
    await expect(portfolio.sign).toContainText('1 bug found');
    await expect(portfolio.check(check)).toHaveClass('failed');
  });
}

test('promises no repair for a bug that no switch made', async ({ portfolio, page }) => {
  await portfolio.open();
  await page.evaluate(faults['My dates add up']);
  await portfolio.crash.click();
  await portfolio.showMe.click();
  await expect(portfolio.box).toBeVisible();
  await expect(portfolio.again).toBeHidden();
  await expect(portfolio.crash).toHaveText('Crash test this page');
});

test('“My Mac app can be downloaded” can fail', async ({ portfolio, page }) => {
  const json = { ...github.release, assets: [{ name: 'Riffle.zip', size: 1 }] };
  await page.route('https://api.github.com/**', (route) => route.fulfill({ json, headers: github.headers }));
  await portfolio.open();
  await expect(portfolio.sign).toContainText('1 bug found');
  await expect(portfolio.check('My Mac app can be downloaded')).toHaveClass('failed');
});

test('catches five bugs at once', async ({ portfolio, page }) => {
  await portfolio.open(allBugs);
  await expect(portfolio.sign).toContainText('5 bugs found');
  await expect(portfolio.fallen).toHaveCount(5);
  await page.getByRole('button', { name: 'Show me the first bug' }).click();
  await expect(page.locator('#riffle img')).toBeInViewport();
  await portfolio.check('My dates add up').getByRole('button', { name: 'Show me' }).click();
  await expect(page.locator('.job:nth-of-type(2) .when')).toBeInViewport();

  await portfolio.crash.click();
  await expect(portfolio.scene).toBeInViewport({ ratio: 0.9 }); // nobody misses the crash
  await expect(portfolio.sign).toContainText('All 10 checks pass');
  await expect(portfolio.fallen).toHaveCount(0);
});

for (const [width, height] of [
  [320, 568],
  [2560, 1300],
]) {
  test(`catches them at ${width} × ${height} px too`, async ({ portfolio, page, isMobile }) => {
    test.skip(isMobile && width > 1000, 'no phone is this wide');
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' }); // a bug that is still in the air proves nothing
    await portfolio.open(allBugs);
    await expect(portfolio.sign).toContainText('5 bugs found');
    await expect(portfolio.fallen).toHaveCount(5);
    for (const bug of await portfolio.fallen.all()) await expect(bug).toBeInViewport({ ratio: 0.9 });
  });
}

test('a link with a bug goes to the car by itself', async ({ portfolio, page }) => {
  await page.setViewportSize({ width: 390, height: 600 }); // too low to see the car at once
  await page.goto('/?bug=dates'); // nobody scrolls
  await portfolio.finish();
  await expect(portfolio.fallen).toBeInViewport();
});

test('one click hides a bug, finds it and shows where it is', async ({ portfolio, page }) => {
  await portfolio.open();
  await page.getByRole('button', { name: 'Hide a bug' }).click();
  await expect(portfolio.sign).toContainText('1 bug found');
  await expect(page.locator('.recorder')).toBeInViewport({ ratio: 0.9 }); // nobody misses the black box
  await portfolio.showMe.click();
  await expect(portfolio.box).toBeInViewport();

  await page.locator('.lead').getByRole('button', { name: 'Fix it and test again' }).click();
  await expect(portfolio.sign).toContainText('All 10 checks pass');
  await expect(portfolio.box).toBeHidden();
});

test('runs one test, not two, for a visitor who is faster than the page', async ({ portfolio, page }) => {
  await portfolio.stopTheClock();
  await page.goto('/');
  await page.getByRole('button', { name: 'Hide a bug' }).click();
  await portfolio.finish();

  await page.clock.runFor(5000); // by now the first test would have started by itself
  await expect(portfolio.scene).toBeInViewport(); // and the page has seen that the car is in sight
  expect(await portfolio.state.getAttribute('data-run')).toBe('failed'); // no waiting: a second test would end the same way
  await expect(portfolio.sign).toContainText('1 bug found');
  await expect(portfolio.fallen).toHaveCount(1);
});

for (const button of ['#hide', '#go']) {
  test(`a double click on ${button} starts one test, not two`, async ({ portfolio, page }) => {
    await portfolio.open();
    await portfolio.bug('Mix up my dates').click();
    await page.locator(button).dblclick();
    await expect(portfolio.sign).toContainText('1 bug found');
    await expect(portfolio.fallen).toHaveCount(1);
  });
}

test('offers no old results while the next test runs', async ({ portfolio, page }) => {
  await portfolio.open('?bug=dates');
  await portfolio.crash.click();
  expect(await page.getByRole('button', { name: 'Show me' }).count()).toBe(0);
  expect(await page.locator('.dial').innerText()).toMatch(/^–/);
});

test('forgets the last result as soon as something changes', async ({ portfolio, page }) => {
  await portfolio.open('?bug=dates');
  await expect(portfolio.showMe).toBeVisible();
  await expect(page.locator('.job:nth-of-type(2) .when')).toContainText('February 2025 to March 2024');
  await portfolio.bug('Mix up my dates').click(); // repaired by hand
  await expect(portfolio.sign).toContainText('Not tested yet');
  await expect(portfolio.check('My dates add up').getByRole('img')).toHaveAccessibleName('Not run yet');
  await expect(page.getByRole('button', { name: 'Show me' })).toHaveCount(0);
});

test('counts a bug that is hidden while GitHub takes its time', async ({ portfolio, page }) => {
  const hidden = Promise.withResolvers<void>();
  await page.route('https://api.github.com/**', async (route) => {
    await hidden.promise;
    await route.fulfill({ json: github.release, headers: github.headers });
  });
  await page.goto('/');
  await portfolio.scene.scrollIntoViewIfNeeded();
  await expect(portfolio.state).toHaveAttribute('data-run', 'running');
  const moves = await page.evaluate(() => document.querySelector('#car')!.getAnimations().length);
  expect(moves, 'the car waits for the answer').toBe(0);
  await portfolio.bug('Mix up my dates').click();
  hidden.resolve();
  await portfolio.finish();
  await expect(portfolio.sign).toContainText('1 bug found');
});

test('every check shows the code that ran', async ({ portfolio, page }) => {
  await portfolio.open();
  for (const check of await page.locator('#checks > li').all()) {
    await check.locator('summary').click();
    await expect(check.locator('code')).toBeVisible();
    await expect(check.locator('code')).toContainText('run() {');
  }
});
