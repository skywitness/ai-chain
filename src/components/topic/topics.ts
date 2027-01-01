// The pages of the AI 伺服器, 機器人 and 自駕車 topics, in reading order.
import type { RouteKey } from '../../lib/paths';

export type TopicId = 'servers' | 'robots' | 'driving';
interface Topic { name: string; accent: string; pages: ReadonlyArray<{ key: RouteKey; label: string; what: string }> }
export const TOPICS: Record<TopicId, Topic> = {
  servers: {
    name: 'AI 伺服器',
    accent: 'var(--hue-servers-systems)',
    pages: [
      { key: 'servers', label: '總覽', what: '一座機櫃怎麼做出來、市場與台灣廠商的營收' },
      { key: 'serversRacks', label: '每一代機櫃', what: '輝達、AMD、Google、華為的機櫃比較與晶片藍圖' },
      { key: 'serversParts', label: '零件與供應商', what: '拆開一座機櫃，看每個零件誰在做、多少錢' },
      { key: 'serversTech', label: '正在換的六件事', what: '液冷、800V 供電、光學、互連、封裝與電路板' },
      { key: 'serversFuture', label: '未來發展', what: '時程、預測、關卡與台灣的機會' },
    ],
  },
  robots: {
    name: '機器人',
    accent: 'var(--hue-physical-ai)',
    pages: [
      { key: 'robots', label: '總覽', what: '有哪幾種、誰已經在上班、市場與台灣' },
      { key: 'robotsCompare', label: '機器人比較', what: '身高、體重、載重、價格與現況' },
      { key: 'robotsParts', label: '零件與供應商', what: '拆開一台人形機器人，看每個零件誰在做' },
      { key: 'robotsBrains', label: '機器人的大腦', what: '模型、運算板、模擬器與資料集' },
      { key: 'robotsStart', label: '買一台或自己做', what: '台灣買得到什麼、要花多少錢' },
      { key: 'robotsFuture', label: '未來發展', what: '時程、預測、要突破的技術與影響' },
    ],
  },
  driving: {
    name: '自駕車',
    accent: 'var(--hue-datacenter-infra)',
    pages: [
      { key: 'driving', label: '總覽', what: 'L0 到 L5、兩條技術路線、市場與台灣' },
      { key: 'drivingRobotaxi', label: '無人計程車與卡車', what: '哪些城市真的坐得到、車隊多大' },
      { key: 'drivingCars', label: '買得到的車', what: '各家輔助駕駛比較，台灣能不能用' },
      { key: 'drivingTech', label: '感測器、晶片與模型', what: '車上有什麼、誰供應、多少錢' },
      { key: 'drivingSafety', label: '安全與法規', what: '事故統計、重大事件與各國規定' },
      { key: 'drivingFuture', label: '未來發展', what: '時程、預測、要跨過的關卡與影響' },
    ],
  },
};
