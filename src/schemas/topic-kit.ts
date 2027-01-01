// AI 伺服器（/servers/）、機器人（/robots/）與自駕車（/driving/）專題共用的資料格式：引用、廠商、價格，以及「未來發展」頁（future.yaml）。
import { z } from 'astro/zod';
import { Currency, Editorial, IsoDate, PartialDate, Region, Slug, Source } from './common';

export const SrcKey = z.string().regex(/^[a-z0-9][a-z0-9-]*$/);
export const Status = z.enum(['actual', 'estimate', 'forecast']);
export const Fact = z.strictObject({ text: z.string().min(8).max(150), src: SrcKey });
export const Tip = z.strictObject({ title: z.string().min(4).max(30), text: z.string().min(20).max(240), src: SrcKey.optional() });
export const Meta = { sources: z.record(SrcKey, Source), asOf: IsoDate, editorial: Editorial };
/** 公司在名冊中時填 company（公司頁會自動連過來） */
export const Maker = z.strictObject({ company: Slug.optional(), name: z.string().min(1).max(40), region: Region });
export const unique = (list: string[], path: string, ctx: z.RefinementCtx) =>
  list.forEach((x, i) => list.indexOf(x) !== i && ctx.addIssue({ code: 'custom', path: [path], message: `duplicate "${x}"` }));

/** list 官方定價｜from 官方起價｜rent 月租｜street 通路實際售價｜target 公司說的目標價｜estimate 媒體或研究機構估計 */
export const PRICE_KINDS = ['list', 'from', 'rent', 'street', 'target', 'estimate'] as const;
export const Price = z.strictObject({ amount: z.number().positive(), currency: Currency, kind: z.enum(PRICE_KINDS), note: z.string().max(110).optional(), src: SrcKey });

// ───────────── 未來發展（future.yaml） ─────────────
/** 兩個專題同一種格式，只有場所（places）與預測的分類（segments）不同 */
export const futureSchema = <P extends string, S extends string>(places: readonly [P, ...P[]], segments: readonly [S, ...S[]]) => z
  .strictObject({
    summary: z.string().min(60).max(400),
    /** 公司、政府與標準組織公布的時程。scheduled 已排定或法規已定｜target 公司目標｜forecast 第三方預測 */
    roadmap: z
      .array(
        z.strictObject({
          when: PartialDate, // 預定發生的時間
          whenNote: z.string().max(40).optional(), // 「年底前」「下半年」
          who: Maker,
          kind: z.enum(['product', 'capacity', 'deploy', 'tech', 'policy', 'standard']), // 新機型｜產能｜部署｜技術｜政策法規｜標準
          what: z.string().min(8).max(110),
          certainty: z.enum(['scheduled', 'target', 'forecast']),
          saidOn: PartialDate, // 這句話是什麼時候說的
          src: SrcKey,
        }),
      )
      .min(20),
    /** 各機構的長期預測。一筆是一家機構的一條線，不同機構不可以接在一起 */
    forecasts: z
      .array(
        z.strictObject({
          id: Slug,
          agency: z.string().max(40),
          published: PartialDate,
          segment: z.enum(segments),
          metric: z.enum(['units', 'stock', 'value', 'price']), // 當年出貨台數｜累計使用中台數｜市場金額｜單台價格或成本
          unit: z.string().max(20), // 「台」「億美元」「美元」
          points: z.array(z.strictObject({ year: z.number().int(), value: z.number().positive(), low: z.number().positive().optional(), high: z.number().positive().optional() })).min(1).max(12),
          definition: z.string().min(8).max(200), // 口徑與情境
          src: SrcKey,
        }),
      )
      .min(6),
    /** 技術上要跨過的關卡 */
    hurdles: z
      .array(
        z.strictObject({
          id: Slug,
          name: z.string().min(2).max(20), // 「靈巧的手」「電池續航」
          why: z.string().min(12).max(130), // 為什麼重要
          now: z.array(Fact).min(1).max(3), // 現在做到哪裡
          next: z.array(Fact).min(1).max(3), // 正在往哪裡走
          signal: z.string().min(8).max(100), // 看到什麼就代表跨過去了
        }),
      )
      .min(5)
      .max(9),
    /** 哪種場所會先用到。horizon 是本站依引用資料整理的判斷，不是預測數字 */
    places: z
      .array(
        z.strictObject({
          id: z.enum(places),
          name: z.string().min(2).max(20),
          horizon: z.enum(['now', 'soon', 'mid', 'late']), // 已經在用｜1–3 年｜3–5 年｜5 年以上
          now: Fact,
          next: Fact,
          blocker: Fact,
        }),
      )
      .min(6),
    /** 過去的預測後來怎麼了：用來提醒時程常常延後 */
    missed: z.array(z.strictObject({ who: Maker, saidOn: PartialDate, claim: z.string().min(8).max(130), due: PartialDate, outcome: z.string().min(8).max(150), result: z.enum(['late', 'partly', 'met', 'dropped']), src: SrcKey, srcOutcome: SrcKey })).min(4).max(12),
    /** 三種可能的走向到 2030 年；沒有數字就不要編，只寫條件與跡象 */
    scenarios: z.array(z.strictObject({ id: z.enum(['slow', 'base', 'fast']), title: z.string().min(4).max(30), text: z.string().min(40).max(260), signs: z.array(z.string().min(6).max(80)).min(2).max(5), srcs: z.array(SrcKey).min(1).max(4) })).length(3),
    /** 對工作、照護、隱私與安全的影響 */
    society: z.array(Tip).min(4).max(8),
    /** 台灣的機會與缺口 */
    taiwan: z.array(Tip).min(3).max(7),
    ...Meta,
  })
  .superRefine((d, ctx) => {
    unique(d.forecasts.map((f) => f.id), 'forecasts', ctx);
    unique(d.hurdles.map((f) => f.id), 'hurdles', ctx);
    unique(d.places.map((f) => f.id), 'places', ctx);
  });
