// AI 伺服器供應鏈專題 (/servers/): files of src/data/servers/, labels, and the revenue table computed from src/content/financials/.
import { SERVER_PART_IDS, SHIFT_IDS, serverFuture, serverMarket, serverParts, serverRacks, serverTech, type Rack, type ServerMarket, type ServerRacks, type Shift } from '../schemas/servers';
import { getRosterCompany, safeCollection } from './collections';
import { monthlyRevenue, type FinancialsInput } from './financial-metrics';
import { loadFile } from './topic-kit';

export type { Rack, ServerRacks, Shift };
export const getRacks = () => loadFile('servers', 'racks', serverRacks);
export const getParts = () => loadFile('servers', 'parts', serverParts);
export const getTech = () => loadFile('servers', 'tech', serverTech);
export const getMarket = () => loadFile('servers', 'market', serverMarket);
export const getFuture = () => loadFile('servers', 'future', serverFuture);
export const PARTS = SERVER_PART_IDS;
export const SHIFTS = SHIFT_IDS;

export const RACK_STATUS_LABEL: Record<Rack['status'], string> = { shipping: '量產出貨中', ramping: '剛開始出貨', announced: '還沒出貨', previous: '上一代' };
export const COOLING: Record<Rack['cooling'], string> = { liquid: '全液冷', hybrid: '液冷加風扇', air: '風冷', unknown: '未公布' };
export const STEP_CERTAINTY: Record<ServerRacks['roadmap'][number]['steps'][number]['certainty'], string> = { shipping: '已出貨', scheduled: '已排定', target: '公司的目標', rumor: '傳聞' };
export const OPTION_STAGE: Record<Shift['options'][number]['stage'], string> = { main: '現在的主流', growing: '正在放量', early: '剛起步', old: '逐漸被取代' };

/** 「120 到 130 kW」 */
export const powerText = (r: Rack): string => (r.powerKW ? [...new Set([r.powerKW.low, r.powerKW.high].filter((v) => v !== undefined))].join(' 到 ') + ' kW' : '—');

export interface RevenueRow {
  id: string;
  name: string;
  ticker?: string | undefined;
  month: string;
  /** NT$ millions */
  value: number;
  yoy: number | null;
  ytdYoy: number | null;
  /** last 13 months, oldest first */
  trend: number[];
}
export interface RevenueGroup { id: string; name: string; what: string; rows: RevenueRow[]; yoy: number | null }
/** The latest monthly revenue of each group of Taiwanese companies, largest first. Companies without monthly figures are left out. */
export async function revenueGroups(groups: ServerMarket['revenue']): Promise<RevenueGroup[]> {
  const fins = new Map((await safeCollection('financials')).map((e) => [e.id, e.data as unknown as FinancialsInput]));
  return groups
    .map((g) => {
      const rows = g.companies.flatMap((id): RevenueRow[] => {
        const fin = fins.get(id), c = getRosterCompany(id);
        const points = fin ? monthlyRevenue(fin).filter((p) => !p.estimate) : [];
        const last = points.at(-1);
        return c && last ? [{ id, name: c.nameZh, ticker: c.listings[0]?.ticker, month: last.period, value: last.value, yoy: last.yoy, ytdYoy: last.ytdYoy, trend: points.slice(-13).map((p) => p.value) }] : [];
      });
      // growth of the group: only companies with a figure for the same month a year earlier, and no subsidiary whose parent is counted too
      const both = rows.filter((r) => r.yoy !== null && !rows.some((x) => x.id === getRosterCompany(r.id)?.parent));
      const before = both.reduce((s, r) => s + r.value / (1 + r.yoy! / 100), 0);
      return { id: g.id, name: g.name, what: g.what, rows: rows.sort((a, b) => b.value - a.value), yoy: before > 0 ? (both.reduce((s, r) => s + r.value, 0) / before - 1) * 100 : null };
    })
    .filter((g) => g.rows.length > 0);
}
