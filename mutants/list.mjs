// Small mistakes that a visitor would notice, sorted by the test that has to notice them first.
// Each one: what goes wrong, in which file, the right code, and the wrong code.
export const mutants = {
  /* ---------- crash-test.spec.ts ---------- */
  'a healthy page passes its own crash test': [
    [
      'airbag and falling letters on a healthy page',
      'app.js',
      'if (failures.length) crash();\n  else bump();',
      'if (failures.length) bump();\n  else crash();',
    ],
    [
      'the lamp never turns green or red',
      'app.js',
      "  $('.track').className = `wrap track is-${state}`;\n",
      '',
    ],
    [
      'my name in big letters is gone',
      'style.css',
      'h1 svg {\n  height: auto;',
      'h1 svg {\n  display: none;',
    ],
    [
      'the page takes Chrome for Safari',
      'app.js',
      "[/Chrome|CriOS/, 'Chrome']",
      "[/Chrome|CriOS/, 'Safari']",
    ],
    ['the dial stays grey', 'app.js', "piece.setAttribute('class', status);", ''],
    [
      'the lamps stay dark after the test',
      'style.css',
      ":is([data-run='running'], [data-run='changed']) :is(",
      '[data-run] :is(',
    ],
  ],
  'catches it when you fade some text': [
    ['the contrast check ignores faded text', 'contrast.js', 'alpha * opacityOf(element)', 'alpha'],
    [
      'the bug stays after the repair',
      'bugs.js',
      "contrast: (broken) => page.classList.toggle('bug-contrast', broken)",
      "contrast: () => page.classList.add('bug-contrast')",
    ],
  ],
  'catches it when you push the page off the screen': [
    ['the width check always passes', 'checks.js', 'expect(scrollWidth <= clientWidth, {', 'expect(true, {'],
  ],
  'catches it when you mix up my dates': [
    [
      'the frame around the car stays green after a crash',
      'style.css',
      '.is-failed .hud {\n  color: #d42b22;',
      '.is-failed .hud {\n  color: #0b7a40;',
    ],
    ['a repaired check keeps its red box', 'app.js', "  row.querySelector('.fault')?.remove();\n", ''],
    ['a failed check does not say what it expected', 'app.js', "element('b', {}, 'Expected '), wanted", ''],
    ['screen readers hear “Passed” for a failed check', 'app.js', "failed: 'Failed:'", "failed: 'Passed:'"],
    ['“Show me the bug” stays on a healthy page', 'app.js', 'hidden = !culprit;', 'hidden = false;'],
  ],
  '“The headings make sense” can fail': [
    [
      'the headings check always passes',
      'checks.js',
      'expect(level > 1 && level <= above + 1, {',
      'expect(true, {',
    ],
  ],
  '“Every link leads somewhere” can fail': [
    [
      'the link check likes every address',
      'checks.js',
      "link.protocol === 'https:' || link.origin === location.origin",
      'true',
    ],
  ],
  '“All text is easy to read” can fail': [
    ['the contrast check is too kind to small text', 'checks.js', 'isLarge(text) ? 3 : 4.5', '3'],
  ],
  '“It works without a mouse” can fail': [
    [
      'the keyboard check always passes',
      'checks.js',
      'control.tabIndex >= 0 && nameOf(control).length > 1',
      'true',
    ],
  ],
  '“Buttons are big enough for a thumb” can fail': [
    ['the thumb check always passes', 'checks.js', 'expect(size >= 24, {', 'expect(size >= 0, {'],
  ],
  '“My dates add up” can fail': [
    [
      'the date check allows two jobs at once',
      'checks.js',
      'start <= end && end <= nextStart',
      'start <= end',
    ],
  ],
  '“The page is lightweight” can fail': [
    ['the limit is 500 MB, not 500 KB', 'checks.js', 'bytes <= 500_000,', 'bytes <= 500_000_000,'],
  ],
  'promises no repair for a bug that no switch made': [
    ['“Fix it” next to a bug that the page can’t repair', 'app.js', '!testButton.dataset.fix || ', ''],
    ['“Fix it” in the hall for such a bug', 'app.js', 'isBroken() && found > 0', 'found > 0'],
  ],
  '“My Mac app can be downloaded” can fail': [
    [
      'the release check takes any file for a download',
      'checks.js',
      "release.assets.find(({ name }) => name.endsWith('.dmg'))",
      'release.assets[0]',
    ],
  ],
  'catches five bugs at once': [
    ['the sign says 1 bug when there are 5', 'app.js', '`${failed} bugs found`', "'1 bug found'"],
    [
      '“Show me the first bug” shows the last one',
      'app.js',
      'failures.find((failure)',
      'failures.findLast((failure)',
    ],
    [
      '“Show me” in the list does nothing',
      'app.js',
      "button.addEventListener('click', () => point(culprit));",
      '',
    ],
    [
      'the crash happens out of sight',
      'app.js',
      "    $('.scene').scrollIntoView({ block: 'nearest' }); //",
      '    //',
    ],
  ],
  'catches them at 320 × 568 px too': [
    [
      'bugs land outside the window of a small phone',
      'scene.js',
      'i < spaces ? behindCar(i, size * 1.15) : position + size * (0.6 + (i - spaces) * 1.25)',
      'behindCar(i, size * 1.15)',
    ],
  ],
  'a link with a bug goes to the car by itself': [
    [
      'a link with a bug stays at the top',
      'app.js',
      'if (wanted.length && !location.hash && !scrollY)',
      'if (false)',
    ],
  ],
  'one click hides a bug, finds it and shows where it is': [
    [
      '“Hide a bug” only moves the switch',
      'app.js',
      '  input.checked = true;\n  flip(input);\n',
      '  input.checked = true;\n',
    ],
    [
      'the button under my name does not repair',
      'app.js',
      'if (hideButton.dataset.fix) fixBugs();\n  else if',
      'if',
    ],
    [
      'that button has the wrong label',
      'app.js',
      'hideButton.textContent = canFix ? fix : test',
      'hideButton.textContent = test',
    ],
    ['the red box stays after the repair', 'app.js', 'box.hidden = againButton.hidden = true;', ''],
    ['the black box is out of sight', 'style.css', 'scroll-margin-bottom: 177px;', ''],
  ],
  'runs one test, not two, for a visitor who is faster': [
    [
      'the first test starts although one is running',
      'app.js',
      'if (!page.dataset.run) crashTest',
      'crashTest',
    ],
  ],
  'a double click on #go starts one test': [
    [
      'a double click starts two tests',
      'app.js',
      'event.preventDefault();\n  if (running) return;',
      'event.preventDefault();',
    ],
  ],
  'a double click on #hide starts one test': [
    [
      'a double click under my name starts two tests',
      'app.js',
      "hideButton.addEventListener('click', () => {\n  if (running) return;",
      "hideButton.addEventListener('click', () => {",
    ],
  ],
  'offers no old results while the next test runs': [
    [
      'old “Show me” buttons stay during the next test',
      'app.js',
      'setRunning(true);\n  forgetResults();',
      'setRunning(true);',
    ],
    [
      'the dial shows the last score during the next test',
      'app.js',
      "  $('#score').textContent = '–';\n",
      '',
    ],
  ],
  'forgets the last result as soon as something changes': [
    ['old results stay after a change', 'app.js', 'nameButtons(0);\n  forgetResults();', 'nameButtons(0);'],
    ['a screen reader still hears the old results', 'app.js', "mark.ariaLabel = 'Not run yet';", ''],
    [
      '“Mix up my dates” changes nothing that anyone can see',
      'bugs.js',
      '({ dateTime, textContent }) => ({ dateTime, textContent })',
      '({ dateTime }) => ({ dateTime })',
    ],
  ],
  'counts a bug that is hidden while GitHub takes its time': [
    ['the car does not wait for GitHub', 'app.js', '  await askGitHub(); //', '  //'],
  ],
  'every check shows the code that ran': [
    ['the rows open without code', 'app.js', "element('code', {}, sourceOf(run))", "element('code')"],
    [
      'the code is there, but nobody can see it',
      'style.css',
      'pre code {\n',
      'pre code {\n  display: none;\n',
    ],
  ],

  /* ---------- show-me.spec.ts ---------- */
  'shows where it is when you fade some text': [
    ['the label hides the end of a heading', 'style.css', '  max-width: 65ch;', '  max-width: 60ch;'],
    [
      'the red box is a flat line',
      'app.js',
      'box.style.height = `${height + 16}px`',
      "box.style.height = '16px'",
    ],
  ],
  'shows where it is when you break a link': [
    ['the label is cut off at the top of the window', 'app.js', "box.classList.toggle('below', y < 44);", ''],
  ],
  'shows where it is when you remove a picture': [
    ['the red box stays behind when the page moves', 'app.js', '.observe(document.body)', ''],
    ['the red box is a small square', 'app.js', 'Math.min(width + 16, page.clientWidth - x - 8)', '16'],
  ],
  'shows where it is when you push the page off the screen': [
    ['the red box is cut off if the page was moved sideways', 'app.js', 'left + scrollX - 8', 'left - 8'],
    ['the page stays moved sideways', 'app.js', 'left: 0,', 'left: scrollX,'],
    ['the red box is around the last word of a long row', 'checks.js', 'things.find(', 'things.findLast('],
  ],
  'shows where it is when you mix up my dates': [
    [
      'the red box covers the job title',
      'style.css',
      '.when {\n  margin-top: 10px;',
      '.when {\n  margin-top: 0;',
    ],
    ['the red box starts at the edge of the window', 'app.js', 'Math.max(left + scrollX - 8, 4)', '4'],
    ['the red box is 10 px too low', 'app.js', 'top + scrollY - 8;', 'top + scrollY + 2;'],
  ],
  'leads straight back from the bug to the next test': [
    [
      'there is no way back from the red box',
      'app.js',
      '!testButton.dataset.fix || ',
      'testButton.dataset.fix || ',
    ],
    [
      'the jar comes down before the car is in sight',
      'app.js',
      '    await Promise.race([carInSight(),',
      '    void ([carInSight(),',
    ],
  ],

  /* ---------- page.spec.ts ---------- */
  'has no accessibility problems in light mode': [
    ['the page does not say its language', 'index.html', '<html lang="en">', '<html>'],
    ['the code in the rows is too dark', 'style.css', 'color: #e9ebec;', 'color: #4a4f57;'],
    [
      'text in the control room is too dark',
      'style.css',
      '.control p {\n  color: #c9cdd0;',
      '.control p {\n  color: #7f848c;',
    ],
  ],
  'has no accessibility problems in dark mode': [
    ['grey text is too dark in dark mode', 'style.css', 'light-dark(#565b61, #b3b8bd)', '#565b61'],
  ],
  'fits every screen from a small phone to a big monitor': [
    [
      'the projects are too wide for a tablet',
      'style.css',
      'grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);',
      'grid-template-columns: minmax(520px, 7fr) minmax(360px, 5fr);',
    ],
  ],
  'keeps still while pictures load': [
    ['a picture is missing', 'index.html', 'src="img/riffle.webp"', 'src="img/rifle.webp"'],
    [
      'the page jumps when a picture arrives',
      'index.html',
      'src="img/riffle.webp" width="1280" height="800"',
      'src="img/riffle.webp"',
    ],
  ],
  'stays where a link leads': [
    [
      'the first test does not wait for the car',
      'app.js',
      'if (changes.at(-1).intersectionRatio < 0.4) return;',
      '',
    ],
  ],
  'keeps the car at the wall when the window changes size': [
    ['the car stops far from the wall', 'scene.js', 'car.offsetWidth * 0.985', 'car.offsetWidth * 1.3'],
    [
      'the car does not go back before the next test',
      'scene.js',
      'if (position) await drive(0,',
      'if (false) await drive(0,',
    ],
    ['the car stands wrong if the window changes on the way', 'app.js', '  stayAtWall(); //', '  //'],
    [
      'the black box is wrong if the window changes on the way',
      'scene.js',
      'const done = progress ?? 1;',
      'const done = new DOMMatrix(getComputedStyle(car).transform).e / distanceToWall();',
    ],
    ['nothing moves for anyone', 'scene.js', 'isCalm = () => calm.matches', 'isCalm = () => true'],
  ],
  'draws how fast the car was, right under the road': [
    ['the curve is not under the car', 'scene.js', '[start + place * way,', '[place * way,'],
    ['the car is 1000 times too fast', 'scene.js', '(metres / RACE) * 3600', '(metres / RACE) * 3_600_000'],
    ['the curve stays behind when the window changes', 'scene.js', '  drawRace();\n});', '});'],
    [
      'the lines are counted from the edge of the window',
      'scene.js',
      "document.body.style.setProperty('--zero',",
      "document.body.style.setProperty('--edge',",
    ],
    [
      'the black box is at the wall while the car drives',
      'scene.js',
      "note.textContent = isRace ? 'Recording' : 'Going back to the start';",
      '',
    ],
    [
      'in a very narrow window, the race is taken for the way back',
      'scene.js',
      'const isRace = position === 0;',
      'const isRace = position < distanceToWall();',
    ],
  ],
  'switches and page still agree after a visit to another page': [
    ['switches come back switched on, but the page is healthy', 'index.html', ' autocomplete="off"', ''],
  ],
  'shows the same dates that it checks': [
    ['a job shows the wrong year', 'index.html', '>June 2019</time>', '>June 2018</time>'],
  ],
  'draws each bar as short as its number says': [
    ['a bar shows the opposite of its number', 'index.html', '--left:10%', '--left:90%'],
  ],
  'counts up to the number that a screen reader hears': [
    ['a drum shows the wrong digit', 'index.html', '--n:4;--from:1', '--n:5;--from:1'],
    ['the drums stop between two digits', 'style.css', '(10 + var(--n)) * -5%', '(10 + var(--n)) * -4.9%'],
    ['the drums never turn', 'life.js', "'.bars li, .meter, .shot,", "'.bars li, .shot,"],
    ['the drums jump to the number', 'style.css', '@keyframes count {', '@keyframes never {'],
  ],
  'scans each project picture when it comes into view': [
    ['the scanner never starts', 'life.js', "'.bars li, .meter, .shot,", "'.bars li, .meter,"],
  ],
  'plays the picture of each skill, and again when somebody asks': [
    ['the pictures of the skills never play', 'life.js', "whenSeen('.three svg', 0.6);", ''],
    ['they play only once', 'life.js', "  picture.classList.remove('seen');\n", ''],
    [
      'the bug in the jar kicks for ever',
      'style.css',
      'wiggle 0.12s 24 alternate',
      'wiggle 0.12s infinite alternate',
    ],
  ],
  'stamps the plates and lights up the lists when they come into view': [
    ['the plates are just there', 'life.js', ', #tools .plates', ''],
  ],
  'sends a visitor who says hi, in another language after every click': [
    ['the visitor never comes', 'life.js', "whenSeen('.visitor', 0.6, arrive);", ''],
    [
      'the page is wider while the visitor comes',
      'style.css',
      '  overflow: clip; /* the car comes',
      '  /* the car comes',
    ],
    [
      'the visitor has done its waving before it arrives',
      'life.js',
      "const isBusy = visitor.matches('.driving') || ",
      'const isBusy = ',
    ],
    ['the visitor says the same after every click', 'life.js', '(said + 1) % greetings.length', 'said'],
    [
      'a screen reader reads every greeting as English',
      'life.js',
      '[bubble.lang, bubble.textContent] = greetings[said];',
      '[, bubble.textContent] = greetings[said];',
    ],
  ],
  'lists every tool that a project names': [
    ['a tool from a project is missing in the list', 'index.html', '>Kotlin</a>', '>Cobol</a>'],
  ],
  'leads from a tool to a project that names it': [
    ['a tool leads to the wrong project', 'index.html', '<a href="#riffle">Swift', '<a href="#pulse">Swift'],
  ],
  'can be read in high contrast': [
    [
      'the metres are light grey on white',
      'style.css',
      '    fill: CanvasText;\n    color: CanvasText;\n',
      '',
    ],
  ],
  'has no bugs on paper': [
    [
      'the printed page has the bugs in it',
      'app.js',
      "addEventListener('beforeprint',",
      "addEventListener('never',",
    ],
  ],
  'can be read without JavaScript': [
    [
      'dead buttons without JavaScript',
      'style.css',
      '@media (scripting: none) {',
      '@media (scripting: never) {',
    ],
    [
      'half of the pictures is missing without JavaScript',
      'style.css',
      '.alive .three svg:not(.seen)',
      '.three svg:not(.seen)',
    ],
  ],
  'stands still for people who ask for less motion': [
    [
      'the car still drives',
      'scene.js',
      'async function drive(x, duration, easing) {\n  if (!isCalm()) {',
      'async function drive(x, duration, easing) {\n  if (true) {',
    ],
    [
      'the visitor still drives',
      'life.js',
      'async function arrive() {\n  if (!isCalm()) {',
      'async function arrive() {\n  if (true) {',
    ],
    ['the jars still come down', 'scene.js', 'if (!isCalm()) await Promise.all(', 'await Promise.all('],
    [
      'a black box with nothing in it',
      'style.css',
      '  .recorder,\n  .hud b {\n    display: none; /* the car does not drive',
      '  .hud b {\n    display: none; /* the car does not drive',
    ],
    ['the page still glides', 'app.js', "behavior: isCalm() ? 'instant' : 'smooth'", "behavior: 'smooth'"],
    [
      'the styles still move',
      'style.css',
      '    animation: none !important;\n    transition: none !important;\n',
      '',
    ],
  ],
  'still passes when GitHub does not answer': [
    [
      'no answer from GitHub, and the car waits for ever',
      'checks.js',
      'setTimeout(resolve, 3000)',
      'setTimeout(resolve, 3_000_000)',
    ],
  ],
  'still passes when GitHub has had too many questions': [
    [
      'the page calls a busy GitHub a bug',
      'checks.js',
      'response.ok ? response.json() : undefined',
      'response.json()',
    ],
    [
      'the dial counts a check that did not run',
      'app.js',
      '${results.length - skipped} pass',
      '${results.length} pass',
    ],
  ],
  'works with a keyboard alone': [
    [
      'nobody can see where the keyboard is',
      'style.css',
      'outline: 3px solid var(--focus, var(--text));',
      'outline: 0;',
    ],
    [
      'the keyboard gets lost when a test starts',
      'app.js',
      'testButton.ariaDisabled = hideButton.ariaDisabled = String(value);',
      'testButton.disabled = hideButton.disabled = value;',
    ],
    ['the keyboard does not go to the bug', 'app.js', 'culprit.focus({ preventScroll: true });', ''],
    ['the way back is far away for the keyboard', 'app.js', '  culprit.after(againButton); //', '  //'],
  ],
  'keeps my phone number and email private': [
    ['a phone number on the page', 'index.html', '<h2>Say hi</h2>', '<h2>Say hi</h2><p>+91 98765 43210</p>'],
  ],
  'has no errors in the console': [
    ['the browser may not load my photo', 'index.html', ' https://avatars.githubusercontent.com;', ';'],
  ],
  'shows a picture when somebody shares the link': [
    [
      'a shared link has no picture',
      'index.html',
      'https://khlq29.github.io/img/share.png',
      'https://khlq29.github.io/img/shared.png',
    ],
  ],
  'has a friendly page for dead links': [
    ['the page for dead links has no style', '404.html', 'href="/style.css"', 'href="/styles.css"'],
    [
      'its button leads to another dead link',
      '404.html',
      'class="button" href="/"',
      'class="button" href="/index"',
    ],
  ],
};
