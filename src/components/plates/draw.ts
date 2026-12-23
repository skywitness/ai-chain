// Drawing helpers for the flat illustrations: every function returns an SVG string. Use them inside <svg class="art">
// and set --k (a hue) on the svg or on a <g>; the class letters are explained in docs/ILLUSTRATIONS.md.
// Floor line convention for room pictures: y = 120, a person is about 34 units tall.

/** Rectangle, circle, path, repeat. */
export const r = (x: number, y: number, w: number, h: number, c: string, rx = 0, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"${rx ? ` rx="${rx}"` : ''} class="${c}"${extra ? ' ' + extra : ''}/>`;
export const ci = (x: number, y: number, rad: number, c: string) => `<circle cx="${x}" cy="${y}" r="${rad}" class="${c}"/>`;
export const pa = (d: string, c: string) => `<path d="${d}" class="${c}"/>`;
export const times = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');

export type Look = { top?: string; skin?: 1 | 2 | 3; hair?: 0 | 1 | 2; arm?: 'down' | 'up' | 'out' | 'type'; flip?: boolean };
/** Standing person; (x, y) is the point between the feet. */
export const person = (x: number, y: number, { top = 'a', skin = 1, hair = 0, arm = 'down', flip = false }: Look = {}) => {
  const arms = {
    down: 'M4.6 -21v9',
    up: 'M4 -21l6 -6 1.5 -5',
    out: 'M4 -20.5l6 3 5 -1',
    type: 'M4 -20.5l4 4.5 5 -1',
  }[arm];
  const hairs = [
    'M-5 -29.6a5 5 0 0 1 10 0c-1.6 -1.6 -3.4 -2 -5 -2s-3.600 .4 -5 2z',
    'M-5.300 -24.500v-4.800a5.300 5.300 0 0 1 10.600 0v4.800h-2.200v-4.200h-6.200v4.200z',
    'M-5 -29.600a5 5 0 0 1 10 0c-2 -.8 -8 -.8 -10 0zM-2 -35.600h4v2h-4z',
  ][hair];
  return `<g transform="translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}">
<path d="M-3.600 -12h3.200v12h-3.800zM.4 -12h3.200l.6 12h-3.800z" class="n"/>
<path d="M-5.200 -20.500a3 3 0 0 1 3 -3h4.400a3 3 0 0 1 3 3v9.500h-10.400z" class="${top}"/>
<path d="M-1.400 -25.500h2.800v3h-2.800z" class="k${skin}"/><circle cx="0" cy="-28.800" r="4.300" class="k${skin}"/><path d="${hairs}" class="n"/>
<path d="${arms}" class="sk${skin}"/></g>`;
};
/** Rack cabinet standing on y. */
export const rack = (x: number, y: number, w: number, h: number, rows: number, { body = 'n', face = 'b', led = 'g' } = {}) => {
  const g = (h - 8) / rows;
  return (
    r(x, y - h, w, h, body, 2) +
    times(rows, (i) => r(x + 3, y - h + 4 + i * g, w - 6, g - 2, face, 1) + r(x + 5, y - h + 4 + i * g + (g - 2) / 2 - 0.8, 3 + ((i * 5) % 7), 1.6, led))
  );
};
export const plant = (x: number, y: number) =>
  pa(`M${x - 4} ${y - 8}h8l-1.200 8h-5.600z`, 'p') + pa(`M${x} ${y - 8}c-9 -3 -9 -12 -7 -15c5 2 7 7 7 15zM${x} ${y - 8}c8 -4 9 -10 7 -14c-5 2 -7 7 -7 14zM${x} ${y - 8}c-2 -8 -1 -14 1 -18c3 5 3 11 -1 18z`, 'leaf');

export const wafer = (x: number, y: number, rad: number) => {
  const n = 7, s = (rad * 2) / n; let out = ci(x, y, rad, 'd') + ci(x, y, rad - 2, 'b');
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const cx = x - rad + i * s + s / 2, cy = y - rad + j * s + s / 2;
    if (Math.hypot(cx - x, cy - y) < rad - s * 0.62) out += r(cx - s / 2 + 0.7, cy - s / 2 + 0.7, s - 1.4, s - 1.4, (i * 3 + j * 5) % 9 === 0 ? 'g' : (i + j) % 3 ? 'a' : 'p', 0.6);
  }
  return out;
};
export const hbmStack = (x: number, w: number, layers: number) =>
  times(layers, (i) => r(x, 96 - i * 7.4, w, 5.6, i % 2 ? 'b' : 'a', 1)) + r(x - 2, 103, w + 4, 6, 'd', 1) +
  times(4, (i) => `<path d="M${x + (w / 5) * (i + 1)} 104V${96 - (layers - 1) * 7.4 + 2}" class="flow"/>`);
export const tower = (x: number, s = 1) =>
  `<g transform="translate(${x} 120) scale(${s})">${pa('M-30 0c9 -26 12 -46 8 -72h44c-4 26 -1 46 8 72z', 'c')}${pa('M4 0c6 -26 8 -46 5 -72h13c-4 26 -1 46 8 72z', 'b')}${pa('M-22 -72h44v4h-44.500z', 'p')}${pa('M-27 -9h54.500l2.500 9h-60z', 'd')}</g>`;
export const steam = (x: number, y: number) => `<g class="puff">${ci(x, y, 9, 'fog')}${ci(x + 11, y - 6, 12, 'fog')}${ci(x + 27, y - 9, 9, 'fog')}${ci(x + 38, y - 13, 6, 'fog')}</g>`;
export const pylon = (x: number, h = 78) =>
  pa(`M${x - 11} 120L${x - 3} ${120 - h}h6L${x + 11} 120M${x - 9} ${120 - h * 0.25}L${x + 6} ${120 - h * 0.48}M${x + 9} ${120 - h * 0.25}L${x - 6} ${120 - h * 0.48}M${x - 6} ${120 - h * 0.48}L${x + 4} ${120 - h * 0.72}M${x + 6} ${120 - h * 0.48}L${x - 4} ${120 - h * 0.72}M${x - 17} ${120 - h * 0.72}h34M${x - 14} ${120 - h * 0.9}h28`, 'sn');
export const turbine = (x: number, h: number, delay: number) =>
  pa(`M${x - 1.6} 120l.8 -${h}h1.600l.8 ${h}z`, 'p') +
  `<g class="spin" style="transform-origin:${x}px ${120 - h}px;animation-delay:-${delay}s">${times(3, (i) => `<path d="M${x} ${120 - h}c3 -8 2.500 -20 0 -29c-2.200 9 -2.600 20 0 29z" class="p" transform="rotate(${i * 120} ${x} ${120 - h})"/>`)}</g>${ci(x, 120 - h, 2.4, 'n')}`;
export const solar = (x: number) => `<g>${pa(`M${x} 96l28 -14l5 6l-28 14z`, 'a')}${pa(`M${x + 9} 91.500l5 6M${x + 18} 87l5 6M${x + 2.500} 99l28 -14`, 'sp')}${pa(`M${x + 16} 97v23`, 'sn')}</g>`;
export const cyl = (x: number, y: number, c: string) => pa(`M${x} ${y}v14a15 5 0 0 0 30 0v-14z`, c) + `<ellipse cx="${x + 15}" cy="${y}" rx="15" ry="5" class="p"/>`;
export const bubble = (x: number, y: number, w: number, h: number, c: string, dir: 1 | -1 = 1) =>
  r(x, y, w, h, c, 5) + pa(dir > 0 ? `M${x + 8} ${y + h - 1}v7l8 -7z` : `M${x + w - 8} ${y + h - 1}v7l-8 -7z`, c);
