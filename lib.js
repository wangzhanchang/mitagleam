/**
 * MitaGleam · 创造性涌现（共享纯函数）
 *
 * Host 与测试共用：提示词、严格候选解析、结构化探针、回涌文本。
 * 不含网络、文件或状态副作用。
 */

export const MAX_CANDIDATES = 5;
export const DEFAULT_CANDIDATES = 3;
export const MAX_FOCUS_CHARS = 500;
export const MAX_SEED_CHARS = 1800;
export const DEFAULT_REVIEW_DELAY_SEC = 30;
export const MIN_STRUCTURE_MAPPINGS = 2;
export const PROXY_NOTE = '工程代理：O/E 由结构完整度、来源字面覆盖、词面新颖度与来源多样性合成；不是对论文 O/E、创造力或意识的实测。';

/**
 * 旁注候选与当前提问的词面门槛。
 * 这是高精度的“宁可少递、不要硬凑”过滤器：要求候选的标题/想法/自然短释与当前提问
 * 至少命中一个非通用词、全字段至少命中两个非通用词、总重叠 ≥3，且相关度达到 0.35；
 * 所有判断均来自字面 token，不代表语义理解。
 */
export const ASIDE_GENERIC_TOKENS = new Set([
  'c:一次', 'c:一个', 'c:这个', 'c:那个', 'c:哪个', 'c:这些', 'c:那些', 'c:一种', 'c:一些', 'c:一点', 'c:一下',
  'c:我们', 'c:你们', 'c:他们', 'c:自己', 'c:还是', 'c:以后', 'c:之前', 'c:之后', 'c:时候', 'c:现在', 'c:刚才',
  'c:今天', 'c:明天', 'c:今晚', 'c:晚上', 'c:早上', 'c:这里', 'c:那里', 'c:看看', 'c:帮我', 'c:给我', 'c:告诉我',
  'c:请问', 'c:就是', 'c:可以', 'c:可能', 'c:应该', 'c:需要', 'c:什么', 'c:怎么', 'c:怎样', 'c:如何', 'c:为什么',
  'c:如果', 'c:因为', 'c:所以', 'c:但是', 'c:而且', 'c:虽然', 'c:然后', 'c:是否', 'c:没有', 'c:不是', 'c:不要',
  'c:直接', 'c:回答', 'c:建议', 'c:就能', 'c:今晚', 'c:工具', 'c:工作', 'c:事情', 'c:事儿', 'c:东西', 'c:意思',
  'c:有意', 'c:思的', 'c:适合', 'c:更适', 'c:合的', 'c:的名', 'c:问题', 'c:原因', 'c:最后', 'c:失败', 'c:运行',
  'c:解决', 'c:功能', 'c:插件', 'c:升级', 'c:完善', 'c:打磨', 'c:好了', 'c:哪里', 'c:自检', 'c:检测', 'c:手机',
  'c:研究', 'c:所谓', 'c:都无', 'c:就得', 'c:白皮', 'c:皮书', 'c:避免', 'c:模型', 'c:记忆', 'c:实验',
  'w:mitagleam', 'w:the', 'w:and', 'w:for', 'w:you', 'w:your', 'w:this', 'w:that', 'w:with', 'w:from', 'w:have',
  'w:are', 'w:was', 'w:were', 'w:will', 'w:would', 'w:should', 'w:could', 'w:can', 'w:please', 'w:help', 'w:just',
  'w:about', 'w:into', 'w:what', 'w:how', 'w:why', 'w:now', 'w:today', 'w:here', 'w:there', 'w:some', 'w:any',
  'w:all', 'w:not', 'w:but', 'w:our', 'w:out', 'w:too', 'w:very', 'w:also',
]);

export function clampCount(value, fallback = DEFAULT_CANDIDATES) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(1, Math.min(MAX_CANDIDATES, Math.round(n)));
}

export function clampInt(value, min, max, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function cleanText(value, max) {
  if (typeof value !== 'string') return '';
  const text = value.replace(/\r\n?/g, '\n').replace(/[ \t]+\n/g, '\n').trim();
  if (!text) return '';
  return typeof max === 'number' && max > 0 ? text.slice(0, max) : text;
}

function short(value, max) {
  const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  return text.length > max ? text.slice(0, max) + '…' : text;
}

export function buildYinSystemPrompt() {
  return [
    '你是“MitaGleam”的阴轨（探索支路）。阳轨是当前对话主线，负责回答问题、表达、判断和执行；阴轨不抢主线，不替阳轨作答，不给最终建议，不评判或排序候选。',
    '你的职责：回扫提供的近期对话、长期记忆、用户素材和探索方向，寻找与当前目标存在远域结构相似的参照，提出少量“结构化偏离重组”候选。',
    '',
    '硬性规则：',
    '1. 只依据【当前目标】【最近对话】【长期回扫记忆】【上一轮判别反馈】【用户给的素材/提示】【已固化策略教训】和一般性常识。不得编造来源、数据、引文、链接、实验结果或用户没说过的事实；不确定就写“不确定”。',
    '2. 每个候选必须写全以下字段：title、idea、sources、mappings、recombination、counterexample、nextCheck、risk、plainNote。缺一不可。',
    '3. sources：1-3 条具体来源，必须能追溯到给定材料/长期记忆，或明确写“一般常识：…”。',
    '4. mappings：2-3 条结构对应对象，每条含 from、to、relation；要说明来源元素、目标元素、结构关系，不能只写两个相似词。',
    '5. recombination：说明这些结构如何与当前目标重组；counterexample：给出一个可能推翻该类比或划出边界的反例；nextCheck：一个可执行、可验证的下一步；risk：可能的误用或风险。',
    '6. 优先“可被验证的远域结构类比”，不要只换措辞重复原任务，不要只给空泛比喻。结构化偏离不是随机乱造，必须保留来源和边界。',
    '7. 候选先隔离，判别交给稍后的用户与主轨；你不要排序、不要淘汰、不要只给一个“最佳”。',
    '8. 材料太少就返回空数组 []，不要硬凑。',
    '9. plainNote：2–3句自然口语，像平时说话一样向普通读者解释这个念头为什么有点意思、哪里可能不成立、想试可以怎么试；不要用字段名、术语、评分或列表，≤170字。',
    '10. 只输出一个 JSON 数组；不要 markdown 代码围栏，不要任何解释文字。每项字段：title, idea, sources（字符串数组）, mappings（对象数组，含 from/to/relation）, recombination, counterexample, nextCheck, risk, plainNote。title≤20字，idea≤120字，mappings 每条≤100字，recombination≤120字，counterexample/nextCheck/risk 各≤100字。',
  ].join('\n');
}

export function buildYinUserPrompt(input) {
  const count = clampCount(input && input.count, DEFAULT_CANDIDATES);
  const goal = cleanText(input && input.goal, 1200) || '（未提供明确目标）';
  const context = cleanText(input && input.context, 7000) || '（没有可用的最近对话摘要）';
  const seed = cleanText(input && input.seed, MAX_SEED_CHARS) || '（未额外提供素材）';
  const focus = cleanText(input && input.focus, MAX_FOCUS_CHARS) || '（未指定；保持开放，优先可验证的远域结构类比）';
  const memory = cleanText(input && input.memory, 5000) || '（暂无长期记忆）';
  const feedback = cleanText(input && input.feedback, 3000) || '（暂无上一轮判别反馈）';
  const lessons = cleanText(input && input.lessons, 2000) || '（暂无已固化策略教训）';
  return [
    '请以阴轨身份完成一次回扫。候选数上限：' + count + '。',
    '每个候选必须通过硬性结构校验：sources 1-3条；mappings ≥2条且每条含 from/to/relation；recombination、counterexample、nextCheck、risk 均非空。不满足的候选会被程序丢弃。',
    '',
    '【当前目标】',
    goal,
    '',
    '【最近对话（用户 / 阳轨）】',
    context,
    '',
    '【长期回扫记忆（跨会话/跨任务素材，只作素材，不是事实保证）】',
    memory,
    '',
    '【上一轮判别反馈（来自回涌/归档及其阳轨后续）】',
    feedback,
    '',
    '【用户给的素材 / 远域提示】',
    seed,
    '',
    '【本轮探索策略（用户可改写）】',
    focus,
    '',
    '【已固化策略教训（会约束本轮）】',
    lessons,
    '',
    '只输出 JSON 数组。',
  ].join('\n');
}

function stripFences(raw) {
  return raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
}

function tryParse(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}

function tryParseExtract(raw) {
  const starts = [raw.indexOf('['), raw.indexOf('{')].filter((i) => i >= 0).sort((a, b) => a - b);
  for (const start of starts) {
    const opening = raw[start];
    const end = opening === '[' ? raw.lastIndexOf(']') : raw.lastIndexOf('}');
    if (end > start) {
      const parsed = tryParse(raw.slice(start, end + 1));
      if (parsed !== null) return parsed;
    }
  }
  const fence = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fence) return tryParse(fence[1].trim());
  return null;
}

function asString(value, max) {
  if (typeof value === 'string') return cleanText(value, max);
  if (Array.isArray(value)) {
    return cleanText(value.filter((item) => typeof item === 'string').join('；'), max);
  }
  return '';
}

function normalizeSources(value) {
  if (Array.isArray(value)) {
    return value.map((entry) => asString(entry, 200)).filter(Boolean).slice(0, 3);
  }
  const single = asString(value, 300);
  return single ? [single] : [];
}

function normalizeMappings(value) {
  if (!Array.isArray(value)) return [];
  const output = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const from = asString(entry.from ?? entry.source ?? entry.a, 120);
    const to = asString(entry.to ?? entry.target ?? entry.b, 120);
    const relation = asString(entry.relation ?? entry.link ?? entry.how, 160);
    if (!from || !to || !relation) continue;
    output.push({ from, to, relation });
    if (output.length >= 3) break;
  }
  return output;
}

function normalizeCandidateDetailed(item, strict) {
  if (typeof item === 'string') {
    if (strict) return { candidate: null, error: '候选是纯字符串，缺少结构化字段' };
    const idea = cleanText(item, 600);
    if (!idea) return { candidate: null, error: '候选正文为空' };
    return {
      candidate: { title: '候选', idea, sources: [], mappings: [], recombination: '', counterexample: '', nextCheck: '', risk: '' },
    };
  }
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    return { candidate: null, error: '候选不是对象' };
  }
  const title = asString(item.title ?? item.name, 80) || '未命名候选';
  const idea = asString(item.idea ?? item.candidate ?? item.content ?? item.summary, 600);
  if (!idea) return { candidate: null, error: '缺少候选正文(idea)' };
  const sources = normalizeSources(item.sources ?? item.source);
  const mappings = normalizeMappings(item.mappings ?? item.mapping);
  const recombination = asString(item.recombination ?? item.recombine ?? item.structure, 700);
  const counterexample = asString(item.counterexample ?? item.counterExample ?? item.counter ?? item.falsifier, 400);
  const nextCheck = asString(item.nextCheck ?? item.next_check ?? item.check ?? item.next ?? item['下一步验证'], 400);
  const risk = asString(item.risk ?? item.risks ?? item['风险'], 400);
  const plainNote = asString(item.plainNote ?? item.plain_note ?? item['自然说明'], 700);

  if (strict) {
    if (!sources.length) return { candidate: null, error: '缺少来源(sources)' };
    if (mappings.length < MIN_STRUCTURE_MAPPINGS) return { candidate: null, error: '结构对应(mappings)少于 2 条或缺少 from/to/relation' };
    if (!recombination) return { candidate: null, error: '缺少重组说明(recombination)' };
    if (!counterexample) return { candidate: null, error: '缺少反例/边界(counterexample)' };
    if (!nextCheck) return { candidate: null, error: '缺少可验证下一步(nextCheck)' };
    if (!risk) return { candidate: null, error: '缺少风险(risk)' };
    if (!plainNote) return { candidate: null, error: '缺少自然口语短释(plainNote)' };
  }

  return {
    candidate: { title, idea, sources, mappings, recombination, counterexample, nextCheck, risk, plainNote },
  };
}

export function parseCandidateReport(rawText, maxCount = MAX_CANDIDATES, options = {}) {
  const strict = !!(options && options.strict);
  const raw = stripFences(String(rawText == null ? '' : rawText).trim());
  if (!raw) throw new Error('阴轨返回为空');
  const parsed = tryParse(raw) ?? tryParseExtract(raw);
  let list = null;
  if (Array.isArray(parsed)) list = parsed;
  else if (parsed && typeof parsed === 'object' && Array.isArray(parsed.candidates)) list = parsed.candidates;
  else if (parsed && typeof parsed === 'object') list = [parsed];
  if (!list) throw new Error('阴轨输出不是合法 JSON 候选');
  const limit = clampCount(maxCount, DEFAULT_CANDIDATES);
  const candidates = [];
  const rejected = [];
  for (const item of list) {
    const outcome = normalizeCandidateDetailed(item, strict);
    if (outcome.candidate) {
      candidates.push(outcome.candidate);
      if (candidates.length >= limit) break;
    } else {
      rejected.push(outcome.error || '候选无效');
    }
  }
  return { candidates, rejected, rawCount: list.length };
}

export function parseCandidates(rawText, maxCount = MAX_CANDIDATES, options = {}) {
  return parseCandidateReport(rawText, maxCount, options).candidates;
}

export function buildUpwellText(candidate) {
  const c = candidate || {};
  const sources = Array.isArray(c.sources) && c.sources.length ? c.sources.join('；') : '（未标明）';
  const mappings = Array.isArray(c.mappings) && c.mappings.length
    ? c.mappings.map((m) => {
      if (!m || typeof m !== 'object') return '';
      return (m.from || '?') + ' → ' + (m.to || '?') + '（' + (m.relation || '?') + '）';
    }).filter(Boolean).join('；')
    : '（未标明）';
  return [
    '【MitaGleam · 回涌候选】',
    '标题：' + (c.title || '未命名候选'),
    '候选：' + (c.idea || '（未给出）'),
    '来源：' + sources,
    '结构对应：' + mappings,
    '重组：' + (c.recombination || '（未说明）'),
    '反例/边界：' + (c.counterexample || '（未给出）'),
    '下一步验证：' + (c.nextCheck || '（未给出）'),
    '风险：' + (c.risk || '（未评估）'),
    '',
    '说明：以上是从阴轨隔离区回涌到主线的候选，由用户在面板点选；它是候选，不是结论。请阳轨继续判断、验证或舍弃。',
  ].join('\n');
}

/** 词面/字符二元组集合：只用于检索与表面探针，不代表语义理解。 */
export function tokenizeForOverlap(text) {
  const source = String(text == null ? '' : text).toLowerCase();
  const output = new Set();
  const words = source.match(/[a-z0-9_]{2,}/g) || [];
  for (const word of words) output.add('w:' + word);
  const cjkRuns = source.match(/[\u3400-\u9fff]+/g) || [];
  for (const run of cjkRuns) {
    if (run.length === 1) {
      output.add('c:' + run);
      continue;
    }
    for (let i = 0; i < run.length - 1; i += 1) output.add('c:' + run.slice(i, i + 2));
  }
  return output;
}

/**
 * 评估一条候选是否适合递给当前提问。
 * 要求：候选的标题/想法/plainNote 至少命中一个非通用 token，且全字段至少命中两个非通用 token、
 * 总重叠 ≥3、相关度 ≥0.35。
 * 返回 null 表示不应递给主线；否则返回可复算的匹配证据。
 */
export function asideCandidateFit(promptTokens, candidate) {
  if (!candidate || typeof candidate !== 'object') return null;
  const promptSet = typeof promptTokens === 'string' ? tokenizeForOverlap(promptTokens) : promptTokens;
  if (!(promptSet instanceof Set) || promptSet.size < 4) return null;
  const coreText = [candidate.title, candidate.idea, candidate.plainNote || ''].join(' ');
  const allText = [
    coreText,
    candidate.recombination || '',
    candidate.counterexample || '',
    candidate.nextCheck || '',
    ...(Array.isArray(candidate.sources) ? candidate.sources : []),
    ...(Array.isArray(candidate.mappings) ? candidate.mappings.map(ratioMap) : []),
  ].join(' ');
  const coreTokens = tokenizeForOverlap(coreText);
  const allTokens = tokenizeForOverlap(allText);
  const coreMeaningful = [...promptSet].filter((token) => coreTokens.has(token) && !ASIDE_GENERIC_TOKENS.has(token));
  const allMeaningful = [...promptSet].filter((token) => allTokens.has(token) && !ASIDE_GENERIC_TOKENS.has(token));
  const overlap = countOverlap(promptSet, allTokens);
  if (coreMeaningful.length < 1 || allMeaningful.length < 2 || overlap < 3) return null;
  const relevance = (coreMeaningful.length * 1.25 + allMeaningful.length * 0.35 + overlap * 0.03) / Math.sqrt(promptSet.size + 1);
  if (relevance < 0.35) return null;
  return { coreMeaningful, allMeaningful, overlap, relevance };
}

function countOverlap(left, right) {
  if (!left.size || !right.size) return 0;
  let count = 0;
  for (const token of left) if (right.has(token)) count += 1;
  return count;
}

/** 严格校验同源盲评 JSON：所有参与组、五个评分维度都必须是 1–5 的数值。 */
export function parseJudgeReport(rawText, expectedLabels) {
  const raw = String(rawText == null ? '' : rawText).trim();
  if (!raw) throw new Error('盲评返回为空');
  const start = raw.indexOf('{');
  const end = raw.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('盲评输出不是 JSON 对象');
  let parsed;
  try {
    parsed = JSON.parse(raw.slice(start, end + 1));
  } catch {
    throw new Error('盲评输出 JSON 解析失败');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !parsed.scores || typeof parsed.scores !== 'object' || Array.isArray(parsed.scores)) {
    throw new Error('盲评输出缺少 scores 对象');
  }
  const labels = Array.isArray(expectedLabels) && expectedLabels.length
    ? expectedLabels.filter((label) => typeof label === 'string')
    : Object.keys(parsed.scores);
  if (!labels.length) throw new Error('盲评没有可校验的分组标签');
  const dims = ['structure', 'counterexample', 'feasibility', 'farDomain', 'total'];
  const scores = {};
  for (const label of labels) {
    const item = parsed.scores[label];
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('盲评缺少 ' + label + ' 组评分');
    scores[label] = {};
    for (const dim of dims) {
      const value = Number(item[dim]);
      if (!Number.isFinite(value) || value < 1 || value > 5) {
        throw new Error('盲评 ' + label + '.' + dim + ' 评分缺失或不在 1–5 内');
      }
      scores[label][dim] = value;
    }
  }
  const ranking = Array.isArray(parsed.ranking)
    ? parsed.ranking.filter((label) => typeof label === 'string' && labels.includes(label))
    : [];
  return { scores, ranking, note: cleanText(parsed.note, 500) };
}

function ratioMap(mapping) {
  if (!mapping || typeof mapping !== 'object') return '';
  return [mapping.from, mapping.to, mapping.relation].map((v) => cleanText(String(v || ''), 160)).join(' ');
}

function avg(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, Number.isFinite(value) ? value : 0));
}

function round(value, digits = 3) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/**
 * 工程探针：把可观测文本特征合成 O/E 代理值与“航道内/外”指示。
 * 这不是对 MitaGleam 原文 O/E 的实测，也不是创造力分数；只用于自实验的对照和调试。
 */
export function computeScanProbes(input) {
  const candidates = Array.isArray(input && input.candidates) ? input.candidates : [];
  if (!candidates.length) return null;
  const context = String(input.context || '');
  const seed = String(input.seed || '');
  const memoryText = String(input.memoryText || '');
  const inputTokens = tokenizeForOverlap([context, seed, memoryText].join('\n'));
  const contextTokens = tokenizeForOverlap([context, seed].join('\n'));

  const detail = candidates.map((candidate) => {
    const sourceText = (Array.isArray(candidate.sources) ? candidate.sources : []).join(' ');
    const sourceTokens = tokenizeForOverlap(sourceText);
    const grounding = clamp01(countOverlap(sourceTokens, inputTokens) / Math.max(1, Math.min(sourceTokens.size, 30)));

    const ownText = [
      candidate.title, candidate.idea, candidate.recombination,
      ...(Array.isArray(candidate.mappings) ? candidate.mappings.map(ratioMap) : []),
    ].join(' ');
    const ownTokens = tokenizeForOverlap(ownText);
    const novelty = clamp01(1 - 1.5 * (countOverlap(ownTokens, contextTokens) / Math.max(1, Math.min(ownTokens.size, 120))));

    const fields = [
      candidate.title, candidate.idea,
      Array.isArray(candidate.sources) && candidate.sources.length > 0,
      Array.isArray(candidate.mappings) && candidate.mappings.length >= MIN_STRUCTURE_MAPPINGS,
      candidate.recombination, candidate.counterexample, candidate.nextCheck, candidate.risk,
    ];
    const completeness = fields.filter(Boolean).length / fields.length;
    const mappingScore = clamp01((Array.isArray(candidate.mappings) ? candidate.mappings.length : 0) / MIN_STRUCTURE_MAPPINGS);
    const structure = 0.5 * completeness + 0.5 * mappingScore;
    const checkClarity = clamp01(String(candidate.nextCheck || '').trim().length / 24);
    const sourceDiversity = clamp01((Array.isArray(candidate.sources) ? candidate.sources.length : 0) / 3);
    const mappingRichness = clamp01((Array.isArray(candidate.mappings) ? candidate.mappings.length : 0) / 3);

    const order = clamp01(0.50 * structure + 0.30 * grounding + 0.20 * checkClarity);
    const explore = clamp01(0.60 * novelty + 0.20 * sourceDiversity + 0.20 * mappingRichness);
    return { grounding, novelty, structure, order, explore };
  });

  const orderMean = avg(detail.map((item) => item.order));
  const exploreMean = avg(detail.map((item) => item.explore));
  const oProxy = round(Math.max(0.05, Math.min(0.95, 0.5 + 0.35 * (orderMean - exploreMean))), 3);
  const eProxy = round(1 - oProxy, 3);
  const parsed = candidates.length;
  const rejected = Math.max(0, Number(input.rejectedCount || 0));
  return {
    schemaPassRate: round(parsed / Math.max(1, parsed + rejected), 3),
    avgGrounding: round(avg(detail.map((item) => item.grounding)), 3),
    avgLexicalNovelty: round(avg(detail.map((item) => item.novelty)), 3),
    avgStructure: round(avg(detail.map((item) => item.structure)), 3),
    avgOrderProxy: round(orderMean, 3),
    avgExploreProxy: round(exploreMean, 3),
    oProxy,
    eProxy,
    inCorridor: oProxy > 0.5 && oProxy < 0.8,
    candidateCount: parsed,
    rejectedCount: rejected,
    note: PROXY_NOTE,
  };
}

/**
 * 跨会话长期记忆检索：词面/字符二元组重叠 + 时间衰减 + 使用次数 + 素材库/跨会话加成。
 * 纯函数，不修改条目；Host 取得结果后再记 useCount。
 */
export function selectMemoryEntries(entries, query, sessionId, options = {}) {
  const limit = clampInt(options.limit, 1, 50, 8);
  const now = Number.isFinite(options.now) ? options.now : Date.now();
  const queryTokens = tokenizeForOverlap(query);
  if (!Array.isArray(entries) || !entries.length || !queryTokens.size) return [];
  const scored = [];
  for (const entry of entries) {
    if (!entry || typeof entry !== 'object' || !entry.text) continue;
    const tokens = tokenizeForOverlap([
      entry.title, entry.text,
      Array.isArray(entry.sources) ? entry.sources.join(' ') : '',
      entry.nextCheck || '',
    ].join(' '));
    const overlap = countOverlap(queryTokens, tokens);
    if (overlap <= 0) continue;
    const relevance = (overlap / Math.sqrt(1 + tokens.size)) * 4;
    const recency = Math.exp(-Math.max(0, now - (Number(entry.at) || now)) / (30 * 86400000)) * 0.2;
    const usage = Math.min(0.2, (Number(entry.useCount) || 0) * 0.015);
    const manual = entry.kind === 'manual' ? 0.35 : 0;
    const crossSession = entry.sourceSessionId !== sessionId ? 0.15 : 0;
    scored.push({ entry, score: relevance + recency + usage + manual + crossSession, overlap });
  }
  scored.sort((a, b) => b.score - a.score);
  const picked = [];
  const perSource = new Map();
  for (const item of scored) {
    if (picked.length >= limit) break;
    const sourceKey = item.entry.sourceSessionId || 'unknown';
    if ((perSource.get(sourceKey) || 0) >= 3) continue;
    perSource.set(sourceKey, (perSource.get(sourceKey) || 0) + 1);
    picked.push(item);
  }
  for (const item of scored) {
    if (picked.length >= limit) break;
    if (!picked.includes(item)) picked.push(item);
  }
  return picked.map((item) => item.entry);
}
