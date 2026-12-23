// The checks this page runs on itself, in your browser, every time the car hits the wall.
// Nothing here is staged: hide a bug on the page and the matching check fails for real.
import { contrastOf, isLarge } from './contrast.js';

class Failed extends Error {}
class Skipped extends Error {}

/** Fails the check unless it `works`. The page can draw a box around the culprit. */
function expect(works, { wanted, found, culprit }) {
  if (!works)
    throw Object.assign(new Failed(`Expected ${wanted}, found ${found}`), { wanted, found, culprit });
}

const isVisible = (element) => element.checkVisibility?.() ?? element.getClientRects().length > 0;
const all = (selector) => [...document.querySelectorAll(selector)].filter(isVisible);

/** What a screen reader calls an element. */
function nameOf(element) {
  const name =
    element.getAttribute('aria-label') || element.textContent || element.labels?.[0]?.textContent || '';
  return name.trim();
}

/** Every visible element that has text of its own. */
function allTexts() {
  const words = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const elements = new Set();
  while (words.nextNode()) if (words.currentNode.data.trim()) elements.add(words.currentNode.parentElement);
  return [...elements].filter((element) => isVisible(element) && !element.closest('script, style, .hidden'));
}

const releases = 'https://api.github.com/repos/khlq29/riffle/releases/latest';
let answer; // GitHub is asked once per visit

export function askGitHub() {
  answer ??= Promise.race([
    fetch(releases)
      .then((response) => (response.ok ? response.json() : undefined))
      .catch(() => undefined),
    new Promise((resolve) => setTimeout(resolve, 3000)), // no answer is an answer too
  ]);
  return answer;
}

export const checks = [
  {
    id: 'headings',
    name: 'The headings make sense',
    why: 'Screen readers use headings as a table of contents.',
    run() {
      const headings = all('h1, h2, h3, h4');
      const mine = headings.filter((heading) => heading.textContent.includes('Khaliq Anwar'));
      expect(headings[0].tagName === 'H1' && mine[0] === headings[0], {
        wanted: 'my name as the main heading',
        found: headings[0].textContent,
        culprit: headings[0],
      });
      headings.slice(1).forEach((heading, i) => {
        const [above, level] = [headings[i], heading].map(({ tagName }) => Number(tagName[1]));
        expect(level > 1 && level <= above + 1, {
          wanted: 'no skipped levels',
          found: `level ${level} after level ${above} at “${heading.textContent}”`,
          culprit: heading,
        });
      });
      return `${headings.length} headings, in order`;
    },
  },

  {
    id: 'pictures',
    name: 'Every picture has a description',
    why: 'Without one, a blind visitor never learns what is in the picture.',
    run() {
      const pictures = all('img');
      for (const picture of pictures) {
        expect(picture.alt.length >= 10, {
          wanted: 'a description',
          found: picture.alt || 'no description',
          culprit: picture,
        });
      }
      return `${pictures.length} pictures described`;
    },
  },

  {
    id: 'links',
    name: 'Every link leads somewhere',
    why: 'A dead link is the easiest bug to ship and the first one people hit. A page can’t look into other sites, so my Playwright tests open the GitHub links before every release.',
    run() {
      const links = all('a');
      for (const link of links) {
        const address = link.getAttribute('href') ?? '';
        const works = address.startsWith('#')
          ? document.getElementById(address.slice(1))
          : link.protocol === 'https:' || link.origin === location.origin;
        expect(works, {
          wanted: 'a place to go',
          found: `“${nameOf(link)}” going to ${address || 'nothing'}`,
          culprit: link,
        });
      }
      return `${links.length} links`;
    },
  },

  {
    id: 'contrast',
    name: 'All text is easy to read',
    why: 'Pale text looks elegant until someone reads it in the sun. The limits come from WCAG, level AA.',
    run() {
      const contrasts = allTexts().map((text) => {
        const contrast = contrastOf(text);
        const least = isLarge(text) ? 3 : 4.5;
        expect(contrast >= least, {
          wanted: `a contrast of at least ${least} to 1`,
          found: `${contrast} to 1 in “${text.textContent.trim().slice(0, 40)}…”`,
          culprit: text,
        });
        return contrast;
      });
      return `${contrasts.length} pieces of text, lowest contrast ${Math.min(...contrasts)} to 1`;
    },
  },

  {
    id: 'fits',
    name: 'Nothing sticks out of the screen',
    why: 'Sideways scrolling on a phone means something is too wide.',
    run() {
      const { scrollWidth, clientWidth } = document.documentElement;
      const things = all('main *');
      const rightEdge = (thing) => thing.getBoundingClientRect().right;
      const farthest = Math.max(...things.map(rightEdge));
      expect(scrollWidth <= clientWidth, {
        wanted: `${clientWidth} px wide`,
        found: `${scrollWidth} px wide`,
        culprit: things.find((thing) => rightEdge(thing) > farthest - 1), // a whole row, not its last word
      });
      return `${clientWidth} px wide`;
    },
  },

  {
    id: 'keyboard',
    name: 'It works without a mouse',
    why: 'Some people can only use a keyboard, and a screen reader needs a name for every button.',
    run() {
      const controls = all('a, button, input, summary');
      for (const control of controls) {
        expect(control.tabIndex >= 0 && nameOf(control).length > 1, {
          wanted: 'a name, and a place in the Tab order',
          found: nameOf(control) || 'no name',
          culprit: control,
        });
      }
      return `${controls.length} controls, all in reach`;
    },
  },

  {
    id: 'thumbs',
    name: 'Buttons are big enough for a thumb',
    why: 'I aim for 44 px, the size Apple recommends. Below 24 px this check fails.',
    run() {
      const sizes = all('button, summary, label, nav a, .button').map((button) => {
        const { width, height } = button.getBoundingClientRect();
        const size = Math.round(Math.min(width, height));
        expect(size >= 24, {
          wanted: 'at least 24 px',
          found: `${size} px at “${nameOf(button)}”`,
          culprit: button,
        });
        return size;
      });
      return `${sizes.length} buttons, smallest ${Math.min(...sizes)} px`;
    },
  },

  {
    id: 'dates',
    name: 'My dates add up',
    why: 'I test my own work history too: no job ends before it starts, and no two overlap.',
    run() {
      const jobs = all('.job'); // newest first
      let nextStart = '9999-12';
      for (const job of jobs) {
        const [start, end] = [...job.querySelectorAll('time')].map((time) => time.dateTime);
        expect(start <= end && end <= nextStart, {
          wanted: start <= end ? `an end before ${nextStart}` : 'the start before the end',
          found: `${start} to ${end}`,
          culprit: job.querySelector('.when'),
        });
        nextStart = start;
      }
      return `${jobs.length} jobs since ${nextStart.slice(0, 4)}`;
    },
  },

  {
    id: 'release',
    name: 'My Mac app can be downloaded',
    why: 'Checked live: this asks GitHub for the latest release of Riffle.',
    async run() {
      const release = await askGitHub();
      if (!release) throw new Skipped('No release number from GitHub right now');
      const download = release.assets.find(({ name }) => name.endsWith('.dmg'));
      expect(download, {
        wanted: 'a download',
        found: `none in ${release.tag_name}`,
        culprit: document.querySelector('#riffle'),
      });
      return `Riffle ${release.tag_name}, ${(download.size / 1e6).toFixed(1)} MB`;
    },
  },

  {
    id: 'light',
    name: 'The page is lightweight',
    why: 'No framework, no trackers, one font. Pictures only load when you scroll to them, so this number can still grow.',
    run() {
      const files = [
        ...performance.getEntriesByType('navigation'),
        ...performance.getEntriesByType('resource'),
      ].filter(({ name, encodedBodySize }) => name.startsWith(location.origin) && encodedBodySize);
      if (!files.length) throw new Skipped('This browser does not say');
      const bytes = files.reduce((sum, file) => sum + file.encodedBodySize, 0);
      const size = `${Math.round(bytes / 1000)} KB`;
      expect(bytes <= 500_000, { wanted: 'at most 500 KB', found: size });
      return `${size} so far, in ${files.length} files`;
    },
  },
];

async function runOne({ id, run }) {
  try {
    return { id, status: 'passed', note: await run() };
  } catch (error) {
    if (error instanceof Skipped) return { id, status: 'skipped', note: error.message };
    const { wanted = 'the check to finish', found = error.message, culprit } = error;
    return { id, status: 'failed', wanted, found, culprit };
  }
}

export async function runAll() {
  const start = performance.now();
  const results = await Promise.all(checks.map(runOne));
  return { results, ms: Math.round(performance.now() - start) };
}
