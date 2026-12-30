// The test hall: a car that drives into a wall, bugs that fall out of it, jars that catch them,
// and a black box that records how fast the car was.

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const hero = document.querySelector('.hero');
const track = document.querySelector('.track');
const wall = document.querySelector('.barrier');
const car = document.querySelector('#car');
const floor = document.querySelector('#fallen');
const drawing = (id) => document.querySelector(id).content.cloneNode(true);

const FALL = 'cubic-bezier(.6,0,.9,.6)';
const RISE = 'cubic-bezier(.2,.7,.4,1)';

/** True for visitors who ask their system for less motion. The scene then jumps from state to state. */
export const isCalm = () => calm.matches;

/* ---------- driving ---------- */

let position = 0; // how far the car has driven, in px
const RACE = 1150; // how many ms it needs to the wall

const distanceToWall = () => wall.offsetLeft - car.offsetLeft - car.offsetWidth * 0.985;

function park(x) {
  position = x;
  car.style.transform = `translateX(${x}px)`;
}

async function drive(x, duration, easing) {
  if (!isCalm()) {
    const wheelRadius = car.offsetWidth * 0.078;
    const turn = `rotate(${(x - position) / wheelRadius}rad)`;
    for (const wheel of car.querySelectorAll('.spin')) {
      wheel.animate({ transform: ['rotate(0)', turn] }, { duration, easing });
    }
    const move = [`translateX(${position}px)`, `translateX(${x}px)`];
    const trip = car.animate({ transform: move }, { duration, easing });
    record(trip);
    await trip.finished;
  }
  park(x);
}

export const driveToWall = () => drive(distanceToWall(), RACE, 'cubic-bezier(.6,.04,.9,.5)');

export async function driveBack() {
  car.classList.remove('crashed', 'happy');
  hero.classList.remove('hurt');
  if (position) await drive(0, 700, 'cubic-bezier(.5,0,.4,1)');
}

/** The hall can change size while the car stands at the wall. */
export const stayAtWall = () => position && park(distanceToWall());

/* ---------- the black box ---------- */

const CAR = 2; // metres: one large square on the wall behind it is 1 m
const recorder = document.querySelector('.recorder .glow + svg');
const [area, curve, dots, stop] = recorder.querySelectorAll('path');
const [zero, end] = recorder.querySelectorAll('text');
const note = document.querySelector('#ride');

// Places and speeds go from 0 to 1, so they still fit when the window changes its size. Place 1 is the wall.
// Speed 1 is 5 times the average speed of a race: that is how fast the car gets.
let race = [[0, 0]]; // the place and the speed in every frame
let speed = 0; // now

/** Looks at the car in every frame until it stands still. On the way back, the tape is rewound. */
function record(trip) {
  const isRace = position === 0;
  const looks = [[0, isRace ? 0 : 1]]; // when and where
  if (isRace) race = [[0, 0]];
  note.textContent = isRace ? 'Recording' : 'Going back to the start';

  requestAnimationFrame(function look() {
    const isOver = trip.playState !== 'running';
    const { localTime: ms, progress } = trip.effect.getComputedTiming(); // the time and the place at the same moment
    const done = progress ?? 1; // there is no progress after the end
    const place = isRace ? done : 1 - done;
    const before = looks.findLast(([then]) => ms - then >= 24); // browsers round their clocks: a shorter time says little
    looks.push([ms, place]);
    if (before) {
      speed = ((Math.abs(place - before[1]) / (ms - before[0])) * RACE) / 5;
      if (isRace) race.push([place, speed]);
      else race = race.filter(([passed]) => passed <= place);
      if (place === 0) speed = 0; // back at the start, the car stands still
      drawRace();
    }
    if (!isOver) requestAnimationFrame(look);
    else if (isRace)
      note.textContent = `at the wall, measured in ${race.length - 1} frames. The car is 2 m long.`;
  });
}

/** Draws each speed right under the place where the bumper was at that moment. */
function drawRace() {
  const way = distanceToWall();
  const start = wall.offsetLeft - way;
  const metres = (Math.abs(way) / car.offsetWidth) * CAR;
  const bottom = recorder.getBoundingClientRect().height;
  const points = race.map(([place, fast]) => [start + place * way, bottom * (1 - fast)]);
  const apart = []; // on a phone, a dot for every frame would hide the curve
  for (const [x, y] of points) {
    const [lastX, lastY] = apart.at(-1) ?? [-99, 0];
    if (Math.hypot(x - lastX, y - lastY) >= 7) apart.push([x, y]);
  }
  const path = (list, between) => list.map((point) => point.map((it) => it.toFixed(1))).join(between);
  const line = path(points, 'L');
  const hasHit = race.at(-1)[0] > 0.99;
  curve.setAttribute('d', `M${line}`);
  area.setAttribute('d', `M${line}V${bottom}H${start}`);
  dots.setAttribute('d', `M${path(apart, 'h0M')}h0`);
  stop.setAttribute('d', hasHit ? `M${path(points.slice(-1))}V${bottom}` : '');

  const kmh = Math.round(speed * 5 * (metres / RACE) * 3600);
  for (const text of document.querySelectorAll('.speed')) text.textContent = kmh;
  end.textContent = `${metres.toFixed(1)} m`;
  zero.style.display = way < 60 ? 'none' : ''; // on a small phone there is no room for both
  zero.setAttribute('x', start);
  end.setAttribute('x', wall.offsetLeft);
  for (const text of [zero, end]) text.setAttribute('y', bottom + 20);
}

const follow = new ResizeObserver(() => {
  // The lines on the wall and in the black box are counted from 0 m.
  const edge = track.getBoundingClientRect().left - hero.getBoundingClientRect().left;
  document.body.style.setProperty('--zero', `${edge + wall.offsetLeft - distanceToWall()}px`);
  drawRace();
});
follow.observe(hero); // as wide as the window
follow.observe(recorder);

/* ---------- the hit ---------- */

export function swing(element, transforms, duration) {
  if (!isCalm())
    element.animate({ transform: ['none', ...transforms, 'none'] }, { duration, easing: 'ease-out' });
}

/** Something is wrong: airbag, crack in the screen, letters falling off my name. */
export function crash() {
  car.classList.add('crashed');
  hero.classList.add('hurt');
  swing(car.querySelector('.body'), ['rotate(7deg) scaleX(.9)', 'rotate(-1.5deg) scaleX(1.02)'], 620);
  swing(car.querySelector('.dummy'), ['rotate(24deg)', 'rotate(14deg)', 'rotate(-4deg)'], 900);
  swing(car.querySelector('.head'), ['rotate(26deg)', 'rotate(16deg)', 'rotate(-8deg)'], 950);
  swing(track.querySelector('.look'), ['rotate(-13deg)', 'rotate(8deg)'], 1300);
  // Shakes everything in the hall. Shaking the hall itself would make the page wider than the window.
  for (const part of hero.children)
    swing(part, ['translate(6px,-3px)', 'translate(-5px,3px)', 'translate(3px,-1px)'], 260);
}

/** All is well: a small bump, a thumbs-up, and a nod from the colleague with the clipboard. */
export function bump() {
  car.classList.add('happy');
  swing(car.querySelector('.body'), ['rotate(2deg) scaleX(.96)', 'rotate(-.6deg) scaleX(1.01)'], 420);
  swing(car.querySelector('.dummy'), ['rotate(7deg)'], 420);
  swing(car.querySelector('.head'), ['rotate(10deg)'], 480);
  swing(track.querySelector('.look'), ['rotate(9deg)', 'none', 'rotate(9deg)'], 1000);
}

/* ---------- the bugs ---------- */

/** Behind the car if there is room for all of them. On the smallest phones, some land in front of it. */
function landingPlaces(count, size) {
  const step = Math.min(size * 1.15, position / count);
  const behindCar = (i, gap) => position - size * 1.05 - i * gap;
  if (step > size / 2) return Array.from({ length: count }, (_, i) => behindCar(i, step));

  const spaces = Math.max(0, Math.floor((position + size) / (size * 1.15)));
  return Array.from({ length: count }, (_, i) =>
    i < spaces ? behindCar(i, size * 1.15) : position + size * (0.6 + (i - spaces) * 1.25),
  );
}

export function dropBugs(count) {
  const size = car.offsetWidth * 0.13;
  const height = car.offsetWidth * 0.5;
  const exit = car.offsetLeft + position + size * 0.6; // where the bugs jump out
  const places = landingPlaces(count, size);

  for (let i = 0; i < count; i += 1) {
    const x = car.offsetLeft + places[i];
    const spin = i % 2 ? 1 : -1;
    const lie = 180 + [0, -24, 15, -10, 28][i % 5]; // every bug lands in its own way
    const last = lie + (spin > 0 ? 360 : -720);
    const bug = document.createElement('div');
    bug.className = 'bug';
    // Measured from the wall's side, so that it stays with the car when the hall changes size.
    bug.style.right = `${track.clientWidth - x - size}px`;
    bug.style.transform = `rotate(${lie}deg)`;
    bug.append(drawing('#bug'));
    floor.append(bug);
    if (isCalm()) continue;

    const jump = height * (1.35 + i * 0.08);
    bug.animate(
      [
        { transform: `translate(${exit - x}px, ${-height}px) rotate(0)`, easing: RISE },
        {
          transform: `translate(${(exit - x) / 2}px, ${-jump}px) rotate(${spin * 200}deg)`,
          offset: 0.36,
          easing: FALL,
        },
        { transform: `translate(0, 0) rotate(${last - spin * 20}deg)`, offset: 0.76, easing: RISE },
        {
          transform: `translate(0, ${-size / 2}px) rotate(${last - spin * 10}deg)`,
          offset: 0.88,
          easing: FALL,
        },
        { transform: `translate(0, 0) rotate(${last}deg)` },
      ],
      { duration: 950 + i * 90, delay: i * 80, fill: 'backwards' },
    );
  }
}

async function catchBug(bug, i) {
  const size = car.offsetWidth * 0.24;
  const up = `translateY(${-hero.offsetHeight}px)`;
  const jar = document.createElement('div');
  jar.className = 'jar';
  jar.style.left = `${bug.offsetLeft + bug.offsetWidth / 2 - size / 2}px`;
  jar.append(drawing('#jar'));
  floor.append(jar);

  await jar.animate({ transform: [up, 'none'] }, { duration: 330, delay: i * 70, easing: FALL, fill: 'both' })
    .finished;
  const lift = { duration: 420, delay: 160, easing: FALL, fill: 'both' };
  const lie = bug.style.transform;
  bug.animate({ transform: [lie, `${up} ${lie}`] }, lift);
  await jar.animate({ transform: ['none', up] }, lift).finished;
}

export async function catchBugs() {
  if (!isCalm()) await Promise.all([...floor.children].map(catchBug));
  floor.replaceChildren();
}
