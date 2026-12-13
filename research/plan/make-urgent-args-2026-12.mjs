// Builds research/plan/urgent-args-2026-12-11.json for research/plan/workflows/content-wf.js:
// the "most urgent" pass chosen by the user on 2026-12-11 — company events (Anthropic IPO, NVIDIA CEO episode,
// M&A and listings), stale future-tense text, and five trends. Leads come from research/plan/audit-2026-12-11.md
// and are unverified until the content-wf agents check them. Not in this pass: the quarterly financials of the other
// ~360 companies, the model families, the memory topic and the site-wide DATA_DATE (stays 2026-10-06).
// The financial-model pages (src/data/forecast, src/data/memory/forecast, scripts/models, src/components/forecast)
// are updated by a separate workflow (research/plan/workflows/forecast-update-wf.js) at the same time — do not edit them here.
import { writeFileSync } from 'node:fs';

const ASOF = '2026-12-11';
const COMMON_NOTE =
  'This is a partial pass: the site-wide DATA_DATE stays 2026-10-06, so write absolute dates (「截至 2026 年 12 月 11 日」), never 「目前」 for these events. ' +
  'Do not edit src/data/forecast/**, src/data/memory/**, scripts/models/** or src/components/forecast/** (another workflow owns them). ' +
  'If the roster (src/data/roster/*.yaml) needs a change (status, statusNote, ownership, listings, name, parent), put the exact proposed change in openQuestions — the integrator applies it.';

// listed companies with a new quarter in research/fin (financials-update) + their events
const FIN = {
  nvidia:
    'FY2027Q3 (ended 2026-10-25, reported 2026-11-17): revenue 115,844, GP 86,676, NI 65,287, EPS 2.70 (US$M); platform split Hyperscale 60,136, ACIE 47,474, Edge 8,234; Q4 guidance $130B ± 3%, GM 71–72%. Source: press release https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-third-quarter-fiscal-2027 and the 10-Q filed 2026-12-09 https://www.sec.gov/Archives/edgar/data/1045810/000104581026000101/nvda-20261025.htm (geography: US 72,899, Taiwan 30,295, China incl. HK 11,050; three direct customers 14%, 11%, 11%). ' +
    'CEO EPISODE (factual and neutral; the page and statusNote do not mention it yet): 2026-11-11 Jensen Huang resigned as President, CEO and director; Colette Kress interim CEO; Harvey C. Jones first board chair (8-K 2026-11-12); board investigation led by Joon H. Kim with Wachtell Lipton; 2026-11-17 National Security and Export Control Oversight Committee (chair Suzanne Nora Johnson). 2026-11-22 the board unanimously reinstated Huang as President, CEO and director, Kress back to CFO only, the investigation continues (8-K 2026-11-23, https://www.sec.gov/Archives/edgar/data/1045810/000104581026000090/nov23pressrelease.htm). 2026-12-03/04: NT 10-Q — material weaknesses in internal control; the FY2026 10-K internal-control conclusions and PwC\'s report should no longer be relied on; no restatement of financial statements; certain Taiwan shipments of controlled products under review (https://www.sec.gov/Archives/edgar/data/1045810/000104581026000095/q3fy27nt10-q.htm). 2026-12-07/09 8-K: the 11-11 resignation was due to violations of the Code of Conduct and Conflict of Interest Policy; Huang forfeited about $189M of unvested equity, $1 salary and no cash incentive through FY2028 (https://www.sec.gov/Archives/edgar/data/1045810/000104581026000100/nvda-20261207.htm). Read each filing yourself; state only what they say. ' +
    'Also from the 11-18 call transcript (https://s201.q4cdn.com/141608511/files/content_files/NVDA-3Q27-Earnings-Transcript.pdf): FY2028 revenue growth now about 75% (was ~70%); GM bottom 71–72% in Q4, 72–73% in FY2028.',
  anthropic:
    'IPO DONE: priced 2026-11-18 at $83 (range $70–78); 980,000,000 Class A base shares (956,351,354 primary, 23,648,646 secondary) plus a 147,000,000-share option; trading on Nasdaq Global Select as ANT from 2026-11-19; closed 2026-11-20 with 1,127,000,000 shares including the full option; concurrent Class N private placement of 313,253,007 shares (about $26.0B: AMD, Broadcom, Google, Micron, Microsoft, NVIDIA, TSMC Partners); about $119.5B gross in total; one Class F share to Anthropic Founders LLC carries 50.1% of the vote. Sources: pricing FWP https://www.sec.gov/Archives/edgar/data/2130357/000162828026074937/anthropicpbc-fwppricing.htm , closing 8-K https://www.sec.gov/Archives/edgar/data/2130357/000162828026075973/ant-20261119.htm , https://www.anthropic.com/news/ipo-close . First-day close $97.17 is secondary — omit or label it. ' +
    'FINANCIALS: src/content/financials/anthropic.json still describes a private company with only run-rate points (accountingStandard none). Now add the audited/reviewed quarterly series from the S-1 (revenue, gross profit, operating income for 2025Q1–2026Q3, and the 2023–2025 annual figures) — the values and their sources are already fact-checked in src/data/forecast/anthropic-inputs.yaml (read it; reuse its source URLs, e.g. the EDGAR FWPs), set accountingStandard to US GAAP, rewrite fiscalYear.description, and keep the run-rate series as company-disclosed estimates (add the S-1 points 2026-09 ~71,000 and 2026-10-31 81,000 if they are in the inputs file). Check the schema (src/schemas/index.ts) and the existing financials of a US-listed company (e.g. src/content/financials/coreweave.json) for the shape. ' +
    'COMPANY PAGE src/content/companies/anthropic.mdx: frontmatter ownership/listings/statusNote/keyMetrics, the summary, the timeline (IPO events), the 營收 section (it says profitability can only be checked when the S-1 is public — now it is: give the S-1 facts briefly and link to /forecast/anthropic/ for the model), risks. Keep it neutral: the site is written by Claude, made by Anthropic — give the S-1 risk factors the same weight as the growth figures; no promotional wording; no valuation or price commentary beyond the offering facts.',
  crowdstrike:
    'EVENT: 2026-11-23 agreed to acquire Zscaler (not in the roster? check) in an all-stock deal, 1.135 CRWD shares per ZS share, about $43.9B (value is secondary — take the terms from the 8-K https://www.sec.gov/Archives/edgar/data/1535527/000110465926130785/tm2630454d1_8k.htm); closing expected in 2H of CrowdStrike\'s FY2028.',
  modine:
    'EVENTS: renamed Modexus Solutions, Inc. on 2026-11-16 after the 11-13 shareholder vote, NYSE ticker still MOD (8-K https://www.sec.gov/Archives/edgar/data/67347/000110465926128553/tm2629849d1_8k.htm); 2026-12-08 Samsung Electronics agreed to acquire it for $267.35 per share in cash (8-K https://www.sec.gov/Archives/edgar/data/67347/000110465926135799/tm2631533d1_8k.htm; equity value about $14.5B is secondary), subject to a two-thirds shareholder vote, antitrust and CFIUS; closing expected mid-2027 (secondary). Keep the file id; propose the roster name change.',
  'tempus-ai':
    'EVENT: completed the acquisition of Personalis on 2026-12-01 (8-K https://www.sec.gov/Archives/edgar/data/1717115/000119312526483808/d165481d8k.htm). Fix the stale 「預計 2026 年第四季末或 2027 年初完成」.',
  tesla:
    'EVENTS: 2026-12-07 the merger evaluation with SpaceX ended (special committees could not agree on price and other terms; Tesla\'s committee dissolved) — 8-K https://www.sec.gov/Archives/edgar/data/1318605/000162828026077532/tsla-20261207.htm ; 2026-12-03 annual meeting (8-K 12-04). Q4 deliveries come in early January — do not anticipate them.',
  spacex:
    'EVENTS: 2026-12-07 merger evaluation with Tesla ended (8-K https://www.sec.gov/Archives/edgar/data/1181412/000162828026077534/spcx-20261207.htm); 2026-12-01 Apollo equipment lease finalised: equipment up to about $51.3B (the site may say about $40B), financed rent about $43.6B, weighted rate about 8.28%, about 5-year terms (8-K https://www.sec.gov/Archives/edgar/data/1181412/000162828026077444/spcx-20261201.htm). Check src/content/companies/spacex.mdx (e.g. the combined-value text near the merger discussion).',
};

// refresh (2 per batch): events without a new quarter, and stale future-tense text
const REFRESH = {
  'world-labs': 'AMD completed the acquisition on 2026-11-13, issuing 14,978,322 AMD shares (AMD 8-K/A https://www.sec.gov/Archives/edgar/data/2488/000119312526462340/d105780d8ka.htm ; AMD press release 2026-11-16). The page says private and 「預計 2026 年底前完成」. Propose roster: status acquired, parent amd.',
  amd: 'World Labs acquisition completed 2026-11-13 (see above); Taalas still pending; Mark Papermaster named President on 2026-12-08 (verify on ir.amd.com). Fix 「兩案尚未完成」.',
  'character-ai': 'Section 363 auction completed 2026-12-02: Smirks and Pangs Acquisition LLC won the consumer platform (more than $32M in cash and other consideration); Disney won the IP license and claims for $20M; backup bidder Immersive Holdings; sale hearing date and closing (about 12-31) to confirm on https://cases.stretto.com/chartech ; company post https://blog.character.ai/character-ai-announces-successful-completion-of-section-363-sales-auction/ ; CEO Colin Adams.',
  cohere: 'Completed the AISLE acquisition 2026-11-13 and added the cubic team; Jaya Baloo first CISO (11-12) — https://cohere.com/blog/cohere-expands-its-sovereign-ai-platform-with-aisle-and-cubic . The Aleph Alpha merger has still not been announced as closed — refresh the 「截至 2026 年 11 月中」 wording to 2026-12-11.',
  'aleph-alpha': 'Cohere merger still not announced as closed as of 2026-12-11 (check https://aleph-alpha.com/news/). Refresh dated wording only.',
  decart: '2026-11-23: Amazon agreed to acquire Decart\'s optimization-stack technology and hire its founders and team (reported about $5.5–7.5B in cash and stock; subject to regulatory clearance) — secondary source https://www.calcalistech.com/ctechnews/article/g0mtcg4mi ; find Amazon\'s or Decart\'s own announcement and use its wording.',
  cognition: '2026-12-03: raised more than $3B at a $78B valuation; run-rate revenue above $1.4B (Axios, secondary: https://www.axios.com/2026/12/04/cognition-ai-coding-valuation) — confirm with the company.',
  coreweave: '2026-12-09: about $2.96B net equity raise (shares, pre-funded warrants and warrants at $60 per unit) — 8-K https://www.sec.gov/Archives/edgar/data/1769628/000176962826000490/crwv-20261207.htm .',
  blaize: '2026-12-01 CFO Martín Costas became interim CEO; 2026-12-03 CEO Dinakar Munagala resigned; 2026-11-25 Nasdaq notice for the late Q3 10-Q (compliance plan due 2027-01-25). 8-Ks: https://www.sec.gov/Archives/edgar/data/1871638/000187163826000097/blz-20261201.htm , https://www.sec.gov/Archives/edgar/data/1871638/000187163826000095/blz-20261125.htm',
  nscale: 'IPO pushed to 2027, Q1 most likely (Bloomberg 12-03, secondary: https://news.bgov.com/artificial-intelligence/nscale-pushes-planned-ipo-to-2027-piling-pressure-on-finances); FT 11-24: could stay private (secondary). Also check the 「11 月中交割」 NVIDIA $1B tranche text. Label secondary-only facts as reported.',
  stepfun: 'Halted its Hong Kong IPO plans (Reuters 12-04 via https://thebambooworks.com/stepfun-infinigence-halt-hong-kong-listing-plans/ — secondary). Fix 「截至 2026-10-06 尚未掛牌」 wording; propose the roster statusNote.',
  'reliance-jio': 'Reported listed on NSE/BSE on 2026-10-28 at ₹1,119 (secondary: https://www.chittorgarh.com/ipo/jio-platforms-ipo/) — verify with NSE/BSE or Reliance before changing anything; the page says 「尚未掛牌」 and listings: [].',
  'samsung-electronics': 'EVENT: 2026-12-08 agreed to acquire Modexus Solutions (formerly Modine) for $267.35 per share in cash (Modine 8-K https://www.sec.gov/Archives/edgar/data/67347/000110465926135799/tm2631533d1_8k.htm); reportedly its largest acquisition (secondary). Add to the timeline.',
  taalas: 'AMD acquisition still not closed as of 2026-12-11 (AMD IR) — refresh the 「截至 2026-11-13」 wording.',
  bytedance: 'Check the Seedance 2.5 Flash 「排定 11-15」 statement (line ~499) against BytePlus/Volcengine docs and fix it either way.',
  hpe: 'Check the Vera Rubin NVL72 「12 月供貨」 statements (lines ~62, ~522) against HPE\'s newsroom and the 2026-11-23 earnings materials; fix the tense.',
  humanoid: 'Check the Schaeffler first deployment 「12 月」 statements (lines ~94, ~243) against the company newsroom; fix the tense or say it has not been announced as of 2026-12-11.',
  'softbank-group': 'China prohibited the ABB Robotics acquisition in China (notice 2026-11-04, SoftBank release 2026-11-06 https://group.softbank/en/news/press/20261106); deal still pending elsewhere; Rene Haas became director and vice chairman on 2026-12-01 (https://group.softbank/en/news/press/20261123).',
  nittobo: 'Check 「預計 2025 年 10 月動工、2026 年 12 月…」 and update.',
};

// trends (1 per batch)
const TRENDS = {
  'ai-ipo-wave': 'Anthropic is public (see the anthropic lead: priced 11-18 at $83, Nasdaq ANT from 11-19, about $119.5B with the Class N placement). The article (2026-10-06) still says only a draft S-1. Also: Nscale IPO pushed to 2027, StepFun halted its HK IPO, Agility Robotics listed 11-05 (already on the site?). Keep it factual.',
  'copyright-data-licensing': 'The first payments of the Anthropic settlement went out around the week of 2026-11-23 (about 70% of each award, $2,203.56 per work, undisputed claims; 440,490 of 482,460 works claimed); next round the week of 12-14; the remaining 30% after Anthropic\'s final payment — check the settlement website and https://authorsguild.org/anthropic . Milestone 2026-11-15 expected → done with the real date.',
  'frontier-cyber-capabilities': 'Enterprise Frontier Safeguards (EFS) public beta around 2026-11-23/24 (https://www.anthropic.com/news/enterprise-frontier-safeguards — confirm the date); 2026-12-05 joint Anthropic–OpenAI statement on cryptography weaknesses found by unreleased models (https://www.anthropic.com/news/joint-statement-cryptography). Milestone 2026-11 expected → done.',
  'sovereign-ai': 'EuroHPC AI gigafactory call: notice of 2026-11-05 extended Lot 1 to 2027-02-04 17:00 and voided existing tenders (resubmission required); notice of 2026-11-25 extended Lot 2 to 2026-12-30 17:00 (https://eurohpc-ju.europa.eu/call-tenders-selection-artificial-intelligence-gigafactory-consortia-and-establishment-ai_en). Fix the 2026-12-03 milestone.',
  'export-controls-us-china': 'BIS interim final rule 「Addressing Remote Access to Advanced Semiconductors」 (91 FR 74970), announced 2026-11-16, effective 2026-11-19: formally rescinds the AI Diffusion Rule; license requirements for data centers serving D:5/Macau-headquartered companies above a TPP threshold; new license requirements for Brazil, Indonesia, Malaysia, Singapore, Thailand; foundry attestation changes; comments due 2027-01-19. Read the Federal Register text yourself (federalregister.gov) — the lead came from a law-firm summary. NVIDIA Q4 outlook assumes no China data-center compute revenue; licensed Hopper shipments to China stopped (NVIDIA 11-18 call). The 「尚未定案：取代 AI 擴散規則的新架構」 line is outdated. NDAA chip provisions are secondary — omit unless confirmed.',
};

const items = [];
let n = 0;
const lbl = (p) => `${p}-${String(++n).padStart(2, '0')}`;
for (const [id, note] of Object.entries(FIN)) items.push({ type: 'financials-update', label: lbl('ufin'), ids: [id], note: `${note} ${COMMON_NOTE}` });
const ref = Object.entries(REFRESH);
for (let i = 0; i < ref.length; i += 2) {
  const pair = ref.slice(i, i + 2);
  items.push({
    type: 'refresh', label: lbl('uco'), ids: pair.map(([id]) => id), files: pair.map(([id]) => `src/content/companies/${id}.mdx`),
    focus: 'corporate events since lastVerified (IPO/listing, M&A, bankruptcy, leadership, funding) and stale future-tense text about October–December 2026',
    note: pair.map(([id, l]) => `[${id}] ${l}`).join(' ') + ` ${COMMON_NOTE}`,
  });
}
for (const [id, note] of Object.entries(TRENDS)) items.push({ type: 'refresh', label: lbl('utr'), ids: [id], files: [`src/content/trends/${id}.mdx`], focus: 'milestones (expected → done, new dates), signals and key numbers since lastVerified; keep milestone statuses honest', note: `${note} ${COMMON_NOTE}` });

const args = { run: `urgent-${ASOF}`, asOf: ASOF, searchBudget: 3, limit: items.length, items };
writeFileSync('research/plan/urgent-args-2026-12-11.json', JSON.stringify(args));
console.log(`${items.length} items: ${Object.keys(FIN).length} financials+events, ${Math.ceil(ref.length / 2)} company refresh batches (${ref.length} companies), ${Object.keys(TRENDS).length} trends → ${items.length * 2} agents`);
