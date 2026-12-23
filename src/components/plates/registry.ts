// 2D plates: src/components/plates/art/<scene-id>.astro. Adding a file here switches that scene id from the
// three.js stage to the 2D plate everywhere it is embedded (docs/ILLUSTRATIONS.md).
import type { AstroComponentFactory } from 'astro/runtime/server/index.js';

// Lazy on purpose: a page only evaluates the drawings it embeds.
const modules = import.meta.glob<{ default: AstroComponentFactory }>('./art/*.astro');
const PLATES = new Map(Object.entries(modules).map(([path, load]) => [path.replace(/^.*\/(.+)\.astro$/, '$1'), load]));

export const hasPlate = (id: string): boolean => PLATES.has(id);
export const plateArt = async (id: string): Promise<AstroComponentFactory | undefined> => (await PLATES.get(id)?.())?.default;

/** Props every art component receives. */
export interface PlateArtProps {
  variant: string;
  step: number;
  data?: unknown;
  height?: 'normal' | 'tall' | 'hero' | undefined;
}
