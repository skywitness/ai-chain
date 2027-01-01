// 機器人專題 (/robots/): files of src/data/robots/, labels and the small calculations of its pages.
import { PART_IDS, ROBOT_KINDS, ROBOT_STATUS, WORK_STAGES, robotBrains, robotCatalog, robotFuture, robotMarket, robotParts, robotStart, robotWork, type Robot, type RobotBrain, type RobotItem, type RobotPart, type RobotSite } from '../schemas/robots';
import { filesIn, loadFile, money, num } from './topic-kit';

export type { Robot, RobotBrain, RobotItem, RobotPart, RobotSite };
export const getCatalogs = () => filesIn('robots', 'catalog').flatMap((f) => loadFile('robots', f, robotCatalog) ?? []);
export const getParts = () => loadFile('robots', 'parts', robotParts);
export const getBrains = () => loadFile('robots', 'brains', robotBrains);
export const getWork = () => loadFile('robots', 'work', robotWork);
export const getMarket = () => loadFile('robots', 'market', robotMarket);
export const getStart = () => loadFile('robots', 'start', robotStart);
export const getFuture = () => loadFile('robots', 'future', robotFuture);

export const KIND: Record<(typeof ROBOT_KINDS)[number], { name: string; what: string; hue: string }> = {
  humanoid: { name: '人形機器人', what: '用兩條腿走路，身形像人，能直接用給人設計的工具和空間。', hue: 'physical-ai' },
  wheeled: { name: '輪式雙臂機器人', what: '上半身像人，下半身是輪子。不會跌倒、比較省電，但上不了樓梯。', hue: 'memory-storage' },
  quadruped: { name: '四足機器人', what: '像狗一樣用四條腿走，適合樓梯和不平的地面，多半用在巡檢。', hue: 'servers-systems' },
  home: { name: '家用與陪伴', what: '掃地、割草、陪伴。一般人最常買到的機器人。', hue: 'foundation-models' },
  cobot: { name: '協作手臂', what: '可以和人在同一張桌子工作的手臂，碰到人會停下來。', hue: 'energy-power' },
  arm: { name: '工業手臂', what: '工廠裡焊接、搬運、噴漆的大手臂，又快又準，通常要用圍欄隔開。', hue: 'semi-equipment-materials' },
  mobile: { name: '倉儲搬運', what: '在倉庫裡載著貨架或箱子跑，或負責從卡車卸貨。', hue: 'cloud-neocloud' },
  service: { name: '商用服務', what: '餐廳送餐、商場清潔、人行道送貨。', hue: 'ai-accelerators' },
  medical: { name: '手術與醫療', what: '由醫生操控的手術機器人，以及在醫院送藥、送檢體的機器人。', hue: 'datacenter-infra' },
  wearable: { name: '外骨骼', what: '穿在身上，幫忙出力、走路或搬重物。', hue: 'networking-optics' },
};
export const KINDS = ROBOT_KINDS;
export const STATUS: Record<(typeof ROBOT_STATUS)[number], string> = { sale: '買得到', preorder: '接受預訂', business: '只賣或租給企業', pilot: '客戶試用中', dev: '研發中', retired: '停產' };
export const WORK_STAGE: Record<(typeof WORK_STAGES)[number], string> = { daily: '每天在做', pilot: '試用', planned: '已宣布、還沒開始', demo: '示範', ended: '已結束' };
export const FIELD: Record<RobotSite['field'], string> = { factory: '工廠', warehouse: '倉庫', store: '商店與服務', home: '家裡', hospital: '醫院', inspection: '巡檢', other: '其他' };
export const CLAIMED: Record<RobotSite['claimedBy'], string> = { maker: '機器人公司說的', customer: '客戶說的', both: '雙方都證實', media: '媒體報導' };
export const PARTS = PART_IDS;
export const BRAIN_KIND: Record<RobotBrain['kind'], { name: string; what: string }> = {
  vla: { name: '看、聽、動（VLA）', what: '看鏡頭畫面、聽懂指令，直接輸出手臂和手指的動作。' },
  planner: { name: '規劃步驟', what: '把「整理桌面」拆成一步一步，再交給別的模型去動手。' },
  body: { name: '全身控制', what: '負責平衡、走路、蹲下和轉身，反應要非常快。' },
  world: { name: '世界模型', what: '在腦中預演接下來會看到什麼，也用來生成訓練用的影片。' },
};
export const START_GROUP: Record<RobotItem['group'], { name: string; what: string }> = {
  arm: { name: '桌上手臂', what: '最適合拿來訓練自己的 AI 模型。' },
  kit: { name: '教學套件與小車', what: '學感測器、馬達和 ROS 的基本功。' },
  desk: { name: '桌上機器人', what: '會看會聽會動，放在桌上陪你或當成開發平台。' },
  dog: { name: '四足機器人', what: '會走會跳，貴的款式可以自己寫程式。' },
  humanoid: { name: '人形機器人', what: '已經買得到，但主要給研究和教學用。' },
  home: { name: '家裡用得到的', what: '掃地、割草，買回家就能用。' },
  part: { name: '電腦與感測器', what: '自己組機器人要用的運算板、相機和光達。' },
};
export const SKILL: Record<RobotItem['skill'], string> = { none: '不用寫程式', some: '會一點電腦就行', code: '要會寫程式', research: '研究等級' };
export const TAIWAN_SALE: Record<RobotItem['taiwan'], string> = { official: '台灣有官方販售', reseller: '台灣有經銷商', import: '要從國外買', no: '不賣到台灣', unconfirmed: '台灣能不能買未證實' };

/** What one line can say about a robot's body: 「173 公分・70 公斤・可拿 20 公斤」 */
export const bodyText = (r: Robot): string =>
  [r.heightCm && `${num(r.heightCm, 0)} 公分`, r.weightKg && `${num(r.weightKg)} 公斤`, r.payloadKg && `可拿 ${num(r.payloadKg)} 公斤`, r.reachCm && `臂展 ${num(r.reachCm, 0)} 公分`].filter(Boolean).join('・');
export const planTotal = (p: { parts: ReadonlyArray<{ priceTWD: number }> }): number => p.parts.reduce((s, x) => s + x.priceTWD, 0);
export const twd = (v: number): string => money(v, 'TWD');
/** Newest first; the previous generation after the current one */
export const byNewest = (a: { previous: boolean; released: string }, b: { previous: boolean; released: string }): number => Number(a.previous) - Number(b.previous) || b.released.localeCompare(a.released);
