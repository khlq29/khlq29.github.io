// What brings the page to life: bars that shrink, numbers that count, pictures that play,
// and a visitor at the end who says hi. All of it moves when it comes into view, and then stands still.
import { isCalm, swing } from './scene.js';

const all = (selector) => document.querySelectorAll(selector);

document.documentElement.classList.add('alive'); // from now on, what has not been seen waits out of sight

/** Waits until this part of a thing is in the window. The class lets the styles move it. */
function whenSeen(selector, part, then = () => {}) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, intersectionRatio, target } of entries) {
        if (!isIntersecting || intersectionRatio < part) continue;
        observer.unobserve(target);
        target.classList.add('seen');
        then(target);
      }
    },
    { threshold: part },
  );
  for (const thing of all(selector)) observer.observe(thing);
}

/* ---------- the pictures of the skills ---------- */

/** Plays a picture from the start, unless it is still playing. */
function replay(picture) {
  if (picture.getAnimations({ subtree: true }).length) return;
  picture.classList.remove('seen');
  picture.getBoundingClientRect(); // makes the browser notice
  picture.classList.add('seen');
}

for (const skill of all('.three article')) {
  const picture = skill.querySelector('svg');
  picture.addEventListener('click', () => replay(picture)); // for fingers
  skill.addEventListener('pointerenter', ({ pointerType }) => {
    if (pointerType === 'mouse' && picture.matches('.seen')) replay(picture);
  });
}

/* ---------- the visitor ---------- */

const greetings = [
  ['en', 'Hi!'],
  ['te', 'నమస్తే'],
  ['ur', 'سلام'],
  ['hi', 'नमस्ते'],
  ['es', '¡Hola!'],
  ['fr', 'Bonjour\u00a0!'],
  ['ja', 'こんにちは'],
];
const visitor = document.querySelector('.visitor');
const bubble = visitor.querySelector('p');
const car = visitor.querySelector('svg');
const arm = car.querySelector('.forearm');

// Without JavaScript the car is a picture. With it, the car is a button.
const button = Object.assign(document.createElement('button'), { type: 'button', title: 'Wave back' });
button.setAttribute('aria-label', button.title);
car.replaceWith(button);
button.append(car);

/** Drives in from the edge of the window, brakes, and says hi. */
async function arrive() {
  if (!isCalm()) {
    const way = innerWidth;
    const wheelRadius = car.getBoundingClientRect().width * 0.078;
    const trip = { duration: 1500, easing: 'cubic-bezier(.1,.5,.4,1)' };
    visitor.classList.add('driving');
    for (const wheel of car.querySelectorAll('.spin'))
      wheel.animate({ transform: [`rotate(${-way / wheelRadius}rad)`, 'rotate(0)'] }, trip);
    await car.animate({ transform: [`translateX(${way}px)`, 'none'] }, trip).finished;
    visitor.classList.remove('driving');
    swing(car.querySelector('.body'), ['rotate(2.5deg)', 'rotate(-1deg)'], 500);
    pop();
  }
  wave();
}

function pop() {
  if (!isCalm()) bubble.animate({ transform: ['scale(0)', 'scale(1.15)', 'none'] }, 340);
}

function wave() {
  const isBusy = visitor.matches('.driving') || arm.getAnimations().length;
  if (!isBusy) swing(arm, ['rotate(-12deg)', 'rotate(20deg)', 'rotate(-12deg)', 'rotate(20deg)'], 1500);
}

let said = 0;
button.addEventListener('pointerenter', wave);
button.addEventListener('click', () => {
  if (visitor.matches('.driving')) return; // it says hi first
  said = (said + 1) % greetings.length;
  [bubble.lang, bubble.textContent] = greetings[said];
  pop();
  wave();
});

/* ---------- what waits to be seen ---------- */

for (const row of all('#tools .plates'))
  [...row.children].forEach((plate, i) => plate.style.setProperty('--i', i));

whenSeen('.bars li, .meter, .shot, .three li, .job li, #tools .plates, .portrait', 0);
whenSeen('.three svg', 0.6);
whenSeen('.visitor', 0.6, arrive);
