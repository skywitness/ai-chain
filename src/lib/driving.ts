// 自駕車專題 (/driving/): files of src/data/driving/ and the labels of its pages.
import { DRIVE_PARTS, HANDS, SERVICE_KINDS, SERVICE_STAGES, drivingCars, drivingFuture, drivingMarket, drivingSafety, drivingServices, drivingTech, type DrivingCity, type DrivingOperator, type DrivingPart, type DrivingSystem } from '../schemas/driving';
import { loadFile } from './topic-kit';

export type { DrivingCity, DrivingOperator, DrivingPart, DrivingSystem };
export const getServices = () => loadFile('driving', 'services', drivingServices);
export const getCars = () => loadFile('driving', 'cars', drivingCars);
export const getTech = () => loadFile('driving', 'tech', drivingTech);
export const getSafety = () => loadFile('driving', 'safety', drivingSafety);
export const getMarket = () => loadFile('driving', 'market', drivingMarket);
export const getFuture = () => loadFile('driving', 'future', drivingFuture);

export const SERVICE: Record<(typeof SERVICE_KINDS)[number], { name: string; what: string }> = {
  robotaxi: { name: '無人計程車（Robotaxi）', what: '用手機叫車，按趟付費。' },
  truck: { name: '無人卡車', what: '在固定的高速公路路線上跑長途貨運。' },
  delivery: { name: '無人送貨車', what: '沒有駕駛座的小車，在市區送包裹和生鮮。' },
  bus: { name: '自駕巴士與接駁車', what: '走固定路線，速度慢，車上多半還有人員。' },
  site: { name: '礦區與港口', what: '封閉場地，沒有一般車輛和行人，最早全面無人化。' },
};
export const SERVICE_ORDER = SERVICE_KINDS;
export const STAGE: Record<(typeof SERVICE_STAGES)[number], { name: string; what: string }> = {
  driverless: { name: '車上沒人', what: '已經載客或載貨，車上沒有安全員' },
  attended: { name: '還有安全員', what: '坐得到，但車上有人隨時可以接手' },
  testing: { name: '測試中', what: '一般人還坐不到' },
  planned: { name: '已宣布', what: '還沒開始' },
  stopped: { name: '已停止', what: '曾經營運，現在沒有' },
};
export const STAGES = SERVICE_STAGES;
export const HAND: Record<(typeof HANDS)[number], { name: string; what: string }> = {
  on: { name: '手要放在方向盤上', what: '系統幫忙轉向和跟車，駕駛要一直握著、看著路。' },
  off: { name: '可以放手，眼睛要看路', what: '在允許的路段可以放開方向盤，但要隨時能接手。' },
  eyes: { name: '特定條件下可以不看路（L3）', what: '條件符合時由車子負責，系統要求時要接手。' },
};
export const HAND_ORDER = ['eyes', 'off', 'on'] as const satisfies ReadonlyArray<(typeof HANDS)[number]>;
export const ROADS: Record<DrivingSystem['roads'], string> = { highway: '只有高速公路', 'highway-city': '高速公路與市區', parking: '停車' };
export const IN_TAIWAN: Record<DrivingSystem['taiwan'], string> = { yes: '台灣可以用', limited: '台灣只有部分功能', no: '台灣不能用', unconfirmed: '台灣未證實' };
export const DRIVE_PART_IDS = DRIVE_PARTS;
export const BY: Record<'maker' | 'third' | 'government', string> = { maker: '公司自己算的', third: '第三方研究', government: '政府資料' };
export const RULE_STATUS: Record<'active' | 'passed' | 'draft', string> = { active: '已生效', passed: '已通過，還沒生效', draft: '草案' };
