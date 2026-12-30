// Is it a good page, for everyone and on every screen?
import AxeBuilder from '@axe-core/playwright';
import type { Page, Route } from '@playwright/test';
import { mutants } from '../mutants/list.mjs';
import { allBugs, expect, github, test } from './portfolio';

for (const colorScheme of ['light', 'dark'] as const) {
  test(`has no accessibility problems in ${colorScheme} mode`, async ({ portfolio, page }) => {
    const problems = async () => {
      const { violations } = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
        .analyze();
      return violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ html }) => html).join(' ')}`);
    };
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
    await portfolio.open('?bug=dates'); // a bug that breaks no accessibility rule
    await portfolio.showMe.click();
    for (const row of await page.locator('summary').all()) await row.click(); // the code inside counts too
    expect(await problems(), 'with a red result').toEqual([]);

    await portfolio.crash.click();
    await expect(portfolio.sign).toContainText('All 10 checks pass');
    expect(await problems(), 'with a green result').toEqual([]);
  });
}

test('fits every screen from a small phone to a big monitor', async ({ portfolio, page }) => {
  await portfolio.open();
  for (const width of [320, 360, 390, 600, 601, 768, 860, 861, 1024, 1280, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(pageWidth, `at ${width} px`).toBeLessThanOrEqual(width);
  }
});

test('keeps still while pictures load', async ({ portfolio, page }) => {
  const height = () => page.evaluate(() => document.documentElement.scrollHeight);
  await portfolio.open();
  const before = await height();
  for (const picture of await page.locator('main img').all()) {
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).not.toHaveJSProperty('naturalWidth', 0); // a broken picture is "complete" too
  }
  expect(await height()).toBe(before);
});

test('stays where a link leads, and tests itself once the car is in sight', async ({ portfolio, page }) => {
  const projects = page.getByRole('heading', { name: 'Projects', exact: true });
  await portfolio.stopTheClock();
  await page.goto('/#projects');
  await expect(projects).toBeInViewport();
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.clock.runFor(5000);
  await expect(projects).toBeInViewport();
  await expect(portfolio.state).not.toHaveAttribute('data-run');

  await portfolio.scene.scrollIntoViewIfNeeded();
  await portfolio.finish();
});

/** Where the curve in the black box starts and ends, how far the car drove, and what the box says about it. */
const readBlackBox = (page: Page) =>
  page.evaluate(() => {
    const [car, wall] = ['#car', '.barrier'].map((it) => document.querySelector(it)!);
    const curve = document.querySelectorAll('.recorder path')[1].getBoundingClientRect();
    const driven = new DOMMatrix(getComputedStyle(car).transform).e;
    const bumper = wall.getBoundingClientRect().left; // it touches the wall now
    const grid = parseFloat(getComputedStyle(document.body).getPropertyValue('--zero'));
    return {
      startsOff: Math.abs(curve.left - (bumper - driven)),
      endsOff: Math.abs(curve.right - bumper),
      gridOff: Math.abs(curve.left - grid),
      average: ((driven / car.clientWidth) * 2 * 3.6) / 1.15, // in km/h: the car is 2 m long and needs 1.15 s
      speed: Number(document.querySelector('.recorder .speed')!.textContent),
    };
  });

test('keeps the car at the wall when the window changes size', async ({ portfolio, page, isMobile }) => {
  test.skip(isMobile, 'a phone can only be turned');
  await page.goto('/?bug=dates');
  await expect(portfolio.state).toHaveAttribute('data-run', 'running');
  await page.setViewportSize({ width: 700, height: 900 }); // on the way
  await portfolio.finish();
  await expect(portfolio.fallen).toBeInViewport();

  const gap = () =>
    page.evaluate(() => {
      const [car, wall] = ['#car', '.barrier'].map((it) =>
        document.querySelector(it)!.getBoundingClientRect(),
      );
      return Math.abs(car.right - wall.left);
    });
  await expect.poll(gap).toBeLessThan(10);
  const { endsOff, average, speed } = await readBlackBox(page);
  expect(endsOff, 'where the curve ends').toBeLessThan(6);
  expect(speed, 'in a hall of this size').toBeLessThanOrEqual(Math.ceil(average * 5));
  await page.setViewportSize({ width: 1100, height: 900 }); // and afterwards
  await expect.poll(gap).toBeLessThan(10);

  await portfolio.crash.click();
  await expect.poll(gap, { intervals: [100] }).toBeGreaterThan(300); // back to the start for the next test
});

test('draws how fast the car was, right under the road', async ({ portfolio, page, isMobile }) => {
  await portfolio.open();
  const box = page.locator('.recorder');
  await expect(box).toContainText(/km\/h at the wall, measured in \d+ frames/);
  const { startsOff, endsOff, gridOff, average, speed } = await readBlackBox(page);
  expect(startsOff, 'under the bumper, before the race').toBeLessThan(6);
  expect(endsOff, 'under the wall').toBeLessThan(6);
  expect(gridOff, 'the lines are counted from 0 m').toBeLessThan(6);
  expect(speed).toBeGreaterThanOrEqual(Math.floor(average)); // it only gets faster on the way
  expect(speed).toBeLessThanOrEqual(Math.ceil(average * 5));

  if (!isMobile) {
    await page.setViewportSize({ width: 700, height: 800 }); // here the way is shorter, but the car isn't
    await expect.poll(async () => (await readBlackBox(page)).endsOff).toBeLessThan(6);
    const smaller = await readBlackBox(page);
    expect(smaller.speed, 'a shorter way in the same time').toBeLessThan(speed);
    expect(smaller.gridOff).toBeLessThan(6);
  }
  await portfolio.crash.click();
  await expect(box).not.toContainText('at the wall'); // the next race is on
  await expect(box).toContainText('at the wall');

  await page.setViewportSize({ width: 280, height: 600 }); // so narrow that the wall is behind the bumper
  await portfolio.crash.click();
  await portfolio.finish();
  await expect(box).toContainText('at the wall');
  await expect(box.locator('path').last(), 'the line where it hit the wall').toHaveAttribute('d', /V/);
});

test('switches and page still agree after a visit to another page', async ({ portfolio, page }) => {
  await portfolio.open();
  await portfolio.bug('Mix up my dates').click();
  await page.goto('/404.html');
  await page.goBack();
  await portfolio.scene.scrollIntoViewIfNeeded();
  const isOn = await portfolio.bug('Mix up my dates').isChecked();
  const dates = page.locator('.job:nth-of-type(2) .when');
  await expect(dates).toContainText(isOn ? 'February 2025 to March 2024' : 'March 2024 to February 2025');
});

test('shows the same dates that it checks', async ({ page }) => {
  await page.goto('/');
  const dates = await page.locator('.job time:not([data-now])').evaluateAll((all) =>
    all.map((time) => {
      const date = new Date(time.getAttribute('datetime')!);
      return [
        time.textContent,
        date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
      ];
    }),
  );
  for (const [shown, checked] of dates) expect(shown).toBe(checked);
});

test('draws each bar as short as its number says', async ({ page }) => {
  await page.goto('/');
  for (const bar of await page.locator('.bars li').all()) {
    const less = parseInt(await bar.locator('b').innerText());
    await expect(bar).toHaveCSS('--left', `${100 - less}%`);
  }
});

test('counts up to the number that a screen reader hears', async ({ page }) => {
  await page.goto('/');
  for (const meter of await page.locator('.meter').all()) {
    const text = (await meter.textContent())!;
    const number = text.match(/\d+/)![0];
    const start = text.match(/up from (\d+)/)?.[1] ?? 0;
    const drums = meter.locator('.drums i');
    const shown = () =>
      drums.evaluateAll((all) =>
        all
          .map((drum) => {
            const { transform } = getComputedStyle(drum, '::before');
            const turned = -new DOMMatrix(transform).f / drum.clientHeight; // in digits
            return Number(turned.toFixed(1)) % 10;
          })
          .join(''),
      );
    await meter.scrollIntoViewIfNeeded();
    await expect(meter).toHaveClass(/seen/); // now the drums turn
    await expect.poll(shown).toBe(number);
    await meter.evaluate((it) => {
      it.classList.remove('seen');
      it.getAnimations({ subtree: true }); // the browser forgets the first turn
      it.classList.add('seen');
      for (const turn of it.getAnimations({ subtree: true })) {
        turn.pause();
        turn.currentTime = 0;
      }
    });
    expect(Number(await shown()), 'where they start').toBe(Number(start));
  }
});

test('scans each project picture when it comes into view', async ({ page }) => {
  await page.goto('/');
  for (const picture of await page.locator('.shot').all()) {
    await picture.scrollIntoViewIfNeeded();
    const scanner = () => picture.evaluate((it) => getComputedStyle(it, '::after').animationName);
    await expect.poll(scanner).toBe('read');
  }
});

test('plays the picture of each skill, and again when somebody asks', async ({ page, isMobile }) => {
  await page.goto('/');
  for (const skill of await page.locator('.three article').all()) {
    const picture = skill.locator('svg');
    /** When each of the moves is over, in ms. */
    const moves = () =>
      picture.evaluate((it) =>
        it.getAnimations({ subtree: true }).map(({ effect }) => Number(effect!.getComputedTiming().endTime)),
      );
    await picture.scrollIntoViewIfNeeded();
    await expect(picture).toHaveClass('seen'); // it plays now
    // Both in one go: the page has moved, and a mouse that is now on the picture may start it again.
    const left = await picture.evaluate((it) => {
      it.getAnimations({ subtree: true }).forEach((move) => move.finish());
      return it.getAnimations({ subtree: true }).length;
    });
    expect(left).toBe(0);

    await (isMobile ? picture.tap() : skill.hover());
    const ends = await moves();
    expect(ends.length).toBeGreaterThan(0);
    expect(Math.max(...ends), 'what moves by itself stops within 5 seconds').toBeLessThan(5000);
  }
});

test('stamps the plates and lights up the lists when they come into view', async ({ page }) => {
  await page.goto('/');
  const waiting = () =>
    page.evaluate(() => {
      const without = (move: string, things: string, part?: string) =>
        [...document.querySelectorAll(things)].filter(
          (it) => getComputedStyle(it, part).animationName !== move,
        ).length;
      return without('stamp', '#tools li') + without('spark', '.three li, .job li', '::before');
    });
  expect(await waiting()).toBeGreaterThan(100);
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) {
      scrollTo({ top: y, behavior: 'instant' });
      for (let i = 0; i < 3; i += 1) await new Promise(requestAnimationFrame);
    }
  });
  await expect.poll(waiting).toBe(0);
});

test('sends a visitor who says hi, in another language after every click', async ({ page }) => {
  await page.goto('/');
  const visitor = page.locator('.visitor');
  const words = visitor.locator('p');
  const car = visitor.getByRole('button', { name: 'Wave back' });
  await expect(car.locator('svg'), 'not here yet').toBeHidden();
  const arm = car.locator('.forearm');
  const onTheWay = await visitor.evaluate(async (it) => {
    it.scrollIntoView();
    for (let i = 0; i < 300 && !it.matches('.driving'); i += 1) await new Promise(requestAnimationFrame);
    const button = it.querySelector('button')!;
    button.dispatchEvent(new PointerEvent('pointerenter')); // somebody is early
    button.click();
    const { scrollWidth, clientWidth } = document.documentElement;
    return {
      extraWidth: scrollWidth - clientWidth, // it comes from outside
      waves: it.querySelector('.forearm')!.getAnimations().length,
    };
  });
  expect(onTheWay).toEqual({ extraWidth: 0, waves: 0 });
  await expect(words).toBeVisible(); // once the car has stopped
  await expect(words).toHaveText('Hi!');
  expect(await arm.evaluate((it) => it.getAnimations().length), 'and now it waves').toBe(1);
  await expect(car.locator('svg')).toBeInViewport();

  const said: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    await car.click();
    said.push(await words.evaluate((it) => `${it.lang}: ${it.textContent}`));
  }
  expect(new Set(said).size, said.join(', ')).toBe(7);
  expect(new Set(said.map((it) => it.split(':')[0])).size, 'each says which language it is').toBe(7);
  expect(said.at(-1)).toBe('en: Hi!');
});

test('lists every tool that a project names', async ({ page }) => {
  await page.goto('/');
  const list = await page.locator('#tools li').allTextContents();
  const named = await page.locator('#projects .plates li').allTextContents();
  expect(named.length).toBeGreaterThan(10);
  expect(named.filter((tool) => !list.includes(tool))).toEqual([]);
  expect(
    list.filter((tool, i) => list.indexOf(tool) !== i),
    'twice in the list',
  ).toEqual([]);
});

test('leads from a tool to a project that names it', async ({ page }) => {
  await page.goto('/');
  const links = page.locator('#tools .plates a');
  expect(await links.count()).toBeGreaterThan(20);
  for (const link of await links.all()) {
    const project = page.locator((await link.getAttribute('href'))!);
    const tools = await project.locator('.plates li').allTextContents();
    expect(tools).toContain(await link.textContent());
  }
  const row = page.locator('#tools .plates.white');
  await row.scrollIntoViewIfNeeded();
  await expect(row).toHaveClass(/seen/);
  // The plates pop in first. A robot that clicks meanwhile misses them.
  await expect.poll(() => row.evaluate((it) => it.getAnimations({ subtree: true }).length)).toBe(0);
  await links.filter({ hasText: 'Swift' }).click();
  await expect(page.getByRole('heading', { name: 'Riffle' })).toBeInViewport();
});

test('can be read in high contrast', async ({ portfolio, page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium can pretend');
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, forcedColors: 'active' });
    await portfolio.open();
    await expect(portfolio.sign, colorScheme).toContainText('All 10 checks pass');
  }
});

test('has no bugs on paper', async ({ portfolio, page }) => {
  const dates = page.locator('.job:nth-of-type(2) .when');
  await portfolio.open('?bug=dates');
  await page.evaluate(() => dispatchEvent(new Event('beforeprint')));
  await expect(dates).toContainText('March 2024 to February 2025');
  await page.evaluate(() => dispatchEvent(new Event('afterprint')));
  await expect(dates).toContainText('February 2025 to March 2024'); // the screen keeps them
});

test('says with how many mistakes these tests are tested', async ({ page }) => {
  await page.goto('/');
  const mistakes = Object.values(mutants).flat();
  await expect(page.locator('#projects')).toContainText(`makes ${mistakes.length} small mistakes`);
});

test('can be read without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Khaliq Anwar' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Senior SDET and software engineer' })).toBeVisible();
  await expect(page.getByText('The checks need JavaScript')).toBeVisible();
  await expect(page.getByRole('button')).toHaveCount(0); // no button that does nothing
  await expect(page.getByText('Black box')).toBeHidden(); // nothing to record
  for (const part of ['.walk', '.drop', '.carry', '.drive', '.visitor p', '.visitor svg'])
    await expect(page.locator(part), 'the pictures are complete').toBeVisible();
  await context.close();
});

test('stands still for people who ask for less motion', async ({ portfolio, page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    Element.prototype.animate = () => {
      throw new Error('Something moves');
    };
  });
  await portfolio.open('?bug=dates');
  await expect(portfolio.sign).toContainText('1 bug found');
  await expect(page.getByText('Black box')).toBeHidden(); // the car did not drive
  await portfolio.showMe.click();
  const top = await portfolio.box.evaluate((box) => box.getBoundingClientRect().top);
  expect(top, 'the page jumps there, it does not glide').toBeLessThan(page.viewportSize()!.height);
  await portfolio.crash.click(); // the car goes back and hits the wall again
  await expect(portfolio.sign).toContainText('All 10 checks pass');
  const visitor = page.locator('.visitor');
  await visitor.scrollIntoViewIfNeeded();
  await expect(visitor).toHaveClass(/seen/); // it is there at once
  await visitor.getByRole('button', { name: 'Wave back' }).click();
  await expect(visitor.locator('p')).not.toHaveText('Hi!'); // another greeting, without a wave
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  expect(problems).toEqual([]);
});

const badDays = {
  'cannot be reached': (route: Route) => route.abort(),
  'does not answer': () => {},
  'has had too many questions': (route: Route) =>
    route.fulfill({ status: 403, json: {}, headers: github.headers }),
};

for (const [what, answer] of Object.entries(badDays)) {
  test(`still passes when GitHub ${what}`, async ({ portfolio, page }) => {
    await page.route('https://api.github.com/**', answer);
    await portfolio.open();
    await expect(portfolio.sign).toContainText('9 checks pass');
    await expect(portfolio.sign).toContainText('1 skipped');
    await expect(page.locator('.dial')).toHaveText('9 of 9 pass');
  });
}

test('works with a keyboard alone', async ({ portfolio, page, browserName, isMobile }) => {
  test.skip(isMobile, 'phones have no Tab key');
  await portfolio.open();
  await portfolio.bug('Mix up my dates').focus();
  await page.keyboard.press('Space');
  await expect(portfolio.bug('Mix up my dates')).toBeChecked();
  const tab = browserName === 'webkit' ? 'Alt+Tab' : 'Tab'; // Safari skips buttons on a plain Tab
  await page.keyboard.press(tab);
  await expect(portfolio.crash).toBeFocused();
  await expect(portfolio.crash).toHaveCSS('outline-style', 'solid'); // and it shows
  await page.keyboard.press('Enter');
  await expect(portfolio.sign).toContainText('1 bug found');
  await expect(portfolio.crash).toBeFocused(); // still, after the test
  await portfolio.showMe.press('Enter');
  await expect(page.locator('.job:nth-of-type(2) .when')).toBeFocused(); // reading goes on at the bug
  await page.keyboard.press(tab);
  await expect(portfolio.again).toBeFocused(); // and the next stop leads back
  await page.keyboard.press('Enter');
  await expect(portfolio.sign).toContainText('All 10 checks pass');
  await expect(page.getByRole('button', { name: 'Hide a bug' })).toBeFocused();
});

test('keeps my phone number and email private', async ({ page }) => {
  await page.goto('/');
  expect(await page.content()).not.toMatch(/mailto:|tel:|[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  expect(await page.innerText('body')).not.toMatch(/(\d[\s().-]*){10,}/); // ten digits in a row
});

test('has no errors in the console', async ({ portfolio, page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await portfolio.open(allBugs);
  await portfolio.crash.click();
  await expect(portfolio.sign).toContainText('All 10 checks pass');
  expect(problems).toEqual([]);
});

test('shows a picture when somebody shares the link', async ({ page, request }) => {
  await page.goto('/');
  const address = await page.locator('meta[property="og:image"]').getAttribute('content');
  await expect(await request.get(new URL(address!).pathname)).toBeOK();
});

test('has a friendly page for dead links', async ({ page }) => {
  const response = await page.goto('/nothing-here');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'You found a dead link' })).toBeVisible();
  await expect(page.locator('h1')).toHaveCSS('font-family', /Geist/); // the style is there as well
  await page.getByRole('link', { name: 'Go to my portfolio' }).click();
  await expect(page).toHaveURL('/');
});

test('links only to pages that exist', async ({ page, request }, { project }) => {
  test.skip(project.name !== 'Chromium', 'once is enough');
  await page.goto('/');
  const links = await page
    .locator('a[href^="https://"]')
    .evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
  const others = [...new Set(links)].filter((link) => !link.includes('linkedin.com')); // LinkedIn turns robots away
  const answers = await Promise.all(
    others.map(async (link) => `${(await request.get(link)).status()} ${link}`),
  );
  const dead = answers.filter((answer) => /^(404|410)/.test(answer)); // a busy GitHub is no dead link
  expect(dead).toEqual([]);
});
