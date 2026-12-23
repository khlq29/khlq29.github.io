// How easy is this text to read? The formula is from WCAG 2.2:
// https://www.w3.org/TR/WCAG22/#dfn-contrast-ratio

function parse(color) {
  const [red, green, blue, alpha = 1] = color.match(/[\d.]+/g).map(Number);
  return { channels: [red, green, blue], alpha };
}

function luminance(channels) {
  const [red, green, blue] = channels
    .map((value) => value / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The colour behind an element: the nearest background that isn't see-through. */
function colorBehind(element) {
  for (let parent = element; parent; parent = parent.parentElement) {
    const { channels, alpha } = parse(getComputedStyle(parent).backgroundColor);
    if (alpha === 1) return channels;
  }
  return [255, 255, 255];
}

/** An element fades with everything it is in. */
function opacityOf(element) {
  let opacity = 1;
  for (let parent = element; parent; parent = parent.parentElement)
    opacity *= getComputedStyle(parent).opacity;
  return opacity;
}

/** From 1 (invisible) to 21 (black on white), rounded down. */
export function contrastOf(element) {
  const behind = colorBehind(element);
  const { channels, alpha } = parse(getComputedStyle(element).color);
  const strength = alpha * opacityOf(element);
  const text = channels.map((value, i) => value * strength + behind[i] * (1 - strength));
  const [dark, light] = [luminance(text), luminance(behind)].sort((a, b) => a - b);
  return Math.floor(((light + 0.05) / (dark + 0.05)) * 10) / 10;
}

/** Large text may have less contrast. */
export function isLarge(element) {
  const { fontSize, fontWeight } = getComputedStyle(element);
  const size = parseFloat(fontSize);
  return size >= 24 || (size >= 18.66 && fontWeight >= 700);
}
