# khlq29.github.io

[![Result of the latest tests](https://github.com/khlq29/khlq29.github.io/actions/workflows/site.yml/badge.svg)](https://github.com/khlq29/khlq29.github.io/actions/workflows/site.yml)

My portfolio, a web page that tests itself: https://khlq29.github.io/

<a href="https://khlq29.github.io/"><img src="site/img/share.png" alt="A crash-test dummy has driven a web page into a barrier, and a red bug lies on the floor. The sign says 1 bug found."></a>

## How it works

Each time the car hits the wall, the page runs ten checks on itself in your browser. They look at real things, such as the contrast of every piece of text, whether each menu link has a place to go and whether my dates add up.

The switches break the page for real. "Mix up my dates" swaps two dates in my work history, for example, and the check has to find that on its own.

- [site/checks.js](site/checks.js) has the ten checks. The page shows this code too.
- [site/bugs.js](site/bugs.js) has the five bugs.
- [site/scene.js](site/scene.js) moves the car, the bugs and the jars that catch them, and records how fast the car was.
- [site/life.js](site/life.js) brings the rest of the page to life when it comes into view, down to the visitor who says hi at the end.
- [site/app.js](site/app.js) starts a crash test and shows the results.
- [tests](tests) has the Playwright tests. They hide each bug and make sure the page catches it, and only it. They also cover accessibility, screens from 320 to 2560 pixels wide, and the page without JavaScript, without a mouse and without an answer from GitHub.
- [mutants](mutants) tests the tests. It makes small mistakes in the page, one at a time, and each time the right test has to fail.

There is no framework, and the `site` folder goes live as it is.

## Try it on your computer

You need Node.js 22 or newer.

```bash
npm ci
npx playwright install
npm start         # opens nothing by itself: go to http://127.0.0.1:4173
npm test          # runs every test in every browser
npm run mutants   # tests the tests, which takes about ten minutes
```

## How it goes live

Every change is tested in Chromium, Firefox and WebKit, side by side, and at phone sizes. If all tests pass on `main`, [GitHub Actions](.github/workflows/site.yml) publishes the page together with its [test report](https://khlq29.github.io/report/).

In a copy of your own, first choose "GitHub Actions" under Settings, Pages, Source.

## Credits

The font is [Geist](https://github.com/vercel/geist-font), under the [SIL Open Font License](site/fonts/LICENSE.txt). The code, the drawings and the tests were made with Claude Code.
