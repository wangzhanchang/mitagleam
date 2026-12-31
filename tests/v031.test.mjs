import assert from 'node:assert/strict';
import {
  asideCandidateFit,
  parseCandidateReport,
  parseJudgeReport,
  tokenizeForOverlap,
} from '../lib.js';

const baseCandidate = {
  title: '双盲实验的揭盲纪律',
  idea: '借临床试验的盲法与停止规则，给自实验立“不可事后改判”的纪律：先注册判据、样本量与失败条件，再揭盲；中途改标准即判实验作废。',
  sources: ['临床试验预注册', '当前目标：给自实验立纪律'],
  mappings: [
    { from: '临床预注册', to: '先写死判据', relation: '都在看到结果前锁定标准' },
    { from: '揭盲前封存', to: '评审不见组名', relation: '都在评分收齐前隐藏分组' },
  ],
  recombination: '把判据写死并哈希存证，评审只看去掉身份的编号文本。',
  counterexample: '若登记表把任务设计得过窄，实验能过却无人关心。',
  nextCheck: '先写死判据并哈希存证，再跑三组匿名评审，核对揭盲前后是否改过标准。',
  risk: '纪律完美但任务无效。',
  plainNote: '先写死判据、算个指纹，再让不知情的人只看编号打分；这防得住事后改标准，但挡不住题出得太窄。',
};

// 1) 严格候选 schema 必须含自然口语短释 plainNote
const missingNote = parseCandidateReport(JSON.stringify([{ ...baseCandidate, plainNote: '' }]), 3, { strict: true });
assert.equal(missingNote.candidates.length, 0);
assert.match(missingNote.rejected[0], /plainNote/);
const complete = parseCandidateReport(JSON.stringify([baseCandidate]), 3, { strict: true });
assert.equal(complete.candidates.length, 1);

// 2) 旁注相关性：相关提问通过，短促弱相关问题拒绝；有核心锚点且证据足够保留，证据薄则拒绝
const relevant = asideCandidateFit(
  '做小样本记忆实验时，怎样用双盲、揭盲和先定判据的纪律，避免评审提前知道分组？',
  baseCandidate,
);
assert.ok(relevant);
assert.ok(relevant.coreMeaningful.length >= 2);
assert.ok(relevant.overlap >= 3);

assert.equal(
  asideCandidateFit('到最后，本轮运行失败，找原因解决，抓紧了！我要睡觉。', baseCandidate),
  null,
);

const bookmarkCandidate = {
  title: '越权记账与外置记忆：书签的副作用单列',
  idea: '像误交链接给Copilot那样单独记一笔副作用账，收藏这个动作也要单独核账：它只是本机入口，不是云端记忆。',
  plainNote: '这个念头是，收藏更像记在本地的小纸条，不是云端的大账本，换台电脑可能就没了，所以得单列一笔别混着说。',
  recombination: '针对“以后想找它直接一键上去”，把收藏当成需记账的外置记忆。',
};
assert.ok(asideCandidateFit('这事儿先不说了，那就是这个得收藏起来还是怎么的？你帮我弄一下，以后我想找给他哈了，直接一键上去省的还得先先输地址啥的，还是你帮我找还是怎么着？', bookmarkCandidate));

assert.equal(
  asideCandidateFit('帮我看看 GitHub 怎么样？', { title: 'GitHub 命名', idea: '给 GitHub 项目起名。', plainNote: '给项目一个名字。' }),
  null,
);

// 3) 盲评 JSON 严格校验：完整分数通过；缺维度/越界/缺分组拒绝
const validJudge = JSON.stringify({
  scores: {
    A: { structure: 4, counterexample: 3, feasibility: 4, farDomain: 5, total: 4.2 },
    B: { structure: '3', counterexample: 4, feasibility: 4, farDomain: 3, total: 3.6 },
  },
  ranking: ['A', 'B', 'Z'],
  note: '同源匿名自评',
});
const judged = parseJudgeReport(validJudge, ['A', 'B']);
assert.deepEqual(judged.ranking, ['A', 'B']);
assert.equal(judged.scores.B.structure, 3);
assert.equal(judged.scores.A.total, 4.2);
assert.throws(() => parseJudgeReport(JSON.stringify({ scores: { A: { structure: 4 } } }), ['A']), /评分缺失|不在 1–5/);
assert.throws(() => parseJudgeReport(JSON.stringify({ scores: { A: { structure: 4, counterexample: 3, feasibility: 4, farDomain: 5, total: 6 } } }), ['A']), /不在 1–5/);
assert.throws(() => parseJudgeReport(JSON.stringify({ scores: { A: { structure: 4, counterexample: 3, feasibility: 4, farDomain: 5, total: 4 } } }), ['A', 'B']), /缺少 B 组评分/);
assert.throws(() => parseJudgeReport('not json', ['A']), /不是 JSON 对象/);

assert.ok(tokenizeForOverlap('阴轨 回扫').has('c:阴轨'));
  console.log('MitaGleam v0.4.1 lib tests: PASS');
