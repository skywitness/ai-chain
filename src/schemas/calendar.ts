// 行事曆（/calendar/）的資料格式。檔案在 src/data/calendar/，更新方式見 docs/UPDATING.md §2.15。
// 專題的時程（機器人、自駕車、AI 伺服器）與趨勢文章的里程碑會自動加進行事曆，這裡只寫沒有別的頁面負責的日子。
import { z } from 'astro/zod';
import { IsoDate, PartialDate, Slug } from './common';
import { Meta, SrcKey, unique } from './topic-kit';

/** earnings 財報與法說會｜data 定期公布的數據（月營收、合約價、出貨）｜show 展覽與發表會｜product 產品上市或停用｜policy 法規生效與判決｜market 上市、解禁、併購完成 */
export const EVENT_KINDS = ['earnings', 'data', 'show', 'product', 'policy', 'market'] as const;
export const calendarFile = z
  .strictObject({
    events: z
      .array(
        z.strictObject({
          id: Slug,
          date: PartialDate, // 只知道月份就寫 2027-02，只知道年份就寫 2027
          end: IsoDate.optional(), // 多天的活動
          dateNote: z.string().max(40).optional(), // 「台灣時間清晨」「第一季」
          kind: z.enum(EVENT_KINDS),
          title: z.string().min(4).max(44),
          look: z.string().min(12).max(140), // 到時候看什麼：一兩個具體的問題或數字
          companies: z.array(Slug).max(6).default([]),
          certainty: z.enum(['confirmed', 'expected']), // confirmed 主辦單位或公司已公布日期｜expected 依往年慣例或媒體推估
          path: z.string().regex(/^\/[a-z0-9/-]*(?:#[a-z0-9-]+)?$/).optional(), // 本站相關頁面
          src: SrcKey,
        }),
      )
      .default([]),
    /** 每個月都有的：由頁面算出接下來的日期 */
    monthly: z.array(z.strictObject({ id: Slug, day: z.number().int().min(1).max(31), kind: z.enum(EVENT_KINDS), title: z.string().min(4).max(44), look: z.string().min(12).max(140), companies: z.array(Slug).max(6).default([]), path: z.string().optional(), src: SrcKey })).default([]),
    ...Meta,
  })
  .superRefine((d, ctx) => unique([...d.events, ...d.monthly].map((e) => e.id), 'events', ctx));
export type CalendarFile = z.output<typeof calendarFile>;
