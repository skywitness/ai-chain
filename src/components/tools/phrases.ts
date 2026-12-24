const SEG = new Intl.Segmenter('zh-Hant-TW', { granularity: 'word' });
/** Words that the ICU dictionary cuts into single characters */
const OWN = /(資安|截圖|金鑰|上傳|星數|機器人|供應鏈|開源|沙箱|市集|入侵|原始碼|漏洞|惡意|核准)/;
/** Particles that belong to the word before them, and small words that belong to the word after them */
const TAIL = /^[的了裡得地]$/;
const HEAD = /^[與和把從到在被依或向替用教讓]$/;

/** Cuts a title into pieces that should not break: words with their particles, and a number with its unit (「15 個」). */
export function phrases(text: string): string[] {
  const words = text.split(OWN).flatMap((t) => (OWN.test(t) ? [t] : [...SEG.segment(t)].map((s) => s.segment)));
  const out: string[] = [];
  for (const w of words) {
    const last = out.at(-1);
    const before = out.at(-2);
    const han = /^\p{Script=Han}/u.test(w);
    if (last === ' ' && before && han && (TAIL.test(w) || /^[\d,.-]+$/.test(before))) out.splice(-2, 2, `${before} ${w}`);
    else if (last === ' ' && before && HEAD.test(before) && /^\w/.test(w)) out.splice(-2, 2, `${before} ${w}`);
    else if (last && han && /\p{Script=Han}$/u.test(last) && (TAIL.test(w) || HEAD.test(last))) out[out.length - 1] = last + w;
    else out.push(w);
  }
  return out;
}
