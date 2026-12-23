import { test as base, expect, type Locator, type Page } from '@playwright/test';

/** The bugs a visitor can hide: which check has to catch each one, what it finds, and where. */
export const bugs = [
  {
    id: 'contrast',
    name: 'Fade some text',
    check: 'All text is easy to read',
    found: /to 1 in/,
    culprit: '.intro',
  },
  {
    id: 'links',
    name: 'Break a link',
    check: 'Every link leads somewhere',
    found: '#project',
    culprit: 'nav a[href="#project"]',
  },
  {
    id: 'pictures',
    name: 'Remove a picture’s description',
    check: 'Every picture has a description',
    found: 'no description',
    culprit: '#riffle img',
  },
  {
    id: 'fits',
    name: 'Push the page off the screen',
    check: 'Nothing sticks out of the screen',
    found: /px wide/,
    culprit: '#tools .plates.white',
  },
  {
    id: 'dates',
    name: 'Mix up my dates',
    check: 'My dates add up',
    found: '2025-02 to 2024-03',
    culprit: '.job:nth-of-type(2) .when',
  },
];

/** An address that opens the page with all five bugs in it. */
export const allBugs = `?${bugs.map(({ id }) => `bug=${id}`).join('&')}`;

/** The portfolio, as a visitor sees it. */
export class Portfolio {
  readonly state: Locator;
  readonly scene: Locator;
  readonly sign: Locator;
  readonly crash: Locator;
  readonly fallen: Locator;
  readonly failures: Locator;
  readonly showMe: Locator;
  readonly box: Locator;
  readonly again: Locator;

  constructor(readonly page: Page) {
    this.state = page.locator('html');
    this.scene = page.locator('.scene');
    this.sign = page.getByRole('status');
    this.crash = page.locator('#go');
    this.fallen = page.locator('.bug');
    this.failures = page.locator('#checks > li.failed');
    this.showMe = page.getByRole('button', { name: 'Show me the bug' });
    this.box = page.locator('#spot');
    this.again = page.locator('#again'); // the way back from the box
  }

  /** Opens the page and sees its first crash test through to the end. */
  async open(query = '') {
    await this.page.goto(`/${query}`);
    await this.scene.scrollIntoViewIfNeeded(); // the first test waits until the car can be seen
    await this.finish();
  }

  /** For a page that is not open yet: its timers wait until the test moves the clock. */
  async stopTheClock() {
    await this.page.clock.install();
    await this.page.clock.pauseAt(Date.now() + 1000);
  }

  /** Waits for the car to hit the wall and the results to show. */
  async finish() {
    await expect(this.state).toHaveAttribute('data-run', /passed|failed/, { timeout: 15_000 });
  }

  bug(name: string) {
    return this.page.getByRole('switch', { name });
  }

  check(name: string) {
    return this.page.locator('#checks > li', { hasText: name });
  }
}

/** Stands in for GitHub: the release number and my photo. Only tests that use `portfolio` get it. */
export const github = {
  release: {
    tag_name: 'v9.9.9',
    assets: [{ name: 'Riffle.dmg', size: 3_200_000 }],
  },
  photo: '<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160"/>',
  headers: { 'access-control-allow-origin': '*' },
};

export const test = base.extend<{ portfolio: Portfolio }>({
  portfolio: async ({ page }, use) => {
    await page.route('https://api.github.com/**', (route) =>
      route.fulfill({ json: github.release, headers: github.headers }),
    );
    await page.route('https://avatars.githubusercontent.com/**', (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: github.photo }),
    );
    await use(new Portfolio(page));
  },
});

export { expect };
