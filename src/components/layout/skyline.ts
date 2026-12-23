// The skyline above the footer: the whole supply chain in one street, power plant to living room, with the building of the
// home page in the middle. Same drawing vocabulary as docs/ILLUSTRATIONS.md. viewBox 1600 × 150.5, floor line y = 150.
import { ci, pa, person, plant, pylon, r, solar, steam, times, tower, turbine } from '../plates/draw';

/** Drawings that stand on y = 120, scaled and moved to x on the street. */
const on = (x: number, s: number, body: string) => `<g transform="translate(${x} ${150 - 120 * s}) scale(${s})">${body}</g>`;
const windows = (x: number, y: number, cols: number, rows: number, dx: number, dy: number, w: number, h: number, seed: number) =>
  times(rows, (i) => times(cols, (j) => r(x + j * dx, y + i * dy, w, h, (i * 3 + j * 5 + seed) % 4 ? 'c' : 'g', 0.5)));

const FLOORS: Array<[string, number]> = [['applications', 2], ['cloud-models', 3], ['systems', 3], ['silicon', 5], ['foundation', 1]];
/** The cut-away building: five floors in the layer hues, rooms as in LAYERS, riser on the right. */
const building = (x: number, w: number, fh: number) => {
  const top = 150 - fh * 5 - 5;
  return (
    r(x, top, w, fh * 5 + 5, 'n', 2) +
    FLOORS.map(([l, n], i) => {
      const iw = (w - 18) / n;
      const y = top + 4 + i * fh;
      return `<g style="--k: var(--hue-${l})">${times(n, (j) => r(x + 4 + j * iw, y, iw - 2.5, fh - 4, 'c') + r(x + 4 + j * iw + iw * 0.16, y + fh * 0.34, iw * 0.24, fh * 0.66 - 4, 'a') + r(x + 4 + j * iw + iw * 0.5, y + fh * 0.18, iw * 0.2, fh * 0.82 - 4, 'b'))}</g>`;
    }).join('') +
    pa(`M${x + w - 8} 146V${top + 4}`, 'flow')
  );
};
const tree = (x: number, h: number) => r(x - 1.5, 150 - h * 0.45, 3, h * 0.45, 'n') + `<ellipse cx="${x}" cy="${150 - h * 0.68}" rx="${h * 0.26}" ry="${h * 0.36}" class="leaf"/>`;

const fab =
  r(424, 92, 196, 58, 'b', 2) + times(4, (i) => pa(`M${424 + i * 34} 92V78l34 14z`, 'd')) + r(424, 118, 196, 5, 'a') + times(8, (i) => r(434 + i * 16, 102, 10, 9, i % 3 ? 'c' : 'g', 0.6)) + r(566, 70, 54, 80, 'd', 2) + ci(593, 94, 17, 'c') + times(3, (i) => times(3, (j) => r(583.5 + i * 7, 84.5 + j * 7, 5.4, 5.4, (i + j) % 2 ? 'a' : 'b', 0.5))) + r(584, 126, 18, 24, 'n', 1) + r(436, 130, 22, 20, 'n', 1);
const datacenter =
  r(884, 86, 190, 64, 'a', 2) + r(884, 86, 190, 6, 'd', 1) + times(9, (i) => r(892 + i * 20, 98, 14, 44, 'n', 1) + times(5, (j) => r(894 + i * 20, 102 + j * 8, 10, 2.4, (i + j) % 4 ? 'b' : 'g', 0.5))) +
  times(4, (i) => r(894 + i * 44, 70, 32, 16, 'p', 1.5) + ci(910 + i * 44, 78, 5.5, 'c') + ci(910 + i * 44, 78, 1.8, 'n'));
const city =
  r(1148, 62, 46, 88, 'b', 2) + windows(1155, 70, 3, 6, 12, 12, 8, 7, 0) + r(1200, 34, 54, 116, 'd', 2) + windows(1208, 43, 4, 8, 11, 12, 7, 7, 1) + r(1226, 20, 2, 14, 'n') + ci(1227, 19, 2.6, 'g') + r(1260, 78, 60, 72, 'a', 2) + windows(1268, 87, 4, 4, 12.6, 13, 8, 7, 2) +
  r(1162, 136, 14, 14, 'n', 1) + r(1219, 134, 16, 16, 'n', 1) + r(1282, 136, 16, 14, 'n', 1);
const home =
  pa('M1454 104l36 -26l36 26z', 'd') + r(1460, 104, 60, 46, 'p') + r(1468, 112, 18, 16, 'n', 1) + r(1470, 114, 14, 12, 'g', 0.5) + r(1496, 122, 14, 28, 'a', 1) + r(1508, 82, 7, 14, 'd');
const car = pa('M1352 140v-9c0 -4 3 -6 8 -7l11 -2l10 -9c2 -2 4 -2 7 -2h16c4 0 6 1 8 4l6 8l9 2c3 1 4 3 4 6v9z', 'a') + pa('M1378 122l7 -7h8v7zM1397 115h7c2 0 4 1 5 3l3 4h-15z', 'night') + ci(1368, 142, 7, 'n') + ci(1368, 142, 3, 'm') + ci(1416, 142, 7, 'n') + ci(1416, 142, 3, 'm') + r(1388, 107, 12, 4, 'n', 1) + ci(1394, 105, 2.6, 'g') + pa('M1382 98q12 -10 24 0M1386 102q8 -6 16 0', 'scan');

const svg =
  pa('M0 152v-34c120 -30 260 -16 400 -8s280 -26 460 -12s300 14 420 2s220 -10 320 4v48z', 'hill') +
  `<g style="--k: var(--hue-foundation)">${on(0, 1, tower(52) + tower(110, 0.8))}${on(0, 1, steam(46, 38) + steam(108, 52))}${on(150, 1, pylon(40, 66) + pylon(130, 72) + pa('M57 72Q90 88 113 68M57 60Q90 76 116 55M147 68Q190 88 262 92', 'wire'))}${on(226, 1, solar(0) + turbine(100, 78, 1) + turbine(138, 62, 3.4))}</g>` +
  `<g style="--k: var(--hue-silicon)">${fab}</g>` + tree(640, 34) + tree(662, 26) +
  building(694, 156, 27) + on(0, 1, person(676, 120, { top: 'g', skin: 2, arm: 'up' }) + person(866, 120, { top: 'p', skin: 1, hair: 1, arm: 'out', flip: true })) +
  `<g style="--k: var(--hue-systems)">${datacenter}</g>` + tree(1096, 38) + tree(1122, 28) +
  `<g style="--k: var(--hue-cloud-models)">${city}</g>` +
  `<g style="--k: var(--hue-applications)">${car}${home}${on(0, 1, person(1440, 120, { top: 'a', skin: 3, arm: 'up' }) + person(1546, 120, { top: 'g', skin: 1, hair: 1, arm: 'up', flip: true }) + plant(1532, 120))}</g>` + tree(1572, 40);

export const SKYLINE = { w: 1600, h: 150.5, svg };
