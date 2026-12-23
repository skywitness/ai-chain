// Drawings and glyphs of the company pages (docs/ILLUSTRATIONS.md; vocabulary: ../plates/draw.ts, ../plates/room-art.ts).
//   heroArt(segment)  the room of a company's segment, framed for the header of a company or model page
//   STREET            「一條街的公司」: the header of /companies/
//   GLYPHS            one 24×24 glyph per segment, the marks in the company directory
import type { SegmentId } from '../../lib/collections';
import { ROOM_ART } from '../plates/room-art';
import { r, ci, pa, times, person, plant, pylon, rack, steam, tower, turbine, wafer } from '../plates/draw';

export interface HeroDrawing {
  /** left edge and width of the visible part (the floor is y = 120) */
  x: number;
  w: number;
  svg: string;
}

// The energy room is a 1,000 wide panorama: the header gets its own, closer view of a power station.
const powerStation =
  steam(54, 28) + steam(112, 40) + tower(50, 1.12) + tower(114, 0.9) +
  r(150, 86, 44, 34, 'b', 2) + pa('M150 86a22 22 0 0 1 44 0z', 'p') + r(150, 93, 44, 4, 'a') + times(4, (i) => r(155 + i * 9.5, 103, 5, 7, 'g')) +
  pa('M226 82Q246 86 257 56Q284 82 309 60', 'wire') + pa('M226 82Q250 96 263 44Q288 66 303 50', 'wire') +
  pylon(260, 86) + pylon(306, 76) +
  r(206, 98, 40, 22, 'm', 2) + times(3, (i) => r(212 + i * 12, 86, 6, 12, 'p', 2) + ci(215 + i * 12, 85, 3, 'g')) + pa('M222 104l-5 8h6l-3 7l9 -10h-6l4 -5z', 'g') +
  person(282, 120, { top: 'a', skin: 2, arm: 'up', flip: true });

/** Wide rooms are cropped to their most telling part, so the subject stays large in the header. */
const CROP: Partial<Record<SegmentId, [x: number, w: number]>> = { 'apps-agents': [18, 288], 'physical-ai': [194, 276] };

export function heroArt(id: SegmentId): HeroDrawing {
  if (id === 'energy-power') return { x: 0, w: 324, svg: powerStation };
  const room = ROOM_ART[id];
  const [x, w] = CROP[id] ?? [0, room.w];
  return { x, w, svg: room.svg };
}

// ───────────── /companies/: a street of companies, from the fab to the power supply (480 wide, sky up to y = -62) ─────────────
const skyCloud = (x: number, y: number, k: number) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${pa('M96 100a22 22 0 0 1 -3 -43.800a30 30 0 0 1 52 -20a36 36 0 0 1 64 14a26 26 0 0 1 8 49.800z', 'p')}</g>`;
const hue = (id: SegmentId, svg: string) => `<g style="--k:var(--hue-${id})">${svg}</g>`;
export const STREET =
  skyCloud(-8, -44, 0.46) + skyCloud(172, -72, 0.6) + skyCloud(356, -38, 0.34) +
  hue(
    'foundry-packaging',
    r(14, 50, 7, 20, 'p') + r(14, 56, 7, 4, 'a') + r(26, 42, 7, 28, 'p') + r(26, 48, 7, 4, 'a') + r(76, 56, 26, 12, 'm', 1) + r(44, 60, 22, 8, 'b', 1) +
      r(4, 66, 118, 54, 'p', 2) + r(4, 66, 118, 8, 'a', 2) + r(4, 113, 118, 7, 'c') + wafer(30, 94, 15) +
      times(4, (i) => r(54 + i * 16, 81, 12, 13, 'c', 1) + r(54 + i * 16, 87, 12, 1.6, 'b')) + r(54, 100, 26, 20, 'd', 1) + pa('M67 100v20', 'sp') + r(88, 100, 26, 5, 'b', 1),
  ) +
  hue(
    'ai-accelerators',
    r(145, 6, 24, 18, 'n', 2) + times(3, (i) => r(148 + i * 7, 1, 3, 6, 'g')) + r(149, 10, 16, 10, 'a', 1) +
      r(134, 22, 46, 98, 'd', 2) + times(8, (j) => times(3, (i) => r(139 + i * 13, 28 + j * 10.4, 10, 7, (i * 5 + j * 3) % 7 === 0 ? 'g' : (i + j) % 3 ? 'b' : 'c', 0.8))) + r(150, 109, 14, 11, 'p', 1),
  ) +
  hue(
    'datacenter-infra',
    times(3, (i) => r(198 + i * 30, 58, 24, 12, 'm', 1) + ci(210 + i * 30, 64, 4.4, 'n')) +
      r(190, 69, 104, 51, 'b', 2) + r(190, 69, 104, 6, 'd', 2) + r(196, 80, 70, 40, 'night', 1) + times(5, (i) => rack(199 + i * 13.2, 118, 11.5, 34, 5, { body: 'd', face: i % 2 ? 'b' : 'c' })) +
      r(272, 88, 16, 32, 'p', 1) + times(4, (i) => r(275, 92 + i * 4, 10, 1.8, 'a')),
  ) +
  hue(
    'cloud-neocloud',
    pa('M329 38v14', 'sm') + `<g transform="translate(276 -4) scale(.36)">${pa('M96 100a22 22 0 0 1 -3 -43.800a30 30 0 0 1 52 -20a36 36 0 0 1 64 14a26 26 0 0 1 8 49.800z', 'a')}</g>` +
      r(304, 50, 50, 70, 'p', 2) + times(4, (j) => times(3, (i) => r(309 + i * 14, 57 + j * 12, 11, 8, (i + j * 2) % 5 === 0 ? 'g' : (i + j) % 2 ? 'a' : 'b', 0.8))) + r(322, 106, 14, 14, 'd', 1),
  ) +
  hue(
    'physical-ai',
    pa('M386 74L378 52L402 40', 'arm') + ci(378, 52, 4.4, 'p') + pa('M401 38l9 -2M402 43l8 3', 'sn') +
      r(364, 74, 64, 46, 'c', 2) + times(8, (i) => r(361 + i * 8.75, 72, 8.75, 9, i % 2 ? 'p' : 'a')) + r(370, 86, 34, 26, 'night', 1.5) +
      r(379, 92, 16, 13, 'p', 4) + r(382, 95.500, 10, 5, 'night', 2) + ci(385, 98, 1.2, 'g') + ci(389, 98, 1.2, 'g') + r(376, 107, 22, 5, 'a', 1) + r(410, 90, 12, 30, 'd', 1),
  ) +
  hue('energy-power', turbine(452, 88, 0) + r(438, 102, 30, 18, 'p', 2) + r(441, 106, 24, 3, 'b') + times(3, (i) => r(441 + i * 8.6, 111, 6, 6, 'a', 0.6))) +
  hue('foundry-packaging', person(130, 120, { top: 'a', skin: 1, arm: 'up' })) +
  hue('ai-accelerators', person(185, 120, { top: 'a', skin: 3, hair: 1, arm: 'out', flip: true })) +
  hue('servers-systems', person(299, 120, { top: 'a', skin: 2, hair: 2, arm: 'out' })) +
  hue('cloud-neocloud', person(358, 120, { top: 'p', skin: 1, hair: 1, arm: 'up' }) + plant(432, 120));

// ───────────── directory glyphs ─────────────
const f = (d: string) => `<path fill-rule="evenodd" d="${d}"/>`;
const s = (d: string, w = 2) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const dot = (x: number, y: number, rad: number) => `<circle cx="${x}" cy="${y}" r="${rad}"/>`;
export const GLYPHS: Record<SegmentId, string> = {
  'energy-power': f('M13.500 2 5 13.500h5.600L9.400 22 19 9.800h-6z'),
  'semi-equipment-materials': f('M3 3h18v3.500H3zM5.500 8.500H9l3 6 3-6h3.500l-5 9h-3zM3 19h18v3H3z'),
  'foundry-packaging': f('M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM7.300 7.300h3.900v3.900H7.300zM12.800 7.300h3.900v3.900h-3.900zM7.300 12.800h3.900v3.900H7.300zM12.800 12.800h3.900v3.900h-3.900z'),
  'memory-storage': f('M5 2.500h14V6H5zM5 7.500h14V11H5zM5 12.500h14V16H5zM2.500 17.500h19v4h-19z'),
  'eda-ip-design': f('M3 3h8v11H3zM13 3h8v6h-8zM13 11h8v10h-8zM3 16h8v5H3z'),
  'ai-accelerators': f('M5.500 5.500h13v13h-13zM9.500 9.500h5v5h-5zM8 1.500h2.200V4H8zM13.800 1.500H16V4h-2.200zM8 20h2.200v2.500H8zM13.800 20H16v2.500h-2.200zM1.500 8H4v2.200H1.500zM1.500 13.800H4V16H1.500zM20 8h2.500v2.200H20zM20 13.800h2.500V16H20z'),
  'networking-optics': s('M12 5 5 18.500h14z') + dot(12, 5, 3.300) + dot(5, 18.500, 3.300) + dot(19, 18.500, 3.300),
  'servers-systems': f('M3 3h18v5.200H3zM5.500 4.800v1.600H10V4.800zM3 9.400h18v5.200H3zM5.500 11.200v1.600H8v-1.600zM3 15.800h18V21H3zM5.500 17.600v1.600h6v-1.600z'),
  'datacenter-infra': s('M12 2.800a9.200 9.200 0 1 0 0 18.400 9.200 9.200 0 0 0 0-18.400z') + times(4, (i) => `<path d="M12 12c2.700-1.600 3.500-4.700 2.200-6.900C11 5.700 10.300 9 12 12z" transform="rotate(${i * 90} 12 12)"/>`),
  'cloud-neocloud': f('M7 19.500a5.200 5.200 0 0 1-.9-10.300 6.700 6.700 0 0 1 12.700 1.500 4.500 4.500 0 0 1-.6 8.800z'),
  'foundation-models': s('M12 12 5 6M12 12l6.500-7M12 12l7.500 5M12 12l-6 7M12 12l-9 1.500', 1.6) + dot(12, 12, 3.600) + dot(5, 6, 2.200) + dot(18.500, 5, 2.200) + dot(19.500, 17, 2.200) + dot(6, 19, 2.200) + dot(3, 13.500, 1.600),
  'devtools-data-mlops': s('M8 6.500 2.500 12 8 17.500M16 6.500l5.500 5.500-5.500 5.500M13.800 4.500l-3.600 15', 2.400),
  'apps-agents': f('M5 3.500h14a2.500 2.500 0 0 1 2.500 2.500v8a2.500 2.500 0 0 1-2.500 2.500h-7L7 21v-4.500H5A2.500 2.500 0 0 1 2.500 14V6A2.500 2.500 0 0 1 5 3.500zM6.500 9v2.200h2.200V9zM10.900 9v2.200h2.200V9zM15.300 9v2.200h2.200V9z'),
  'physical-ai': f('M11 1.500h2V5h4.500A2.500 2.500 0 0 1 20 7.500v8a2.500 2.500 0 0 1-2.500 2.500h-11A2.500 2.500 0 0 1 4 15.500v-8A2.500 2.500 0 0 1 6.500 5H11zM7.500 9v3h3V9zM13.500 9v3h3V9zM8 20h8v2.500H8zM1 9.500h2v5H1zM21 9.500h2v5h-2z'),
};
