// Where a company appears in the AI 伺服器, 機器人 and 自駕車 topics, for its company page: one sentence part per role, with a link.
import { getCars, getServices, getTech } from './driving';
import { sectionHref } from './paths';
import { getBrains, getCatalogs, getParts } from './robots';
import { getParts as getServerParts, getRacks, getTech as getServerTech } from './servers';

export interface TopicMention {
  topic: string;
  items: Array<{ text: string; href: string }>;
}
type Made = { maker: { company?: string | undefined } };
const catalog = getCatalogs().flatMap((c) => c.robots);
const racks = getRacks()?.racks ?? [], serverParts = getServerParts(), serverTech = getServerTech();
const parts = getParts(), brains = getBrains(), services = getServices(), cars = getCars(), tech = getTech();

/** 「Atlas、Spot、Stretch 等 5 台」 */
const names = (list: ReadonlyArray<{ name: string }>, unit: string): string => `${list.slice(0, 4).map((x) => x.name).join('、')}${list.length > 4 ? `等 ${list.length} ${unit}` : ''}`;
const by = <T extends Made>(list: readonly T[] | undefined, id: string): T[] => (list ?? []).filter((x) => x.maker.company === id);

function supplies(t: { parts: ReadonlyArray<{ id: string; name: string; suppliers: ReadonlyArray<{ company?: string | undefined }> }>; taiwan?: ReadonlyArray<{ company?: string | undefined; part: string }> } | undefined, id: string): string[] {
  if (!t) return [];
  const own = new Set((t.taiwan ?? []).filter((x) => x.company === id).map((x) => x.part));
  return t.parts.filter((p) => own.has(p.id) || p.suppliers.some((s) => s.company === id)).map((p) => p.name);
}

export function topicMentions(id: string): TopicMention[] {
  const robots = by(catalog, id), models = by(brains?.models, id), boards = by(brains?.computers, id), rParts = supplies(parts, id);
  const ops = by(services?.operators, id), systems = by(cars?.systems, id), chips = by(tech?.chips, id), dModels = by(tech?.models, id), dParts = supplies(tech, id);
  const made = by(racks, id), built = racks.filter((r) => r.assemblers.some((a) => a.company === id)), sParts = supplies(serverParts, id);
  const shifts = (serverTech?.shifts ?? []).filter((s) => s.makers.some((m) => m.company === id));
  const out: TopicMention[] = [
    {
      topic: 'AI 伺服器',
      items: [
        ...(made.length ? [{ text: `推出 ${names(made, '種機櫃')}`, href: `${sectionHref('serversRacks')}#${made[0]!.id}` }] : []),
        ...(built.length ? [{ text: `組裝 ${names(built, '種機櫃')}`, href: `${sectionHref('serversRacks')}#${built[0]!.id}` }] : []),
        ...(sParts.length ? [{ text: `供應${sParts.join('、')}`, href: `${sectionHref('serversParts')}#parts` }] : []),
        ...(shifts.length ? [{ text: `參與${shifts.map((s) => s.name).join('、')}`, href: `${sectionHref('serversTech')}#${shifts[0]!.id}` }] : []),
      ],
    },
    {
      topic: '機器人',
      items: [
        ...(robots.length ? [{ text: `製造 ${names(robots, '台')}`, href: `${sectionHref('robotsCompare')}#${robots[0]!.id}` }] : []),
        ...(rParts.length ? [{ text: `供應${rParts.join('、')}`, href: `${sectionHref('robotsParts')}#parts` }] : []),
        ...(models.length ? [{ text: `機器人模型 ${names(models, '個')}`, href: `${sectionHref('robotsBrains')}#${models[0]!.id}` }] : []),
        ...(boards.length ? [{ text: `機器人運算板 ${names(boards, '種')}`, href: `${sectionHref('robotsBrains')}#computers` }] : []),
      ],
    },
    {
      topic: '自駕車',
      items: [
        ...(ops.length ? [{ text: `營運 ${names(ops, '項服務')}`, href: `${sectionHref('drivingRobotaxi')}#${ops[0]!.id}` }] : []),
        ...(systems.length ? [{ text: `輔助駕駛 ${names(systems, '套')}`, href: `${sectionHref('drivingCars')}#${systems[0]!.id}` }] : []),
        ...(chips.length ? [{ text: `車用晶片 ${names(chips, '款')}`, href: `${sectionHref('drivingTech')}#chips` }] : []),
        ...(dModels.length ? [{ text: `自駕模型 ${names(dModels, '個')}`, href: `${sectionHref('drivingTech')}#models` }] : []),
        ...(dParts.length ? [{ text: `供應${dParts.join('、')}`, href: `${sectionHref('drivingTech')}#parts` }] : []),
      ],
    },
  ];
  return out.filter((t) => t.items.length > 0);
}
