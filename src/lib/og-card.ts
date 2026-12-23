// Social share cards (Open Graph, 1200×630 JPEG), drawn as SVG and rasterised with sharp at build time by
// src/pages/og/companies/[slug].jpg.ts, so a card always follows the company data and no image is committed.
// Text uses the build machine's fonts: the deploy workflow installs fonts-noto-cjk (Traditional Chinese glyphs).
import sharp from 'sharp';
import type { LayerId, SegmentId } from './collections';

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export interface OgCardInput {
  /** large title: the Chinese name (or the Latin name when there is no Chinese one) */
  title: string;
  /** second name under the title */
  subtitle?: string | undefined;
  /** one-sentence role */
  text: string;
  segmentTitle: string;
  segmentId: SegmentId;
  layerId: LayerId;
  /** 「TWSE 2330」「未上市」「已被收購」… */
  tags: string[];
  /** segment ids in chain order, for the colour bars */
  segmentIds: readonly SegmentId[];
  siteName: string;
  siteNameEn: string;
}

/** Dark-theme colours from src/styles/tokens.css (an SVG rasteriser cannot read CSS variables). */
const SEG_COLORS: Record<SegmentId, string> = {
  'energy-power': '#f5a524',
  'semi-equipment-materials': '#f07a3a',
  'foundry-packaging': '#ef5d5d',
  'memory-storage': '#e0569b',
  'eda-ip-design': '#c65fe0',
  'ai-accelerators': '#a56bf0',
  'networking-optics': '#6d7cf5',
  'servers-systems': '#3e9bf0',
  'datacenter-infra': '#26bfd9',
  'cloud-neocloud': '#2bc9a4',
  'foundation-models': '#57cc6a',
  'devtools-data-mlops': '#a6cf3e',
  'apps-agents': '#e8c83a',
  'physical-ai': '#ff8fa3',
};
const LAYER_COLORS: ReadonlyArray<[LayerId, string]> = [
  ['foundation', '#f5a524'],
  ['silicon', '#a56bf0'],
  ['systems', '#3e9bf0'],
  ['cloud-models', '#2bc9a4'],
  ['applications', '#ff8fa3'],
];

const FONT = "'Noto Sans CJK TC','Noto Sans TC','Microsoft JhengHei','PingFang TC',sans-serif";
const X = 72;
/** the text column ends here; the layer stack sits to its right */
const TEXT_WIDTH = 740;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Approximate advance width in em: enough to pick a size and break lines without a layout engine. */
function charEm(ch: string): number {
  if (/[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uff60\uffe0-\uffe6]/.test(ch)) return 1;
  if (/[MWmw@%&]/.test(ch)) return 0.92;
  if (/[A-Z0-9]/.test(ch)) return 0.66;
  if (/[ iljtfr.,:;'|!()\[\]-]/.test(ch)) return 0.36;
  return 0.59;
}
const textEm = (s: string) => [...s].reduce((n, ch) => n + charEm(ch), 0);

/** Pieces that must stay together: a Latin word, or one CJK character with the punctuation that follows it. */
const pieces = (s: string) => s.match(/[（「『(]*[A-Za-z0-9][A-Za-z0-9.+&'’/_-]*[，。、；：）」』！？,.;:)]*|\s+|[（「『(]*.[，。、；：）」』！？,.;:)]*/gu) ?? [];

/** Break into at most `max` lines of `width` em; the last line gets an ellipsis when text is left over. */
export function wrapText(text: string, width: number, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const p of pieces(text.replace(/\s+/g, ' ').trim())) {
    if (line && textEm(line + p.trimEnd()) > width) {
      lines.push(line.trimEnd());
      line = p.trimStart();
    } else line += p;
  }
  if (line.trim()) lines.push(line.trimEnd());
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1] ?? '';
  while (last && textEm(last) + 1 > width) last = [...last].slice(0, -1).join('');
  kept[max - 1] = `${last.replace(/[，、；：,;:\s]+$/u, '')}…`;
  return kept;
}

/** Title size and lines: one line when it fits at ≥ 60 px, else two smaller lines. */
function fitTitle(title: string): { size: number; lines: string[] } {
  const em = textEm(title) * 1.04; // bold is slightly wider
  for (const size of [92, 84, 76, 68, 60]) if (em * size <= TEXT_WIDTH) return { size, lines: [title] };
  return { size: 54, lines: wrapText(title, TEXT_WIDTH / 54 / 1.04, 2) };
}

const diamond = (cx: number, cy: number, w: number, h: number) =>
  `M${cx - w} ${cy}L${cx} ${cy - h}L${cx + w} ${cy}L${cx} ${cy + h}Z`;

export function ogCardSvg(c: OgCardInput): string {
  const accent = SEG_COLORS[c.segmentId];
  const { size, lines } = fitTitle(c.title);
  const body = wrapText(c.text, TEXT_WIDTH / 31, 3);
  const out: string[] = [];
  const text = (x: number, y: number, s: string, fs: number, fill: string, weight = 400, extra = '') =>
    out.push(`<text x="${x}" y="${y}" font-size="${fs}" font-weight="${weight}" fill="${fill}" ${extra}>${esc(s)}</text>`);

  // site mark and wordmark
  LAYER_COLORS.forEach(([, color], i) =>
    out.push(`<path d="${diamond(94, 96 - i * 7, 18, 7.6)}" fill="${color}" stroke="#0b1322" stroke-width="1.6"/>`),
  );
  text(128, 91, c.siteName, 26, '#eaf0fa', 700);
  text(128 + textEm(c.siteName) * 27 + 18, 91, c.siteNameEn, 18, '#8b9ab3');

  // segment kicker
  let y = 176;
  out.push(`<rect x="${X}" y="${y - 10}" width="40" height="5" rx="2.5" fill="${accent}"/>`);
  text(X + 54, y, c.segmentTitle, 23, accent, 700);

  // names
  y += 24;
  for (const l of lines) {
    y += Math.round(size * (lines.length > 1 ? 1.14 : 1.02));
    text(X - 3, y, l, size, '#f1f5fc', 700);
  }
  if (c.subtitle) {
    y += 48;
    text(X, y, wrapText(c.subtitle, TEXT_WIDTH / 28, 1)[0] ?? '', 28, '#a9b7cc');
  }

  // role
  y += 16;
  for (const l of body) {
    y += 45;
    text(X, y, l, 30, '#d3dceb');
  }

  // tags
  let tx = X;
  for (const t of c.tags) {
    const w = Math.round(textEm(t) * 21 + 32);
    if (tx + w > X + TEXT_WIDTH) break;
    out.push(`<rect x="${tx}" y="546" width="${w}" height="40" rx="20" fill="#ffffff" fill-opacity="0.06" stroke="#4a5d7c"/>`);
    text(tx + w / 2, 573, t, 20, '#dce5f3', 500, 'text-anchor="middle"');
    tx += w + 12;
  }

  // the five-layer stack, with this company's layer lit
  LAYER_COLORS.forEach(([id, color], i) => {
    const on = id === c.layerId;
    out.push(
      `<path d="${diamond(990, 420 - i * 54, on ? 142 : 128, on ? 60 : 54)}" fill="${color}" fill-opacity="${on ? 0.95 : 0.16}" stroke="${color}" stroke-opacity="${on ? 1 : 0.5}" stroke-width="${on ? 2.5 : 1.5}"/>`,
    );
  });
  // 14 segments, with this company's segment lit
  c.segmentIds.forEach((id, i) => {
    const on = id === c.segmentId;
    out.push(`<rect x="${858 + i * 19}" y="${on ? 558 : 562}" width="14" height="${on ? 16 : 8}" rx="4" fill="${SEG_COLORS[id]}" fill-opacity="${on ? 1 : 0.35}"/>`);
  });
  const bar = OG_WIDTH / c.segmentIds.length;
  c.segmentIds.forEach((id, i) => out.push(`<rect x="${(i * bar).toFixed(2)}" y="622" width="${(bar + 1).toFixed(2)}" height="8" fill="${SEG_COLORS[id]}"/>`));

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" font-family="${FONT}">` +
    `<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1322"/><stop offset="1" stop-color="#13243c"/></linearGradient>` +
    `<radialGradient id="glow" cx="990" cy="300" r="380" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${accent}" stop-opacity="0.2"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#bg)"/><rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="url(#glow)"/>` +
    `${out.join('')}</svg>`
  );
}

export function renderOgCard(c: OgCardInput): Promise<Buffer> {
  return sharp(Buffer.from(ogCardSvg(c))).jpeg({ quality: 80, mozjpeg: true }).toBuffer();
}
