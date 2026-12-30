// The crash test: hides bugs, drives the car into the wall, and shows what the checks found.
import { bugs } from './bugs.js';
import { askGitHub, checks, runAll } from './checks.js';
import { bump, catchBugs, crash, driveBack, driveToWall, dropBugs, isCalm, stayAtWall } from './scene.js';

const $ = (selector) => document.querySelector(selector);
const page = document.documentElement;
const form = $('#bugs');
const switches = [...form.querySelectorAll('input')];
const testButton = $('#go'); // below the switches
const hideButton = $('#hide'); // under my name
const whereButton = $('#where');
const box = $('#spot');
const againButton = $('#again'); // the way back from there

/** element('p', { className: 'why' }, 'Text or other elements') */
function element(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

/* ---------- the list of checks ---------- */

/** The source of a check, without the indentation it has in its file. */
function sourceOf(run) {
  const [first, ...rest] = run.toString().split('\n');
  const indent = Math.min(...rest.filter((line) => line.trim()).map((line) => line.search(/\S/)));
  return [first, ...rest.map((line) => line.slice(indent))].join('\n');
}

// The dial has a piece for every check, clockwise. (The sign says the same to a screen reader.)
const dial = $('.dial svg');
dial.innerHTML = checks
  .map((_, i) => `<circle r="50" pathLength="${checks.length}" stroke-dashoffset="${-i}"/>`)
  .join('');

const rows = new Map();
for (const { id, name, why, run } of checks) {
  const mark = element('span', { className: 'mark', role: 'img', ariaLabel: 'Not run yet' });
  const note = element('span', { className: 'note' });
  const title = element('span', { className: 'title' }, name);
  const code = element('pre', { tabIndex: 0 }, element('code', {}, sourceOf(run)));
  const details = element(
    'details',
    {},
    element('summary', {}, mark, title, note),
    element('p', { className: 'why' }, why),
    code,
  );
  const row = element('li', {}, details);
  const piece = dial.children[rows.size];
  for (const lamp of [row, piece]) lamp.style.setProperty('--i', rows.size); // they light up in this order
  rows.set(id, { row, mark, note, piece });
}
$('#checks').replaceChildren(...[...rows.values()].map(({ row }) => row));

function showResult({ id, status, note = '', wanted, found, culprit }) {
  const { row, mark, note: noteText, piece } = rows.get(id);
  row.className = status;
  piece.setAttribute('class', status);
  mark.ariaLabel = { passed: 'Passed:', failed: 'Failed:', skipped: 'Skipped:' }[status];
  noteText.textContent = note;
  row.querySelector('.fault')?.remove();
  if (status !== 'failed') return;

  const fault = element('div', { className: 'fault' });
  fault.append(
    element('p', {}, element('b', {}, 'Expected '), wanted),
    element('p', {}, element('b', {}, 'Found '), found),
  );
  if (culprit) {
    const button = element('button', { type: 'button', className: 'button' }, 'Show me');
    button.addEventListener('click', () => point(culprit));
    fault.append(button);
  }
  row.append(fault);
}

/* ---------- "Show me": a box around the broken thing ---------- */

let shown; // what the box is around

function placeBox() {
  const { left, top, width, height } = shown.getBoundingClientRect();
  const x = Math.max(left + scrollX - 8, 4); // the page may be moved sideways: point() moves it back
  const y = top + scrollY - 8;
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
  box.style.width = `${Math.min(width + 16, page.clientWidth - x - 8)}px`;
  box.style.height = `${height + 16}px`;
  box.classList.toggle('below', y < 44); // no room above it for the label
}

function point(culprit) {
  shown = culprit;
  box.hidden = false;
  placeBox();
  culprit.after(againButton); // it floats, but this makes it the next stop for the Tab key
  againButton.hidden = !testButton.dataset.fix || $('.hero').contains(culprit); // the hall has this button already
  if (culprit.tabIndex < 0) culprit.tabIndex = -1; // the keyboard goes there too
  culprit.focus({ preventScroll: true });
  const { top, height } = culprit.getBoundingClientRect();
  scrollTo({
    left: 0,
    top: top + scrollY - Math.max((innerHeight - height) / 2, 48), // 48 px: room for the label above a tall picture
    behavior: isCalm() ? 'instant' : 'smooth',
  });
}

// The box stays with it when the page changes: a picture arrives, a row opens, a phone is turned.
new ResizeObserver(() => box.hidden || placeBox()).observe(document.body);

function hideBox() {
  if (document.activeElement === againButton) hideButton.focus({ preventScroll: true });
  box.hidden = againButton.hidden = true;
}

/* ---------- hiding and fixing bugs ---------- */

function flip(input) {
  bugs[input.value](input.checked);
  hideBox();
}

function hideRandomBug() {
  const others = switches.filter((input) => input !== hideRandomBug.last); // never the same bug twice in a row
  const input = others[Math.floor(Math.random() * others.length)];
  hideRandomBug.last = input;
  input.checked = true;
  flip(input);
}

function fixBugs() {
  for (const input of switches.filter(({ checked }) => checked)) {
    input.checked = false;
    flip(input);
  }
}

const isBroken = () => switches.some(({ checked }) => checked);

/** Once a bug has been found, both buttons offer to fix it. */
function nameButtons(found) {
  const canFix = isBroken() && found > 0;
  const fix = found === 1 ? 'Fix it and test again' : 'Fix them and test again';
  const test = 'Crash test this page';
  testButton.dataset.fix = hideButton.dataset.fix = canFix ? 'yes' : '';
  testButton.textContent = canFix ? fix : test;
  hideButton.textContent = canFix ? fix : test;
  againButton.textContent = fix;
  if (!isBroken()) hideButton.textContent = 'Hide a bug';
}

/* ---------- one crash test ---------- */

function say(state, title, note) {
  page.dataset.run = state;
  $('.track').className = `wrap track is-${state}`;
  $('#sign-title').textContent = title;
  $('#sign-note').textContent = note;
}

function sayResult(results, failed) {
  const passed = results.filter(({ status }) => status === 'passed').length;
  const skipped = results.length - passed - failed;
  $('#score').textContent = passed;
  $('#score + span').textContent = `of ${results.length - skipped} pass`;
  if (failed === 1) say('failed', '1 bug found', 'It fell right out');
  else if (failed) say('failed', `${failed} bugs found`, 'They fell right out');
  else if (skipped) say('passed', `${passed} checks pass`, `${skipped} skipped`);
  else say('passed', `All ${passed} checks pass`, 'Safe to release');
}

/** After a change, the last results no longer fit the page. */
function forgetResults() {
  whereButton.hidden = true;
  $('#score').textContent = '–';
  for (const { mark } of rows.values()) mark.ariaLabel = 'Not run yet';
  for (const button of document.querySelectorAll('.fault .button')) button.remove();
  if (!running) say('changed', 'Not tested yet', 'Something has changed');
}

let running = false;
function setRunning(value) {
  running = value;
  testButton.ariaDisabled = hideButton.ariaDisabled = String(value);
}

/** Resolves as soon as the car can be seen. */
function carInSight() {
  return new Promise((resolve) => {
    const observer = new IntersectionObserver(
      (changes) => {
        if (changes.at(-1).intersectionRatio < 0.4) return;
        observer.disconnect();
        resolve();
      },
      { threshold: 0.4 },
    );
    observer.observe($('#car'));
  });
}

async function crashTest({ scroll = true } = {}) {
  setRunning(true);
  forgetResults();
  hideBox();
  say('running', 'Testing', 'Hold on to something');
  if (scroll) {
    $('.scene').scrollIntoView({ block: 'nearest' }); // moves only if part of the hall is out of sight
    await Promise.race([carInSight(), new Promise((resolve) => setTimeout(resolve, 1500))]);
  }
  await catchBugs();
  await driveBack();
  await askGitHub(); // before the car moves, so that all checks run at the moment of the crash
  await driveToWall();
  stayAtWall(); // the window may have changed size on the way
  const { results, ms } = await runAll();

  const failures = results.filter(({ status }) => status === 'failed');
  if (failures.length) crash();
  else bump();
  dropBugs(failures.length);
  results.forEach(showResult);
  sayResult(results, failures.length);
  nameButtons(failures.length);

  const culprit = failures.find((failure) => failure.culprit)?.culprit;
  whereButton.hidden = !culprit;
  whereButton.textContent = failures.length === 1 ? 'Show me the bug' : 'Show me the first bug';
  whereButton.onclick = () => point(culprit);
  const size = `${page.clientWidth} × ${page.clientHeight} px`.replaceAll(' ', '\u00a0'); // stays on one line
  $('#ran').textContent = `Took ${ms} ms in ${browserName()}, at ${size}. Open a check to read its code.`;
  setRunning(false);
}

function browserName() {
  const find = (names) => names.find(([pattern]) => pattern.test(navigator.userAgent))?.[1];
  const browser = find([
    [/Edg/, 'Edge'],
    [/OPR/, 'Opera'],
    [/Firefox|FxiOS/, 'Firefox'],
    [/SamsungBrowser/, 'Samsung Internet'],
    [/Chrome|CriOS/, 'Chrome'],
    [/Safari/, 'Safari'],
  ]);
  const system = find([
    [/iPhone|iPad/, 'iOS'],
    [/Android/, 'Android'],
    [/Mac/, navigator.maxTouchPoints > 1 ? 'iPadOS' : 'macOS'], // an iPad says that it is a Mac
    [/Windows/, 'Windows'],
    [/Linux/, 'Linux'],
  ]);
  return [browser ?? 'your browser', system].filter(Boolean).join(' on ');
}

/* ---------- bars that shrink, numbers that count, and pictures that are scanned ---------- */

// They move when they come into view, not while nobody sees it.
const show = new IntersectionObserver((entries) => {
  for (const { isIntersecting, target } of entries) {
    if (!isIntersecting) continue;
    target.classList.add('seen');
    show.unobserve(target);
  }
});
document.querySelectorAll('.bars li, .meter, .shot').forEach((item) => show.observe(item));

/* ---------- start ---------- */

form.addEventListener('change', ({ target }) => {
  flip(target);
  nameButtons(0);
  forgetResults();
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (running) return;
  if (testButton.dataset.fix) fixBugs();
  crashTest();
});

hideButton.addEventListener('click', () => {
  if (running) return;
  if (hideButton.dataset.fix) fixBugs();
  else if (!isBroken()) hideRandomBug();
  crashTest();
});

addEventListener('resize', () => {
  if (!running) stayAtWall();
});

// On paper, the page has no bugs.
addEventListener('beforeprint', () => switches.forEach(({ value }) => bugs[value](false)));
addEventListener('afterprint', () => switches.forEach(({ value, checked }) => bugs[value](checked)));

$('time[data-now]').dateTime = new Date().toISOString().slice(0, 7);

// A link like ?bug=dates opens the page with that bug in place.
const wanted = new URLSearchParams(location.search).getAll('bug');
for (const input of switches) {
  input.checked = wanted.includes(input.value);
  if (input.checked) flip(input);
}

askGitHub();

// The first test waits until the car can be seen. So nobody misses it, a tab in the background waits,
// and the page never moves under somebody who is reading. Only a ?bug= link goes to the car by itself.
async function start() {
  page.classList.add('glide'); // a link from elsewhere has landed by now, so links on the page may glide
  await carInSight();
  if (!page.dataset.run) crashTest({ scroll: false }); // unless the visitor was faster
}
document.fonts.ready.then(() => {
  if (wanted.length && !location.hash && !scrollY) $('.scene').scrollIntoView({ block: 'nearest' });
  setTimeout(start, isCalm() ? 0 : 700);
});
