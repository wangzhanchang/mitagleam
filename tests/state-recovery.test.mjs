import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const bundle = path.resolve(here, '..');
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'mitagleam-state-test-'));
let seq = 0;

function entry(id) {
  return {
    id, at: Date.now(), kind: 'manual', sourceSessionId: 'manual:library',
    title: '恢复测试记忆', text: '这是一条用于验证状态恢复的本地长期素材。',
    sources: [], mappings: [], nextCheck: '', tags: ['manual'],
    useCount: 0, lastUsedAt: null, pinned: true,
  };
}
function validState(extra = {}) {
  return { version: 2, sessions: {}, memory: [], audit: [], ...extra };
}
function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
async function runCase(setup, options = {}) {
  const dir = path.join(tempRoot, 'case' + (++seq));
  const dataDir = path.join(dir, 'data');
  const routes = new Map();
  const eventHandlers = new Map();
  fs.mkdirSync(dataDir, { recursive: true });
  for (const file of ['index.js', 'lib.js', 'package.json']) {
    fs.copyFileSync(path.join(bundle, file), path.join(dir, file));
  }
  setup(dataDir);
  const mod = await import(pathToFileURL(path.join(dir, 'index.js')).href);
  const webServer = {
    register(route) {
      routes.set(route.path, route);
      return () => {};
    },
  };
  mod.apply({
    on(event, handler) { eventHandlers.set(event, handler); },
    effect(fn, label) {
      if (options.routes && String(label || '').includes('routes')) fn();
    },
    get(name) {
      return options.routes && name === 'webServer' ? webServer : undefined;
    },
  });
  return { dataDir, stateFile: path.join(dataDir, 'state.json'), routes, eventHandlers };
}

async function callRoute(route, method, url) {
  return await new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ status: 0, body: null, timeout: true }), 2000);
    const res = {
      writeHead(status) { this.status = status; },
      end(text) {
        clearTimeout(timer);
        let body = null;
        try { body = JSON.parse(text); } catch { body = text; }
        resolve({ status: this.status, body });
      },
    };
    route.handler({ method, url }, res, { principal: { kind: 'owner' } });
  });
}

try {
  // 正常加载：保留数据，写 plugin.loaded，并把上一份有效状态留作自动备份
  const normal = await runCase((dataDir) => {
    fs.writeFileSync(path.join(dataDir, 'state.json'), JSON.stringify(validState({ memory: [entry('mem-normal')] }), null, 2));
  });
  let state = readJson(normal.stateFile);
  assert.equal(state.memory[0].id, 'mem-normal');
  assert.equal(state.audit[0].type, 'plugin.loaded');
  assert.equal(state.audit[0].data.pluginVersion, '1.0.0');
  assert.ok(fs.existsSync(normal.stateFile + '.bak'));
  assert.equal(readJson(normal.stateFile + '.bak').memory[0].id, 'mem-normal');

  // 改名前的严格候选（旧 schema 值）在加载时迁移为现名，历史候选不失效
  const legacyState = validState({
    sessions: {
      'session-legacy': {
        scans: [{
          id: 'scan-legacy', at: Date.now(), status: 'done',
          candidates: [{
            id: 'legacy-c1', schema: 'aiyamaya-candidate-v2', status: 'isolated', createdAt: Date.now(),
            title: '旧候选', idea: '历史严格候选', sources: ['来源'], mappings: [
              { from: '甲', to: '乙', relation: '对应' }, { from: '丙', to: '丁', relation: '对应' },
            ], recombination: '重组', counterexample: '反例', nextCheck: '下一步', risk: '风险', plainNote: '自然短释',
          }],
        }],
      },
    },
  });
  const migrated = await runCase((dataDir) => {
    fs.writeFileSync(path.join(dataDir, 'state.json'), JSON.stringify(legacyState, null, 2));
  });
  const migratedState = readJson(migrated.stateFile);
  assert.equal(migratedState.sessions['session-legacy'].scans[0].candidates[0].schema, 'mitagleam-candidate-v2');

  // 主文件损坏但自动备份有效：保留损坏副本，从备份恢复，不把损坏内容当空状态覆盖
  const corruptRaw = '{"version":2,"sessions":';
  const recovered = await runCase((dataDir) => {
    fs.writeFileSync(path.join(dataDir, 'state.json'), corruptRaw);
    fs.writeFileSync(path.join(dataDir, 'state.json.bak'), JSON.stringify(validState({ memory: [entry('mem-fallback')] }), null, 2));
  });
  state = readJson(recovered.stateFile);
  assert.equal(state.memory[0].id, 'mem-fallback');
  const corruptFiles = fs.readdirSync(recovered.dataDir).filter((name) => name.includes('.corrupt-'));
  assert.equal(corruptFiles.length, 1);
  assert.equal(fs.readFileSync(path.join(recovered.dataDir, corruptFiles[0]), 'utf8'), corruptRaw);
  assert.equal(readJson(recovered.stateFile + '.bak').memory[0].id, 'mem-fallback');
  assert.ok(state.audit.some((item) => item.type === 'state.recovered' && item.data.mode === 'backup'));
  assert.equal(state.audit.find((item) => item.type === 'plugin.loaded').data.recovered, true);

  // 主文件损坏且无备份：不覆盖原文件，保留损坏副本，暂停写入
  const blockedRaw = '{"version":2,"sessions":';
  const blocked = await runCase((dataDir) => {
    fs.writeFileSync(path.join(dataDir, 'state.json'), blockedRaw);
  }, { routes: true });
  assert.equal(fs.readFileSync(blocked.stateFile, 'utf8'), blockedRaw);
  assert.equal(fs.readdirSync(blocked.dataDir).filter((name) => name.includes('.corrupt-')).length, 1);

  // 冻结状态下：GET /state 明确暴露只读与提示，POST 被拒绝，pre-step 不注入旁注
  const stateCall = await callRoute(blocked.routes.get('/__mitagleam/state'), 'GET', '/__mitagleam/state?sessionId=session-test');
  assert.equal(stateCall.status, 200);
  assert.equal(stateCall.body.stateWritable, false);
  assert.match(stateCall.body.stateNotice, /无法解析/);
  assert.ok(stateCall.body.persistError);
  const scanCall = await callRoute(blocked.routes.get('/__mitagleam/scan'), 'POST', '/__mitagleam/scan');
  assert.equal(scanCall.status, 503);
  assert.match(scanCall.body.error, /已暂停写入/);
  const preStep = blocked.eventHandlers.get('agent/pre-step');
  assert.ok(preStep);
  const decision = { kind: 'enter', messages: [{ role: 'user', source: { kind: 'user' }, content: [{ type: 'text', text: '这是一个足够长的测试提问，用来确认冻结状态不会注入旁注。' }] }] };
  let nextCalled = false;
  const result = await preStep(
    { agent: { session: { id: 'session-test' } }, step: 1, turn: 1, signal: { aborted: false } },
    async () => { nextCalled = true; return decision; },
  );
  assert.equal(nextCalled, true);
  assert.equal(result, decision);

  // 仅带 UTF‑8 BOM 的有效状态应被宽容读取，不触发恢复/覆盖
  const bomState = JSON.stringify(validState({ memory: [entry('mem-bom')] }), null, 2);
  const bom = await runCase((dataDir) => {
    fs.writeFileSync(path.join(dataDir, 'state.json'), '\uFEFF' + bomState, 'utf8');
  });
  state = readJson(bom.stateFile);
  assert.equal(state.memory[0].id, 'mem-bom');
  assert.equal(state.audit.find((item) => item.type === 'plugin.loaded').data.recovered, false);
  assert.notEqual(fs.readFileSync(bom.stateFile)[0], 0xEF);
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}

  console.log('MitaGleam v1.0.0 state recovery tests: PASS');
