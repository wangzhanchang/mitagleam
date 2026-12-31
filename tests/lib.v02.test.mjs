import assert from 'node:assert/strict';
import {
  buildYinSystemPrompt,
  buildYinUserPrompt,
  buildUpwellText,
  computeScanProbes,
  parseCandidateReport,
  selectMemoryEntries,
  tokenizeForOverlap,
} from '../lib.js';

const goodCandidate = {
  title: '医疗空载校准映射回扫空跑',
  idea: '先在不提供有效素材时核对管道字段与审计事件，再投入真实素材。',
  sources: ['空载校准：先验证仪器和记录链是否工作', '当前目标：验证阴轨回扫是否真实触发'],
  mappings: [
    { from: '医疗空载校准', to: '空跑回扫', relation: '先在无信号条件下验证仪器与记录链，再输入真实信号' },
    { from: '校准记录', to: '哈希链审计', relation: '空跑也入链，使读写路径可复核' },
  ],
  recombination: '把仪器空载校准映射为不带素材的回扫，把校准记录映射为审计链，以事件差异判断回路是否真触发。',
  counterexample: '若空跑也产出相同候选，说明候选主要来自模型先验，而非长期记忆或素材触发。',
  nextCheck: '记录空跑前后的记忆命中数、冷却时间、策略教训与审计链头，比较四项差异。',
  risk: '空跑通过只说明管道通，不能证明跨会话记忆提升或涌现。',
  plainNote: '这个念头借了医疗器械“空载校准”的做法：先确认仪器和记录链是好的，再输入真实信号。它可能不成立的地方是，空跑只证明管道通，证明不了记忆真的带来好想法；想试的话，可以先记录空跑前后的四项差异。',
};

const parsed = parseCandidateReport(JSON.stringify([goodCandidate]), 3, { strict: true });
assert.equal(parsed.candidates.length, 1);
assert.equal(parsed.rejected.length, 0);
assert.equal(parsed.candidates[0].mappings.length, 2);
assert.match(parsed.candidates[0].plainNote, /空载校准/);

const missingMappings = parseCandidateReport(JSON.stringify([{ ...goodCandidate, mappings: [goodCandidate.mappings[0]] }]), 3, { strict: true });
assert.equal(missingMappings.candidates.length, 0);
assert.match(missingMappings.rejected[0], /mappings/);

const missingCounterexample = parseCandidateReport(JSON.stringify([{ ...goodCandidate, counterexample: '' }]), 3, { strict: true });
assert.equal(missingCounterexample.candidates.length, 0);
assert.match(missingCounterexample.rejected[0], /counterexample/);

const legacy = parseCandidateReport(JSON.stringify([{ title: '旧', idea: '旧候选', risk: '旧风险' }]), 3);
assert.equal(legacy.candidates.length, 1);
assert.equal(legacy.candidates[0].mappings.length, 0);

const probes = computeScanProbes({
  candidates: parsed.candidates,
  context: '空载校准 仪器 记录链 阴轨回扫 真实触发 审计链',
  seed: '',
  memoryText: '',
  rejectedCount: 1,
});
assert.ok(probes);
assert.equal(probes.schemaPassRate, 0.5);
assert.equal(probes.avgStructure, 1);
assert.equal(probes.oProxy + probes.eProxy, 1);
assert.ok(probes.oProxy >= 0.05 && probes.oProxy <= 0.95);
assert.equal(probes.inCorridor, probes.oProxy > 0.5 && probes.oProxy < 0.8);

const prompt = buildYinUserPrompt({
  goal: '目标',
  context: '阳轨：最近对话',
  seed: '素材',
  focus: '探索方向',
  count: 2,
  memory: 'M1 长期记忆',
  feedback: '回涌反馈',
  lessons: '避开空泛比喻',
});
assert.match(prompt, /长期回扫记忆/);
assert.match(prompt, /上一轮判别反馈/);
assert.match(prompt, /已固化策略教训/);
assert.match(buildYinSystemPrompt(), /mappings/);
assert.match(buildYinSystemPrompt(), /plainNote/);

const upwellText = buildUpwellText(parsed.candidates[0]);
assert.match(upwellText, /结构对应/);
assert.match(upwellText, /医疗空载校准 → 空跑回扫/);
assert.match(upwellText, /反例\/边界/);

const tokens = tokenizeForOverlap('MitaGleam 阴轨回扫');
assert.ok(tokens.has('w:mitagleam'));
assert.ok(tokens.has('c:阴轨'));
assert.ok(tokens.has('c:回扫'));

const memoryEntries = [
  { id: 'a1', kind: 'candidate', sourceSessionId: 'session-A', title: '步进消融', text: '阴轨回扫 逐步 去噪轨迹 持续纠缠 跨会话记忆', sources: [], nextCheck: '跑步进消融', useCount: 0, at: 1000 },
  { id: 'a2', kind: 'candidate', sourceSessionId: 'session-A', title: '冻结框审计', text: '审计链 回涌候选 冻结 记录 只写不读', sources: [], nextCheck: '冻结审计', useCount: 0, at: 1000 },
  { id: 'b1', kind: 'manual', sourceSessionId: 'manual:library', title: '自实验协议', text: '跨会话记忆 真实 置换 空记忆 盲评 先锁判别标准', sources: [], nextCheck: '三组对照', useCount: 0, at: 1000 },
  { id: 'noise', kind: 'candidate', sourceSessionId: 'session-A', title: '无关素材', text: '天气 风景 旅行', sources: [], nextCheck: '', useCount: 0, at: 1000 },
];
const crossSession = selectMemoryEntries(memoryEntries, '跨会话记忆 逐步 盲评', 'session-B', { limit: 3, now: 2000 });
assert.deepEqual(crossSession.map((entry) => entry.id).sort(), ['a1', 'b1']);
assert.ok(crossSession.every((entry) => entry.sourceSessionId !== 'session-B'));
// 第 4 条与查询无重叠，不应被拉进来
assert.ok(!crossSession.some((entry) => entry.id === 'noise'));
// 同一来源超过 3 条时会限制多样性；这里只给同一来源 4 条，limit=3 时最多取 3 条并补位
const sameSource = Array.from({ length: 5 }, (_, index) => ({
  id: 's' + index, kind: 'candidate', sourceSessionId: 'session-X',
  title: '共同主题', text: '共同主题 结构 映射 检索', sources: [], nextCheck: '', useCount: 0, at: 1000 + index,
}));
sameSource.push({ id: 'other', kind: 'manual', sourceSessionId: 'manual:library', title: '另一来源', text: '共同主题 结构', sources: [], nextCheck: '', useCount: 0, at: 1000 });
const limited = selectMemoryEntries(sameSource, '共同主题 结构 映射 检索', 'session-Y', { limit: 4, now: 2000 });
assert.equal(limited.length, 4);
assert.equal(limited.filter((entry) => entry.sourceSessionId === 'session-X').length, 3);
assert.ok(limited.some((entry) => entry.id === 'other'));

console.log('MitaGleam lib v0.2 tests: PASS');
