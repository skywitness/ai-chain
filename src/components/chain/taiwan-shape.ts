// Outline of Taiwan's main island (Natural Earth 1:50m through world-atlas) for the 台灣廠商 band. Runs at build time only.
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import countries from 'world-atlas/countries-50m.json';

export const TW_W = 60;
export const TW_H = 110;

type Ring = number[][];
const topo = countries as unknown as Parameters<typeof feature>[0];
const all = feature(topo, topo.objects['countries']!) as unknown as { features: Array<{ id?: string; geometry: { type: string; coordinates: Ring[][] | Ring[] } }> };
const tw = all.features.find((f) => String(f.id) === '158');
const polys = !tw ? [] : tw.geometry.type === 'MultiPolygon' ? (tw.geometry.coordinates as Ring[][]) : [tw.geometry.coordinates as Ring[]];
const main = [...polys].sort((a, b) => (b[0]?.length ?? 0) - (a[0]?.length ?? 0))[0];
const shape = main && { type: 'Polygon' as const, coordinates: main as [number, number][][] };
export const TAIWAN_PATH = shape ? (geoPath(geoMercator().fitExtent([[1, 1], [TW_W - 1, TW_H - 1]], shape)).digits(1)(shape) ?? '') : '';
