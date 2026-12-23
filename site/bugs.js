// Five bugs that visitors can hide in the page. Each one really breaks it.

const page = document.documentElement;
const projectsLink = document.querySelector('nav a[href="#projects"]');
const picture = document.querySelector('#riffle img');
const description = picture.alt;
const [start, end] = document.querySelectorAll('.job:nth-of-type(2) time');
const [from, to] = [start, end].map(({ dateTime, textContent }) => ({ dateTime, textContent }));

/** Call a bug with true to break the page, and with false to repair it. */
export const bugs = {
  contrast: (broken) => page.classList.toggle('bug-contrast', broken),
  links: (broken) => projectsLink.setAttribute('href', broken ? '#project' : '#projects'), // one letter is missing
  pictures: (broken) => (broken ? picture.removeAttribute('alt') : picture.setAttribute('alt', description)),
  fits: (broken) => page.classList.toggle('bug-fits', broken),
  dates: (broken) => {
    Object.assign(start, broken ? to : from);
    Object.assign(end, broken ? from : to);
  },
};
