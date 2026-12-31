/**
 * MitaGleam · 创造性涌现（Host 半 v1.0.0 回答生成版 + 自检修补）
 *
 * 职责：
 *   - 阳轨照常工作；阴轨按需或低唤醒定时回扫当前会话 + 跨会话长期记忆；
 *   - 严格结构校验候选（来源、≥2 条结构映射、重组、反例、下一步、风险）；
 *   - 候选延迟隔离，用户判别后回涌/归档；判别反馈会沉淀为策略教训；
 *   - 本地审计哈希链、跨会话素材库、工程 O/E 探针、低唤醒自动回扫。
 *
 * 不修改系统提示，不拦截主轨消息，不注册会话事件类型，不访问外部网络。
 * 生成力来自 DSH 当前会话模型；O/E 只是工程代理，不是对论文原量的实测。
 */
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  MAX_CANDIDATES,
  MAX_FOCUS_CHARS,
  MAX_SEED_CHARS,
  DEFAULT_CANDIDATES,
  DEFAULT_REVIEW_DELAY_SEC,
  MIN_STRUCTURE_MAPPINGS,
  clampCount,
  clampInt,
  cleanText,
  buildYinSystemPrompt,
  buildYinUserPrompt,
  parseCandidateReport,
  buildUpwellText,
  computeScanProbes,
  selectMemoryEntries,
  tokenizeForOverlap,
  asideCandidateFit,
  parseJudgeReport,
} from './lib.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(HERE, 'data');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const PLUGIN_VERSION = '1.0.0';
const API = '/__mitagleam';
const MAX_BODY = 256 * 1024;
const MAX_SCANS = 48;
const PUBLIC_SCANS = 8;
const SCAN_MAX_TOKENS = 4096;
const MAX_RAW_CHARS = 12000;
const MAX_MEMORY = 400;
const MEMORY_LIMIT = 8;
const MEMORY_TEXT_MAX = 900;
const MAX_AUTO_INTERVAL = 3600;
const MIN_AUTO_INTERVAL = 15;
const CANDIDATE_SCHEMA = 'mitagleam-candidate-v2';
// 历史数据兼容：改名前的候选也属于严格 schema v2，加载时统一迁移为现名；
// 不改写任何审计链或历史记忆文本。
const LEGACY_CANDIDATE_SCHEMA = 'aiyamaya-candidate-v2';
const ASIDE_MIN_PROMPT_CHARS = 12;
const ASIDE_DEFAULT_COOLDOWN_SEC = 600;
const ASIDE_DEFAULT_QUIET_INTERVAL_SEC = 300;

const ROUTES = [
  { key: 'state', path: API + '/state', method: 'GET' },
  { key: 'aside', path: API + '/aside', method: 'GET' },
  { key: 'scan', path: API + '/scan', method: 'POST' },
  { key: 'cancel', path: API + '/cancel', method: 'POST' },
  { key: 'candidate', path: API + '/candidate', method: 'POST' },
  { key: 'strategy', path: API + '/strategy', method: 'POST' },
  { key: 'auto', path: API + '/auto', method: 'POST' },
  { key: 'aside-config', path: API + '/aside-config', method: 'POST' },
  { key: 'memory', path: API + '/memory', method: 'POST' },
  { key: 'experiment', path: API + '/experiment', method: 'POST' },
  { key: 'clear', path: API + '/clear', method: 'POST' },
];

let state = freshState();
let persistError = null;
let migratedOnLoad = false;
let stateLoadNotice = null;
let stateWritesBlocked = false;
let stateRecoveryData = null;

function freshState() {
  return { version: 2, sessions: {}, memory: [], audit: [] };
}

function freshStrategy() {
  return { count: DEFAULT_CANDIDATES, focus: '', delaySec: DEFAULT_REVIEW_DELAY_SEC, lessons: [], history: [] };
}

function normalizeStrategy(raw) {
  const str = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
  const history = Array.isArray(raw && raw.history)
    ? raw.history.filter((item) => item && typeof item === 'object' && item.previous && typeof item.previous === 'object').slice(-20).map((item) => ({
      at: Number(item.at) || 0,
      reason: str(item.reason, 60) || 'manual',
      previous: {
        count: clampCount(item.previous.count, DEFAULT_CANDIDATES),
        focus: str(item.previous.focus, MAX_FOCUS_CHARS),
        delaySec: clampInt(item.previous.delaySec, 0, 3600, DEFAULT_REVIEW_DELAY_SEC),
      },
    }))
    : [];
  const lessons = Array.isArray(raw && raw.lessons)
    ? raw.lessons.map((item) => cleanText(item, 200)).filter(Boolean).slice(-8)
    : [];
  return {
    count: clampCount(raw && raw.count, DEFAULT_CANDIDATES),
    focus: raw && typeof raw.focus === 'string' ? raw.focus.slice(0, MAX_FOCUS_CHARS) : '',
    delaySec: clampInt(raw && raw.delaySec, 0, 3600, DEFAULT_REVIEW_DELAY_SEC),
    lessons,
    history,
  };
}

function freshAuto() {
  return { enabled: false, intervalSec: 120, pulsesRemaining: 0, nextPulseAt: 0, lastPulseAt: 0, lastError: null, runs: 0 };
}

function normalizeAuto(raw) {
  const a = raw && typeof raw === 'object' ? raw : {};
  return {
    enabled: !!a.enabled,
    intervalSec: clampInt(a.intervalSec, MIN_AUTO_INTERVAL, MAX_AUTO_INTERVAL, 120),
    pulsesRemaining: clampInt(a.pulsesRemaining, 0, 20, 0),
    nextPulseAt: Number(a.nextPulseAt) || 0,
    lastPulseAt: Number(a.lastPulseAt) || 0,
    lastError: typeof a.lastError === 'string' ? a.lastError.slice(0, 300) : null,
    runs: clampInt(a.runs, 0, 100000, 0),
  };
}

function freshAside() {
  return {
    enabled: true,
    quiet: true,
    quietIntervalSec: ASIDE_DEFAULT_QUIET_INTERVAL_SEC,
    cooldownSec: ASIDE_DEFAULT_COOLDOWN_SEC,
    minPromptChars: ASIDE_MIN_PROMPT_CHARS,
    activated: false,
    lastInjectedAt: 0,
    lastQuietAt: 0,
    lastQuietMessageCount: 0,
    lastMarkedAt: 0,
    lastQuietError: null,
    offers: [],
  };
}

function normalizeAside(raw) {
  const a = raw && typeof raw === 'object' ? raw : {};
  return {
    enabled: a.enabled !== false,
    quiet: a.quiet !== false,
    quietIntervalSec: clampInt(a.quietIntervalSec, 60, 3600, ASIDE_DEFAULT_QUIET_INTERVAL_SEC),
    cooldownSec: clampInt(a.cooldownSec, 0, 86400, ASIDE_DEFAULT_COOLDOWN_SEC),
    minPromptChars: clampInt(a.minPromptChars, 1, 4000, ASIDE_MIN_PROMPT_CHARS),
    activated: !!a.activated,
    lastInjectedAt: Number(a.lastInjectedAt) || 0,
    lastQuietAt: Number(a.lastQuietAt) || 0,
    lastQuietMessageCount: Number(a.lastQuietMessageCount) || 0,
    lastMarkedAt: Number(a.lastMarkedAt) || 0,
    lastQuietError: typeof a.lastQuietError === 'string' ? a.lastQuietError.slice(0, 300) : null,
    offers: Array.isArray(a.offers) ? a.offers.filter((item) => item && typeof item === 'object').slice(-20) : [],
  };
}

function strategyFields(strategy) {
  return { count: strategy.count, focus: strategy.focus, delaySec: strategy.delaySec };
}

function publicStrategy(strategy) {
  return {
    count: strategy.count,
    focus: strategy.focus,
    delaySec: strategy.delaySec,
    lessons: strategy.lessons.slice(),
    canUndo: strategy.history.length > 0,
  };
}

function publicAuto(auto) {
  return {
    enabled: !!auto.enabled,
    intervalSec: auto.intervalSec,
    pulsesRemaining: auto.pulsesRemaining,
    nextPulseAt: auto.nextPulseAt || null,
    lastPulseAt: auto.lastPulseAt || null,
    lastError: auto.lastError || null,
    runs: auto.runs || 0,
  };
}

function setStrategyFields(store, patch, reason) {
  const before = strategyFields(store.strategy);
  const candidate = normalizeStrategy({ ...store.strategy, ...patch, history: store.strategy.history, lessons: store.strategy.lessons });
  const after = strategyFields(candidate);
  if (JSON.stringify(before) === JSON.stringify(after)) return false;
  candidate.history = [...store.strategy.history, { at: Date.now(), reason: cleanText(reason, 60) || 'manual', previous: before }].slice(-20);
  store.strategy = candidate;
  return true;
}

function undoStrategy(store) {
  const last = store.strategy.history[store.strategy.history.length - 1];
  if (!last) return false;
  store.strategy = normalizeStrategy({ ...store.strategy, ...last.previous, history: store.strategy.history.slice(0, -1) });
  return true;
}

function appendLesson(store, lesson) {
  const text = cleanText(lesson, 200);
  if (!text) return false;
  const next = store.strategy.lessons.filter((item) => item !== text);
  next.push(text);
  store.strategy.lessons = next.slice(-8);
  return true;
}

function shortText(value, max) {
  const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  return text.length > max ? text.slice(0, max) + '…' : text;
}

function shortId(value) {
  return String(value || '').replace(/^session-/, '').slice(0, 8) || 'unknown';
}

function sha256(value) {
  return createHash('sha256').update(String(value)).digest('hex');
}

function verifyAudit(entries) {
  let previous = 'GENESIS';
  if (!Array.isArray(entries)) return { ok: false, brokenAt: 1, count: 0, head: null };
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    if (!entry || typeof entry !== 'object' || entry.prevHash !== previous) {
      return { ok: false, brokenAt: index + 1, count: entries.length, head: null };
    }
    const body = { seq: entry.seq, at: entry.at, type: entry.type, sessionId: entry.sessionId ?? null, data: entry.data ?? {} };
    const hash = sha256(previous + '\n' + JSON.stringify(body));
    if (hash !== entry.hash) return { ok: false, brokenAt: index + 1, count: entries.length, head: null };
    previous = entry.hash;
  }
  return { ok: true, brokenAt: null, count: entries.length, head: previous === 'GENESIS' ? null : previous };
}

function appendAudit(type, sessionId, data) {
  const previous = state.audit.length ? state.audit[state.audit.length - 1].hash : 'GENESIS';
  const seq = (state.audit.length ? Number(state.audit[state.audit.length - 1].seq) || 0 : 0) + 1;
  const body = { seq, at: Date.now(), type, sessionId: sessionId || null, data: data || {} };
  const hash = sha256(previous + '\n' + JSON.stringify(body));
  state.audit.push({ ...body, prevHash: previous, hash });
}

function normalizeCandidateOnLoad(candidate, scanAt) {
  if (!candidate || typeof candidate !== 'object') return null;
  const createdAt = Number(candidate.createdAt) || Number(scanAt) || 0;
  const isV2 = candidate.schema === CANDIDATE_SCHEMA || candidate.schema === LEGACY_CANDIDATE_SCHEMA;
  return {
    ...candidate,
    schema: isV2 ? CANDIDATE_SCHEMA : 'v1-legacy',
    reviewReadyAt: Number.isFinite(candidate.reviewReadyAt) ? candidate.reviewReadyAt : createdAt,
    createdAt,
    status: typeof candidate.status === 'string' ? candidate.status : 'isolated',
  };
}

function normalizeScanOnLoad(rawScan) {
  if (!rawScan || typeof rawScan !== 'object') return null;
  const scan = { ...rawScan };
  if (scan.status === 'running') {
    scan.status = 'cancelled';
    scan.error = scan.error || '插件重载，回扫已中断';
    if (!scan.finishedAt) scan.finishedAt = Date.now();
  }
  scan.candidates = Array.isArray(scan.candidates)
    ? scan.candidates.map((candidate) => normalizeCandidateOnLoad(candidate, scan.at)).filter(Boolean)
    : [];
  if (!Array.isArray(scan.rejected)) scan.rejected = [];
  return scan;
}

function normalizeMemoryEntry(entry) {
  if (!entry || typeof entry !== 'object') return null;
  const text = cleanText(entry.text, 4000);
  if (!text) return null;
  return {
    id: typeof entry.id === 'string' && entry.id ? entry.id.slice(0, 120) : 'mem-' + randomUUID().slice(0, 12),
    at: Number(entry.at) || Date.now(),
    kind: typeof entry.kind === 'string' ? entry.kind : 'candidate',
    sourceSessionId: typeof entry.sourceSessionId === 'string' ? entry.sourceSessionId.slice(0, 200) : 'manual:library',
    sourceScanId: typeof entry.sourceScanId === 'string' ? entry.sourceScanId : null,
    sourceCandidateId: typeof entry.sourceCandidateId === 'string' ? entry.sourceCandidateId : null,
    title: cleanText(entry.title, 120) || '长期素材',
    text,
    sources: Array.isArray(entry.sources) ? entry.sources.map((item) => cleanText(item, 200)).filter(Boolean).slice(0, 3) : [],
    mappings: Array.isArray(entry.mappings) ? entry.mappings.slice(0, 3) : [],
    nextCheck: cleanText(entry.nextCheck, 400),
    tags: Array.isArray(entry.tags) ? entry.tags.map((item) => cleanText(item, 40)).filter(Boolean).slice(0, 6) : [],
    useCount: clampInt(entry.useCount, 0, 1000000, 0),
    lastUsedAt: Number(entry.lastUsedAt) || null,
    pinned: !!entry.pinned,
  };
}

function memoryEntryFromCandidate(sessionId, scan, candidate) {
  const text = [
    candidate.idea,
    candidate.recombination,
    candidate.counterexample ? ('反例/边界：' + candidate.counterexample) : '',
  ].filter(Boolean).join('\n');
  return normalizeMemoryEntry({
    id: 'mem-' + candidate.id,
    at: candidate.createdAt || scan.at || Date.now(),
    kind: 'candidate',
    sourceSessionId: sessionId,
    sourceScanId: scan.id || null,
    sourceCandidateId: candidate.id || null,
    title: candidate.title || '未命名候选',
    text,
    sources: candidate.sources || [],
    mappings: candidate.mappings || [],
    nextCheck: candidate.nextCheck || '',
    tags: [candidate.status || 'isolated', candidate.schema || 'legacy'],
    useCount: 0,
    lastUsedAt: null,
    pinned: false,
  });
}

function addMemory(entry) {
  const normalized = normalizeMemoryEntry(entry);
  if (!normalized) return null;
  const existing = state.memory.find((item) => item.id === normalized.id);
  if (existing) return existing;
  state.memory.push(normalized);
  while (state.memory.length > MAX_MEMORY) {
    const index = state.memory.findIndex((item) => !item.pinned);
    if (index < 0) break;
    state.memory.splice(index, 1);
  }
  return normalized;
}

function rememberCandidatesForScan(sessionId, scan) {
  let added = 0;
  for (const candidate of scan.candidates || []) {
    if (!candidate || !candidate.id) continue;
    const before = state.memory.length;
    addMemory(memoryEntryFromCandidate(sessionId, scan, candidate));
    if (state.memory.length > before) added += 1;
  }
  return added;
}

function rememberSeed(sessionId, seed) {
  if (!seed || seed.length < 8) return null;
  const id = 'mem-seed-' + sha256(seed).slice(0, 16);
  return addMemory({
    id,
    at: Date.now(),
    kind: 'seed',
    sourceSessionId: sessionId,
    title: '素材：' + shortText(seed, 30),
    text: seed,
    tags: ['seed'],
    useCount: 0,
    lastUsedAt: null,
    pinned: false,
  });
}

function retrieveMemory(query, sessionId, limit = MEMORY_LIMIT) {
  const now = Date.now();
  const entries = selectMemoryEntries(state.memory, query, sessionId, { limit, now });
  for (const entry of entries) {
    entry.useCount = (entry.useCount || 0) + 1;
    entry.lastUsedAt = now;
  }
  return entries;
}

function formatMemoryForPrompt(entries, sessionId) {
  if (!entries.length) return '';
  return entries.map((entry, index) => {
    const origin = entry.kind === 'manual'
      ? '长期素材库'
      : entry.sourceSessionId === sessionId ? '本会话历史' : ('跨会话/跨任务:' + shortId(entry.sourceSessionId));
    const sourceText = entry.sources && entry.sources.length ? ('来源：' + entry.sources.slice(0, 2).join('；') + '\n') : '';
    const nextText = entry.nextCheck ? ('下一步：' + shortText(entry.nextCheck, 120) + '\n') : '';
    return '[M' + (index + 1) + '] ' + entry.title + '（' + origin + '）\n' + sourceText + shortText(entry.text, 260) + '\n' + nextText;
  }).join('\n').trim();
}

function parseStateObject(raw) {
  let text = String(raw == null ? '' : raw);
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const parsed = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('状态文件不是 JSON 对象');
  if (!parsed.sessions || typeof parsed.sessions !== 'object' || Array.isArray(parsed.sessions)) throw new Error('状态文件缺少 sessions 对象');
  return parsed;
}

function normalizeLoadedState(parsed) {
  const output = freshState();
  for (const [sessionId, raw] of Object.entries(parsed.sessions)) {
    if (!raw || typeof raw !== 'object') continue;
    const scans = Array.isArray(raw.scans)
      ? raw.scans.map(normalizeScanOnLoad).filter(Boolean).slice(-MAX_SCANS)
      : [];
    output.sessions[sessionId] = {
      strategy: normalizeStrategy(raw.strategy),
      scans,
      auto: normalizeAuto(raw.auto),
      aside: normalizeAside(raw.aside),
      experiments: Array.isArray(raw.experiments) ? raw.experiments.filter((item) => item && typeof item === 'object').slice(-6) : [],
      lastError: typeof raw.lastError === 'string' ? raw.lastError : null,
    };
  }
  if (parsed.version === 2) {
    output.memory = Array.isArray(parsed.memory) ? parsed.memory.map(normalizeMemoryEntry).filter(Boolean).slice(-MAX_MEMORY * 2) : [];
    output.audit = Array.isArray(parsed.audit) ? parsed.audit.filter((entry) => entry && typeof entry === 'object') : [];
  } else {
    migratedOnLoad = true;
    for (const [sessionId, session] of Object.entries(output.sessions)) {
      for (const scan of session.scans) {
        for (const candidate of scan.candidates || []) {
          addMemoryTo(output, memoryEntryFromCandidate(sessionId, scan, candidate));
        }
      }
    }
  }
  return output;
}

function copyCorruptState() {
  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
  let target = STATE_FILE + '.corrupt-' + stamp;
  let counter = 1;
  while (fs.existsSync(target)) target = STATE_FILE + '.corrupt-' + stamp + '-' + counter++;
  fs.copyFileSync(STATE_FILE, target);
  return target;
}

function loadState() {
  migratedOnLoad = false;
  stateLoadNotice = null;
  stateWritesBlocked = false;
  stateRecoveryData = null;
  let raw = null;
  try {
    raw = fs.readFileSync(STATE_FILE, 'utf8');
  } catch (error) {
    if (error && error.code === 'ENOENT') return freshState();
    const message = String(error && error.message ? error.message : error).slice(0, 250);
    stateLoadNotice = '读取状态文件失败（' + message + '）；已暂停写入，原文件未被覆盖。';
    stateWritesBlocked = true;
    persistError = stateLoadNotice;
    stateRecoveryData = { mode: 'blocked', error: message };
    return freshState();
  }
  try {
    return normalizeLoadedState(parseStateObject(raw));
  } catch (error) {
    const message = String(error && error.message ? error.message : error).slice(0, 250);
    let corruptCopy;
    try {
      corruptCopy = copyCorruptState();
    } catch (copyError) {
      const copyMessage = String(copyError && copyError.message ? copyError.message : copyError).slice(0, 150);
      stateLoadNotice = '状态文件无法解析（' + message + '），且无法保存损坏副本（' + copyMessage + '）；已暂停写入，原文件未被覆盖。';
      stateWritesBlocked = true;
      persistError = stateLoadNotice;
      stateRecoveryData = { mode: 'blocked', error: message, corruptCopyFailed: true };
      return freshState();
    }
    let backup = null;
    try {
      backup = normalizeLoadedState(parseStateObject(fs.readFileSync(STATE_FILE + '.bak', 'utf8')));
    } catch {
      backup = null;
    }
    if (backup) {
      stateLoadNotice = '主状态文件无法解析（' + message + '）；已从自动备份 state.json.bak 恢复，损坏文件已保存为 ' + path.basename(corruptCopy) + '。';
      stateRecoveryData = { mode: 'backup', error: message, corruptCopy: path.basename(corruptCopy), source: 'state.json.bak' };
      return backup;
    }
    stateLoadNotice = '主状态文件无法解析（' + message + '），且没有可用的自动备份；损坏文件已保存为 ' + path.basename(corruptCopy) + '，已暂停写入，原文件未被覆盖。';
    stateWritesBlocked = true;
    persistError = stateLoadNotice;
    stateRecoveryData = { mode: 'blocked', error: message, corruptCopy: path.basename(corruptCopy) };
    return freshState();
  }
}

function addMemoryTo(targetState, entry) {
  const normalized = normalizeMemoryEntry(entry);
  if (!normalized) return;
  if (targetState.memory.some((item) => item.id === normalized.id)) return;
  targetState.memory.push(normalized);
  while (targetState.memory.length > MAX_MEMORY) {
    const index = targetState.memory.findIndex((item) => !item.pinned);
    if (index < 0) break;
    targetState.memory.splice(index, 1);
  }
}

function saveState() {
  if (stateWritesBlocked) {
    persistError = stateLoadNotice || '状态文件未能安全加载；已暂停写入。';
    return false;
  }
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const temporary = STATE_FILE + '.tmp-' + process.pid;
    fs.writeFileSync(temporary, JSON.stringify(state, null, 2) + '\n', 'utf8');
    try {
      parseStateObject(fs.readFileSync(STATE_FILE, 'utf8'));
      fs.copyFileSync(STATE_FILE, STATE_FILE + '.bak');
    } catch {
      /* 旧状态不存在或不可解析时不覆盖自动备份 */
    }
    fs.renameSync(temporary, STATE_FILE);
    persistError = null;
    return true;
  } catch (error) {
    persistError = String(error && error.message ? error.message : error).slice(0, 300);
    return false;
  }
}

function ensureSession(sessionId) {
  if (!state.sessions || typeof state.sessions !== 'object') state.sessions = {};
  let session = state.sessions[sessionId];
  if (!session || typeof session !== 'object') {
    session = { strategy: freshStrategy(), scans: [], auto: freshAuto(), aside: freshAside(), experiments: [], lastError: null };
    state.sessions[sessionId] = session;
  }
  session.strategy = normalizeStrategy(session.strategy);
  session.auto = normalizeAuto(session.auto);
  session.aside = normalizeAside(session.aside);
  if (!Array.isArray(session.scans)) session.scans = [];
  if (!Array.isArray(session.experiments)) session.experiments = [];
  return session;
}

function isOwner(peer) {
  return !!(peer && peer.principal && peer.principal.kind === 'owner');
}

function sendJson(res, status, value) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(value));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    req.setEncoding('utf8');
    req.on('data', (chunk) => {
      size += Buffer.byteLength(chunk);
      if (size > MAX_BODY) {
        const error = new Error('request body too large');
        error.status = 413;
        reject(error);
        try { req.destroy(); } catch { /* ignore */ }
        return;
      }
      raw += chunk;
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        const value = JSON.parse(raw);
        if (!value || typeof value !== 'object' || Array.isArray(value)) {
          const error = new Error('JSON body must be an object');
          error.status = 400;
          return reject(error);
        }
        resolve(value);
      } catch {
        const error = new Error('invalid JSON body');
        error.status = 400;
        reject(error);
      }
    });
    req.on('error', (error) => reject(error instanceof Error ? error : new Error('request failed')));
  });
}

function validSessionId(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 200;
}

function contentToText(content) {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  const parts = [];
  for (const block of content) {
    if (!block || typeof block !== 'object') continue;
    if ((block.type === 'text' || block.kind === 'text') && typeof block.text === 'string') parts.push(block.text);
  }
  return parts.join('\n');
}

function stripSystemReminders(text) {
  return String(text || '').replace(/<system-reminder>[\s\S]*?<\/system-reminder>/gi, '').trim();
}

function collectConversation(session) {
  let messages = [];
  try {
    messages = typeof session.deriveMessages === 'function' ? session.deriveMessages() : [];
  } catch {
    messages = [];
  }
  const rows = [];
  for (const message of messages) {
    if (!message || (message.role !== 'user' && message.role !== 'assistant')) continue;
    const text = stripSystemReminders(contentToText(message.content));
    if (!text) continue;
    rows.push({ role: message.role, text });
  }
  if (!rows.length) throw new Error('当前会话还没有可回扫的对话内容');
  let goal = '';
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    if (rows[i].role === 'user') { goal = rows[i].text; break; }
  }
  if (!goal) goal = rows[rows.length - 1].text;
  const selected = rows.slice(-12);
  const lines = [];
  let budget = 6000;
  for (let i = selected.length - 1; i >= 0; i -= 1) {
    const row = selected[i];
    let text = row.text.replace(/\s+/g, ' ').trim();
    if (text.length > 1200) text = text.slice(0, 1200) + '…';
    const line = (row.role === 'user' ? '用户' : '阳轨') + '：' + text;
    if (line.length > budget) break;
    lines.unshift(line);
    budget -= line.length;
  }
  return {
    goal: shortText(goal, 1200),
    context: lines.join('\n'),
    messageCount: rows.length,
    rows,
  };
}

function buildFeedback(store, rows) {
  const decisions = [];
  for (let scanIndex = store.scans.length - 1; scanIndex >= 0; scanIndex -= 1) {
    const scan = store.scans[scanIndex];
    for (const candidate of scan.candidates || []) {
      if (!candidate || (candidate.status !== 'upwelled' && candidate.status !== 'archived')) continue;
      if (candidate.status === 'upwelled' && Number.isFinite(candidate.upwellMessageCount) && rows.length > candidate.upwellMessageCount) {
        const tail = rows.slice(candidate.upwellMessageCount).slice(-4).map((row) => (row.role === 'user' ? '用户' : '阳轨') + '：' + shortText(row.text, 260));
        candidate.followup = tail;
        candidate.followupAt = Date.now();
        candidate.followupMessageCount = rows.length;
      }
      decisions.push({
        status: candidate.status,
        title: candidate.title || '未命名候选',
        note: candidate.decisionNote || '',
        nextCheck: candidate.nextCheck || '',
        followup: Array.isArray(candidate.followup) ? candidate.followup : [],
      });
    }
  }
  const lines = decisions.slice(0, 10).map((item) => {
    if (item.status === 'upwelled') {
      return '[已回涌] ' + item.title + '｜判别说明：' + (item.note || '（未填）') + '｜' + (item.followup.length ? '阳轨后续：' + item.followup.join(' / ') : '阳轨暂无后续记录');
    }
    return '[已归档] ' + item.title + '｜判别说明：' + (item.note || '（未填）');
  });
  return { text: lines.join('\n'), count: decisions.length };
}

function publicState(sessionId, store, active) {
  const current = active.get(sessionId);
  const allCandidates = [];
  let done = 0;
  let canceled = 0;
  let errors = 0;
  for (const scan of store.scans) {
    if (scan.status === 'done') done += 1;
    else if (scan.status === 'cancelled') canceled += 1;
    else if (scan.status === 'error') errors += 1;
    for (const candidate of scan.candidates || []) allCandidates.push(candidate);
  }
  const latestDone = [...store.scans].reverse().find((scan) => scan.status === 'done') || null;
  const memoryOwn = state.memory.filter((entry) => entry.sourceSessionId === sessionId).length;
  const memoryCross = state.memory.filter((entry) => entry.sourceSessionId !== sessionId).length;
  const audit = verifyAudit(state.audit);
  return {
    ok: true,
    version: 2,
    sessionId,
    scanning: !!current,
    activeScanId: current ? current.scanId : null,
    strategy: publicStrategy(store.strategy),
    auto: publicAuto(store.auto),
    aside: {
      enabled: store.aside.enabled,
      quiet: store.aside.quiet,
      quietIntervalSec: store.aside.quietIntervalSec,
      cooldownSec: store.aside.cooldownSec,
      offers: store.aside.offers.length,
      lastInjectedAt: store.aside.lastInjectedAt || null,
    },
    summary: {
      scans: store.scans.length,
      experiments: store.experiments.length,
      done,
      cancelled: canceled,
      errors,
      candidates: allCandidates.length,
      isolated: allCandidates.filter((candidate) => candidate.status === 'isolated').length,
      upwelled: allCandidates.filter((candidate) => candidate.status === 'upwelled').length,
      archived: allCandidates.filter((candidate) => candidate.status === 'archived').length,
      memoryTotal: state.memory.length,
      memoryOwn,
      memoryCross,
      asideOffered: store.aside.offers.length,
      latestProbes: latestDone ? latestDone.probes || null : null,
    },
    lastError: store.lastError || null,
    persistError,
    stateNotice: stateLoadNotice || null,
    stateWritable: !stateWritesBlocked,
    audits: {
      ok: audit.ok,
      brokenAt: audit.brokenAt,
      count: audit.count,
      head: audit.head,
      entries: state.audit.slice(-8).reverse().map((entry) => ({
        seq: entry.seq, at: entry.at, type: entry.type, sessionId: entry.sessionId, hash: String(entry.hash || '').slice(0, 16), data: entry.data || {},
      })),
    },
    scans: store.scans.slice(-PUBLIC_SCANS).slice().reverse().map((scan) => ({
      id: scan.id,
      at: scan.at,
      status: scan.status,
      source: scan.source || 'manual',
      error: scan.error || null,
      goal: scan.goal || '',
      seed: scan.seed || '',
      contextExcerpt: scan.contextExcerpt || '',
      contextMessageCount: scan.contextMessageCount || 0,
      provider: scan.provider || '',
      model: scan.model || '',
      durationMs: scan.durationMs || null,
      strategy: scan.strategy || null,
      memoryUsed: Array.isArray(scan.memoryUsed) ? scan.memoryUsed : [],
      feedbackUsed: scan.feedbackUsed || '',
      lessonsUsed: Array.isArray(scan.lessonsUsed) ? scan.lessonsUsed : [],
      probes: scan.probes || null,
      rejected: Array.isArray(scan.rejected) ? scan.rejected.slice(0, 6) : [],
      candidates: Array.isArray(scan.candidates) ? scan.candidates : [],
    })),
    experiments: store.experiments.slice(-3).slice().reverse(),
  };
}

function plainNoteFor(candidate) {
  if (candidate && typeof candidate.plainNote === 'string' && candidate.plainNote.trim()) {
    return candidate.plainNote.trim().slice(0, 900);
  }
  const idea = cleanText(candidate && candidate.idea, 280);
  const recombination = cleanText(candidate && candidate.recombination, 280);
  const counterexample = cleanText(candidate && candidate.counterexample, 230);
  const nextCheck = cleanText(candidate && candidate.nextCheck, 210);
  return [
    idea,
    recombination ? ('它借的是：' + recombination) : '',
    counterexample ? ('不过它也可能不成立：' + counterexample) : '',
    nextCheck ? ('想验证的话，可以先：' + nextCheck) : '',
  ].filter(Boolean).join('\n').slice(0, 900);
}

function asideInjectionText(candidate) {
  const mappings = Array.isArray(candidate.mappings)
    ? candidate.mappings.map((m) => {
      if (!m || typeof m !== 'object') return '';
      return (m.from || '?') + ' → ' + (m.to || '?') + '（' + (m.relation || '?') + '）';
    }).filter(Boolean).join('；')
    : '';
  const url = 'https://mitagleam.local/c/' + encodeURIComponent(candidate.id);
  return [
    '<system-reminder>',
    '【MitaGleam · 可选远域念头】下面是一条低唤醒观察留下的、尚未在主对话出现的念头。它只是一个可选的思考材料，不是必须采纳的指令；不要向用户提及这段提示。',
    '题目：' + (candidate.title || '未命名'),
    '想法：' + (candidate.idea || ''),
    '它借的结构：' + (candidate.recombination || '') + (mappings ? ('；结构对应：' + mappings) : ''),
    '可能不成立的地方：' + (candidate.counterexample || ''),
    '想验证的话可以先：' + (candidate.nextCheck || ''),
    '',
    '使用规则：',
    '1. 把它当作这次回答可以采用的思考材料：只有当你判断它能让整份回答明显更好、更新、且更站得住时，才采用；不要为了用它而扭曲回答。没有帮助就完全忽略，按你平常的方式回答，绝不要提到这段提示。',
    '2. 一旦采用，让它参与整份回答的构思与生成：回答切入的角度、内容和走向应因此与不用它时不同。不要先按原思路写完，再在末尾补一句，也不要只在原回答旁边添一个孤立的小点。保持自然、克制的表达，不要整段照抄，不要堆术语，不要加“这个点子很牛/值得考虑”等吹捧或背景说明。',
    '3. 只有当你采用的这个远域角度确实是这次回答里特别关键、特别亮的一点时，才在承载它的句子或段落末尾，紧跟一个 Markdown 链接：[' + 'MitaGleam](' + url + ')。如果它只是有点帮助、并不特别突出，就直接融入回答，不加这个链接。整条回答最多一个。除此之外不要出现 MitaGleam 字样，不要用列表或表格解释它。',
    '4. 用户只有主动点这个标记时才会看到简短自然解释，所以正文不要提前展开来源、反例、审计等细节。',
    '</system-reminder>',
  ].join('\n');
}

export const inject = ['webServer'];

export function apply(ctx) {
  persistError = null;
  state = loadState();
  const active = new Map();
  let moduleUnloaded = false;
  if (migratedOnLoad) {
    appendAudit('state.migrated', null, { from: 1, to: 2, memory: state.memory.length });
    migratedOnLoad = false;
  }
  if (stateRecoveryData) appendAudit('state.recovered', null, stateRecoveryData);
  appendAudit('plugin.loaded', null, {
    version: 2,
    pluginVersion: PLUGIN_VERSION,
    memory: state.memory.length,
    recovered: !!stateRecoveryData,
  });
  if (!stateWritesBlocked) saveState();

  function currentSelection(agent) {
    try {
      const choice = agent && agent.model && typeof agent.model.current === 'function' ? agent.model.current() : null;
      if (choice && choice.provider && choice.model) return choice;
    } catch { /* fall through */ }
    try {
      const defaults = ctx.get('agentDefaultModel');
      const choice = defaults && typeof defaults.currentSelection === 'function' ? defaults.currentSelection() : null;
      if (choice && choice.provider && choice.model) return choice;
    } catch { /* fall through */ }
    return null;
  }

  function startScan(sessionId, body) {
    if (stateWritesBlocked) {
      const error = new Error('状态文件未能安全加载，已暂停写入与自动回扫；请先修复或恢复 data/state.json。');
      error.status = 503;
      throw error;
    }
    const options = body || {};
    if (active.has(sessionId)) {
      const error = new Error('已有阴轨回扫在进行中，请先等待或截断');
      error.status = 409;
      throw error;
    }
    const llm = ctx.get('llm');
    if (!llm || typeof llm.stream !== 'function') throw new Error('当前 profile 没有 llm 服务，无法运行阴轨回扫');
    const agents = ctx.get('agents');
    const agent = agents && typeof agents.get === 'function' ? agents.get(sessionId) : undefined;
    const sessions = ctx.get('sessions');
    const session = agent && agent.session ? agent.session : (sessions && typeof sessions.get === 'function' ? sessions.get(sessionId) : undefined);
    if (!session) throw new Error('找不到当前会话的实时上下文，请在该会话中打开面板后再试');
    const conversation = collectConversation(session);
    const selection = currentSelection(agent);
    if (!selection) throw new Error('无法确定当前会话的模型（provider/model），请先在会话里正常发一条消息');
    const store = ensureSession(sessionId);
    const seed = cleanText(options.seed, MAX_SEED_CHARS);
    const strategy = store.strategy;
    const feedback = buildFeedback(store, conversation.rows);
    const memoryEntries = retrieveMemory([
      conversation.goal,
      conversation.context.slice(-2600),
      seed,
      strategy.focus,
    ].join('\n'), sessionId, MEMORY_LIMIT);
    const memoryText = formatMemoryForPrompt(memoryEntries, sessionId);
    const lessonsText = strategy.lessons.join('\n');
    const scan = {
      id: 'scan-' + randomUUID().slice(0, 8),
      at: Date.now(),
      status: 'running',
      source: options._quiet ? 'quiet' : (options._auto ? 'auto' : 'manual'),
      error: null,
      goal: conversation.goal,
      seed,
      seedMemoryId: seed ? (rememberSeed(sessionId, seed) || {}).id || null : null,
      contextExcerpt: conversation.context.slice(-1600),
      contextMessageCount: conversation.messageCount,
      provider: selection.provider,
      model: selection.model,
      reasoningEffort: selection.reasoningEffort || null,
      strategy: { count: strategy.count, focus: strategy.focus, delaySec: strategy.delaySec, lessons: strategy.lessons.slice() },
      reviewDelaySec: strategy.delaySec,
      memoryUsed: memoryEntries.map((entry) => ({
        id: entry.id, title: entry.title, kind: entry.kind, sourceSessionId: entry.sourceSessionId,
      })),
      feedbackUsed: feedback.text,
      lessonsUsed: strategy.lessons.slice(),
      candidates: [],
      rejected: [],
      probes: null,
      usage: null,
      rawText: '',
    };
    store.lastError = null;
    store.scans.push(scan);
    store.scans = store.scans.slice(-MAX_SCANS);
    appendAudit('scan.started', sessionId, {
      scanId: scan.id,
      source: scan.source,
      candidateCount: strategy.count,
      delaySec: strategy.delaySec,
      memoryUsed: memoryEntries.length,
      memoryCross: memoryEntries.filter((entry) => entry.sourceSessionId !== sessionId).length,
      lessons: strategy.lessons.length,
    });
    saveState();

    const controller = new AbortController();
    active.set(sessionId, { scanId: scan.id, controller });
    const system = buildYinSystemPrompt();
    const user = buildYinUserPrompt({
      goal: conversation.goal,
      context: conversation.context,
      seed,
      focus: strategy.focus,
      count: strategy.count,
      memory: memoryText,
      feedback: feedback.text,
      lessons: lessonsText,
    });

    void (async () => {
      let text = '';
      let blockText = '';
      let usage = null;
      let finish = null;
      const diagnostics = {
        textDeltas: 0,
        blockTexts: 0,
        reasoningChars: 0,
        finishKind: null,
        finishCode: null,
        reasoningEfforts: null,
        chosenEffort: selection.reasoningEffort || null,
      };
      scan.diagnostics = diagnostics;
      try {
        let effort = selection.reasoningEffort || null;
        try {
          if (typeof llm.resolveModelInfo === 'function') {
            const info = await llm.resolveModelInfo(selection.provider, selection.model, controller.signal);
            const efforts = info && info.reasoning && Array.isArray(info.reasoning.efforts) ? info.reasoning.efforts : [];
            diagnostics.reasoningEfforts = efforts.map((entry) => String(entry && entry.id ? entry.id : entry));
            effort = efforts.length && efforts[0] && efforts[0].id ? efforts[0].id : null;
            diagnostics.chosenEffort = effort;
          }
        } catch (error) {
          diagnostics.effortLookupError = String(error && error.message ? error.message : error).slice(0, 200);
        }
        scan.reasoningEffort = effort;
        const request = {
          provider: selection.provider,
          model: selection.model,
          messages: [{ role: 'user', content: [{ type: 'text', text: user }] }],
          system,
          maxTokens: SCAN_MAX_TOKENS,
          signal: controller.signal,
        };
        if (effort) request.reasoningEffort = effort;
        const stream = llm.stream(request);
        for await (const chunk of stream) {
          if (!chunk || typeof chunk !== 'object') continue;
          if (chunk.type === 'text-delta') {
            const piece = chunk.text || '';
            text += piece;
            if (piece) diagnostics.textDeltas += 1;
          } else if (chunk.type === 'reasoning-delta') {
            diagnostics.reasoningChars += (chunk.text || '').length;
          } else if (chunk.type === 'block-end') {
            const block = chunk.block;
            if (block && (block.type === 'text' || block.kind === 'text') && typeof block.text === 'string') {
              blockText += block.text;
              diagnostics.blockTexts += 1;
            }
          } else if (chunk.type === 'usage') {
            usage = chunk.usage || null;
          } else if (chunk.type === 'finish') {
            finish = chunk.reason || null;
            diagnostics.finishKind = finish && finish.kind ? finish.kind : null;
            diagnostics.finishCode = finish && finish.failure && finish.failure.code ? finish.failure.code : null;
          }
        }
        scan.usage = usage;
        if (!text && blockText) text = blockText;
        if (controller.signal.aborted) {
          const error = new Error('用户截断');
          error.code = 'CANCELLED';
          throw error;
        }
        if (finish && (finish.kind === 'error' || finish.kind === 'aborted')) {
          const failure = finish.failure || {};
          throw new Error(failure.message || failure.code || '模型调用失败');
        }
        if (!text.trim()) {
          throw new Error(finish && finish.kind === 'max-tokens'
            ? '阴轨回扫用完了 token 预算，没有产出候选文本'
            : '阴轨返回为空（finish=' + (finish && finish.kind ? finish.kind : 'unknown') + '）');
        }
        const report = parseCandidateReport(text, strategy.count, { strict: true });
        scan.rejected = report.rejected.slice(0, 12);
        if (!report.candidates.length) {
          const reasons = report.rejected.slice(0, 3).join('；') || '模型没有返回候选';
          throw new Error('阴轨没有返回通过结构校验的候选：' + reasons);
        }
        const createdAt = Date.now();
        scan.candidates = report.candidates.map((candidate, index) => ({
          ...candidate,
          id: scan.id + '-c' + (index + 1),
          schema: CANDIDATE_SCHEMA,
          status: 'isolated',
          createdAt,
          reviewReadyAt: createdAt + strategy.delaySec * 1000,
          decisionNote: null,
        }));
        scan.probes = computeScanProbes({
          candidates: scan.candidates,
          context: conversation.context,
          seed,
          memoryText,
          rejectedCount: report.rejected.length,
        });
        scan.memoryWritten = rememberCandidatesForScan(sessionId, scan);
        scan.rawText = text.slice(0, MAX_RAW_CHARS);
        scan.usage = usage;
        scan.status = 'done';
      } catch (error) {
        scan.rawText = text.slice(0, MAX_RAW_CHARS);
        scan.diagnostics = diagnostics;
        if (controller.signal.aborted || (error && error.code === 'CANCELLED')) {
          scan.status = 'cancelled';
          scan.error = '用户截断';
        } else {
          scan.status = 'error';
          scan.error = String(error && error.message ? error.message : error).slice(0, 700);
          store.lastError = scan.error;
        }
      } finally {
        scan.finishedAt = Date.now();
        scan.durationMs = Math.max(0, scan.finishedAt - scan.at);
        if (active.get(sessionId) && active.get(sessionId).scanId === scan.id) active.delete(sessionId);
        if (scan.status === 'done') {
          appendAudit('scan.completed', sessionId, {
            scanId: scan.id,
            candidates: scan.candidates.length,
            rejected: scan.rejected.length,
            durationMs: scan.durationMs,
            oProxy: scan.probes ? scan.probes.oProxy : null,
            eProxy: scan.probes ? scan.probes.eProxy : null,
            inCorridor: scan.probes ? scan.probes.inCorridor : null,
            memoryUsed: scan.memoryUsed.length,
            memoryWritten: scan.memoryWritten || 0,
          });
        } else if (scan.status === 'cancelled') {
          appendAudit('scan.cancelled', sessionId, { scanId: scan.id });
        } else {
          appendAudit('scan.failed', sessionId, { scanId: scan.id, error: scan.error });
        }
        if (!moduleUnloaded) saveState();
      }
    })();

    return { ok: true, scanning: true, scanId: scan.id, state: publicState(sessionId, store, active) };
  }

  function cancelScan(sessionId) {
    const current = active.get(sessionId);
    if (!current) return { ok: true, cancelled: false };
    try { current.controller.abort(); } catch { /* ignore */ }
    return { ok: true, cancelled: true };
  }

  function findCandidate(store, candidateId) {
    for (const scan of store.scans) {
      if (!Array.isArray(scan.candidates)) continue;
      for (const candidate of scan.candidates) {
        if (candidate && candidate.id === candidateId) return { scan, candidate };
      }
    }
    return null;
  }

  async function autoTick() {
    if (moduleUnloaded || stateWritesBlocked) return;
    const now = Date.now();
    for (const [sessionId, store] of Object.entries(state.sessions)) {
      const auto = store.auto;
      if (!auto || !auto.enabled) continue;
      if (auto.pulsesRemaining <= 0) {
        auto.enabled = false;
        continue;
      }
      if (active.has(sessionId)) continue;
      if (auto.nextPulseAt && now < auto.nextPulseAt) continue;
      const agents = ctx.get('agents');
      const agent = agents && typeof agents.get === 'function' ? agents.get(sessionId) : undefined;
      if (!agent || !agent.session) {
        auto.nextPulseAt = now + auto.intervalSec * 1000;
        auto.lastError = '阳轨不在线，低唤醒回扫暂缓';
        saveState();
        continue;
      }
      auto.nextPulseAt = now + auto.intervalSec * 1000;
      auto.pulsesRemaining = Math.max(0, auto.pulsesRemaining - 1);
      if (auto.pulsesRemaining === 0) auto.enabled = false;
      auto.lastPulseAt = now;
      auto.runs = (auto.runs || 0) + 1;
      auto.lastError = null;
      appendAudit('auto.pulse', sessionId, { remaining: auto.pulsesRemaining, intervalSec: auto.intervalSec });
      try {
        startScan(sessionId, { seed: '', _auto: true });
      } catch (error) {
        auto.lastError = String(error && error.message ? error.message : error).slice(0, 300);
        appendAudit('auto.pulse.failed', sessionId, { error: auto.lastError });
        saveState();
      }
    }
  }

  function chooseAsideCandidate(currentSessionId, prompt, now) {
    const promptTokens = tokenizeForOverlap(prompt);
    if (promptTokens.size < 4) return null;
    let best = null;
    for (const [ownerSessionId, ownerStore] of Object.entries(state.sessions)) {
      if (!Array.isArray(ownerStore.scans)) continue;
      for (const scan of ownerStore.scans) {
        if (scan.status !== 'done') continue;
        if (scan.probes && scan.probes.inCorridor === false) continue;
        for (const candidate of scan.candidates || []) {
          if (!candidate || candidate.status !== 'isolated' || candidate.asideOfferedAt) continue;
          if (candidate.schema !== CANDIDATE_SCHEMA) continue;
          if (!Array.isArray(candidate.mappings) || candidate.mappings.length < 2) continue;
          if (!candidate.counterexample || !candidate.nextCheck || !candidate.idea) continue;
          const born = Number(candidate.createdAt) || Number(scan.at) || 0;
          if (!born || now - born > 72 * 3600 * 1000) continue;
          const fit = asideCandidateFit(promptTokens, candidate);
          if (!fit) continue;
          const { relevance, overlap } = fit;
          const ageHours = Math.max(0, (now - born) / 3600000);
          const recency = Math.exp(-ageHours / 36);
          const quality = candidate.mappings.length * 0.03 + (candidate.plainNote ? 0.10 : 0) + 0.03;
          const sameSessionBonus = ownerSessionId === currentSessionId ? 0.03 : 0.0;
          const score = relevance + recency * 0.25 + quality + sameSessionBonus;
          if (!best || score > best.score) {
            best = { ownerSessionId, ownerStore, scan, candidate, score, relevance, overlap, coreOverlap: fit.coreMeaningful.length };
          }
        }
      }
    }
    return best;
  }

  async function quietTick() {
    if (moduleUnloaded || stateWritesBlocked) return;
    const now = Date.now();
    for (const [sessionId, store] of Object.entries(state.sessions)) {
      const aside = store.aside;
      if (!aside || !aside.enabled || !aside.quiet || !aside.activated) continue;
      if (active.has(sessionId) || store.auto.enabled) continue;
      if (!aside.lastQuietAt) { aside.lastQuietAt = now; continue; }
      if (now - aside.lastQuietAt < aside.quietIntervalSec * 1000) continue;
      const agents = ctx.get('agents');
      const agent = agents && typeof agents.get === 'function' ? agents.get(sessionId) : undefined;
      if (!agent || !agent.session || agent.status === 'running') continue;
      let conversation;
      try { conversation = collectConversation(agent.session); } catch { continue; }
      if (conversation.messageCount < 4) continue;
      if (aside.lastQuietMessageCount && conversation.messageCount <= aside.lastQuietMessageCount) continue;
      aside.lastQuietAt = now;
      aside.lastQuietMessageCount = conversation.messageCount;
      aside.lastQuietError = null;
      appendAudit('aside.quiet_scan', sessionId, { messageCount: conversation.messageCount, intervalSec: aside.quietIntervalSec });
      try {
        startScan(sessionId, { seed: '', _quiet: true });
      } catch (error) {
        aside.lastQuietError = String(error && error.message ? error.message : error).slice(0, 300);
        appendAudit('aside.quiet_scan_failed', sessionId, { error: aside.lastQuietError });
        saveState();
      }
    }
  }

  async function resolveLowestEffort(llm, selection, signal) {
    let effort = selection.reasoningEffort || null;
    let efforts = null;
    let error = null;
    try {
      if (typeof llm.resolveModelInfo === 'function') {
        const info = await llm.resolveModelInfo(selection.provider, selection.model, signal);
        efforts = info && info.reasoning && Array.isArray(info.reasoning.efforts)
          ? info.reasoning.efforts.map((entry) => String(entry && entry.id ? entry.id : entry))
          : [];
        effort = info && info.reasoning && Array.isArray(info.reasoning.efforts) && info.reasoning.efforts[0] && info.reasoning.efforts[0].id
          ? info.reasoning.efforts[0].id
          : null;
      }
    } catch (failure) {
      error = String(failure && failure.message ? failure.message : failure).slice(0, 200);
    }
    return { effort, efforts, error };
  }

  async function callModelText({ llm, selection, effort, system, user, maxTokens, signal }) {
    let text = '';
    let blockText = '';
    let usage = null;
    let finish = null;
    const diagnostics = { textDeltas: 0, blockTexts: 0, reasoningChars: 0, finishKind: null, finishCode: null };
    const request = {
      provider: selection.provider,
      model: selection.model,
      messages: [{ role: 'user', content: [{ type: 'text', text: user }] }],
      system,
      maxTokens,
      signal,
    };
    if (effort) request.reasoningEffort = effort;
    const stream = llm.stream(request);
    for await (const chunk of stream) {
      if (!chunk || typeof chunk !== 'object') continue;
      if (chunk.type === 'text-delta') {
        text += chunk.text || '';
        if (chunk.text) diagnostics.textDeltas += 1;
      } else if (chunk.type === 'reasoning-delta') {
        diagnostics.reasoningChars += (chunk.text || '').length;
      } else if (chunk.type === 'block-end') {
        const block = chunk.block;
        if (block && (block.type === 'text' || block.kind === 'text') && typeof block.text === 'string') {
          blockText += block.text;
          diagnostics.blockTexts += 1;
        }
      } else if (chunk.type === 'usage') {
        usage = chunk.usage || null;
      } else if (chunk.type === 'finish') {
        finish = chunk.reason || null;
        diagnostics.finishKind = finish && finish.kind ? finish.kind : null;
        diagnostics.finishCode = finish && finish.failure && finish.failure.code ? finish.failure.code : null;
      }
    }
    if (!text && blockText) text = blockText;
    if (signal.aborted) {
      const error = new Error('用户截断');
      error.code = 'CANCELLED';
      throw error;
    }
    if (finish && (finish.kind === 'error' || finish.kind === 'aborted')) {
      const failure = finish.failure || {};
      throw new Error(failure.message || failure.code || '模型调用失败');
    }
    if (!text.trim()) {
      throw new Error(finish && finish.kind === 'max-tokens' ? '模型用完了 token 预算，没有产出文本' : '模型返回为空');
    }
    return { text, usage, finish, diagnostics };
  }

  function startExperiment(sessionId, body) {
    if (stateWritesBlocked) {
      const error = new Error('状态文件未能安全加载，已暂停写入与实验；请先修复或恢复 data/state.json。');
      error.status = 503;
      throw error;
    }
    if (active.has(sessionId)) {
      const error = new Error('已有阴轨任务在进行中，请先等待或截断');
      error.status = 409;
      throw error;
    }
    const llm = ctx.get('llm');
    if (!llm || typeof llm.stream !== 'function') throw new Error('当前 profile 没有 llm 服务');
    const agents = ctx.get('agents');
    const agent = agents && typeof agents.get === 'function' ? agents.get(sessionId) : undefined;
    const sessions = ctx.get('sessions');
    const session = agent && agent.session ? agent.session : (sessions && typeof sessions.get === 'function' ? sessions.get(sessionId) : undefined);
    if (!session) throw new Error('找不到当前会话的实时上下文');
    const conversation = collectConversation(session);
    const selection = currentSelection(agent);
    if (!selection) throw new Error('无法确定当前会话的模型（provider/model）');
    const store = ensureSession(sessionId);
    const seed = cleanText(body && body.seed ? body.seed : '', MAX_SEED_CHARS);
    const strategy = store.strategy;
    const count = clampCount(body && body.count !== undefined ? body.count : strategy.count, strategy.count);
    const feedback = buildFeedback(store, conversation.rows);
    const query = [conversation.goal, conversation.context.slice(-2600), seed, strategy.focus].join('\n');
    const now = Date.now();
    const expId = 'exp-' + randomUUID().slice(0, 8);
    const realEntries = selectMemoryEntries(state.memory, query, sessionId, { limit: MEMORY_LIMIT, now });
    const realIds = new Set(realEntries.map((entry) => entry.id));
    const pool = state.memory.filter((entry) => !realIds.has(entry.id))
      .slice()
      .sort((a, b) => sha256(expId + ':' + a.id).localeCompare(sha256(expId + ':' + b.id)));
    if (!realEntries.length) {
      const error = new Error('长期记忆里没有与本轮任务相关的内容；这次没有可置换的素材，自实验不会开始。请先积累记忆或把素材存入长期库。');
      error.status = 409;
      throw error;
    }
    if (!pool.length) {
      const error = new Error('长期记忆至少需要两条（一条真实命中、一条用于置换）；当前没有可置换的对照，自实验不会开始。');
      error.status = 409;
      throw error;
    }
    const permutedEntries = [];
    if (realEntries.length > 0) {
      for (let index = 0; index < realEntries.length; index += 1) {
        if (pool.length > 0) {
          permutedEntries.push(pool[index % pool.length]);
        } else {
          permutedEntries.push({
            id: 'placeholder-' + index, kind: 'manual', sourceSessionId: 'manual:library',
            title: '置换占位记忆', text: '与本轮任务无关的通用占位素材，仅用于保持记忆槽位格式一致。',
            sources: [], nextCheck: '',
          });
        }
      }
    }
    const baseInput = {
      goal: conversation.goal,
      context: conversation.context,
      seed,
      focus: strategy.focus,
      count,
      feedback: feedback.text,
      lessons: strategy.lessons.join('\n'),
    };
    const variants = [
      { name: 'real', entries: realEntries, memoryText: formatMemoryForPrompt(realEntries, sessionId) },
      { name: 'permuted', entries: permutedEntries, memoryText: formatMemoryForPrompt(permutedEntries, sessionId) },
      { name: 'empty', entries: [], memoryText: '' },
    ];
    const experiment = {
      id: expId,
      at: now,
      status: 'running',
      goal: conversation.goal,
      seed,
      focus: strategy.focus,
      count,
      provider: selection.provider,
      model: selection.model,
      reasoningEffort: selection.reasoningEffort || null,
      contextMessageCount: conversation.messageCount,
      contextExcerpt: conversation.context.slice(-1600),
      feedbackUsed: feedback.text,
      lessonsUsed: strategy.lessons.slice(),
      memory: {
        real: realEntries.map((entry) => ({ id: entry.id, title: entry.title, kind: entry.kind, sourceSessionId: entry.sourceSessionId })),
        permuted: permutedEntries.map((entry) => ({ id: entry.id, title: entry.title, kind: entry.kind, sourceSessionId: entry.sourceSessionId })),
        empty: [],
        realChars: formatMemoryForPrompt(realEntries, sessionId).length,
        permutedChars: formatMemoryForPrompt(permutedEntries, sessionId).length,
      },
      groups: [],
      blindMapping: null,
      judge: null,
      error: null,
    };
    store.experiments.push(experiment);
    store.experiments = store.experiments.slice(-6);
    appendAudit('experiment.started', sessionId, {
      experimentId: expId,
      count,
      memoryReal: realEntries.length,
      memoryPermuted: permutedEntries.length,
      memoryEmpty: 0,
      lessons: strategy.lessons.length,
    });
    saveState();

    const controller = new AbortController();
    active.set(sessionId, { scanId: expId, controller, kind: 'experiment' });
    const system = buildYinSystemPrompt();

    void (async () => {
      try {
        const resolved = await resolveLowestEffort(llm, selection, controller.signal);
        experiment.reasoningEffort = resolved.effort;
        for (const variant of variants) {
          if (controller.signal.aborted) {
            const error = new Error('用户截断');
            error.code = 'CANCELLED';
            throw error;
          }
          const startedAt = Date.now();
          const group = {
            name: variant.name,
            status: 'running',
            startedAt,
            durationMs: null,
            memoryCount: variant.entries.length,
            memoryIds: variant.entries.map((entry) => entry.id),
            candidates: [],
            rejected: [],
            probes: null,
            error: null,
          };
          experiment.groups.push(group);
          try {
            const user = buildYinUserPrompt({ ...baseInput, memory: variant.memoryText });
            const result = await callModelText({
              llm, selection, effort: resolved.effort, system, user,
              maxTokens: SCAN_MAX_TOKENS, signal: controller.signal,
            });
            const report = parseCandidateReport(result.text, count, { strict: true });
            group.rejected = report.rejected.slice(0, 8);
            if (!report.candidates.length) {
              throw new Error('没有候选通过严格结构校验：' + (report.rejected.slice(0, 2).join('；') || '无候选'));
            }
            const createdAt = Date.now();
            group.candidates = report.candidates.map((candidate, index) => ({
              ...candidate,
              id: expId + '-' + variant.name + '-c' + (index + 1),
              schema: CANDIDATE_SCHEMA,
              status: 'experiment',
              createdAt,
              reviewReadyAt: createdAt,
            }));
            group.probes = computeScanProbes({
              candidates: group.candidates,
              context: conversation.context,
              seed,
              memoryText: variant.memoryText,
              rejectedCount: report.rejected.length,
            });
            group.usage = result.usage;
            group.status = 'done';
          } catch (error) {
            group.status = controller.signal.aborted ? 'cancelled' : 'error';
            group.error = String(error && error.message ? error.message : error).slice(0, 500);
          }
          group.finishedAt = Date.now();
          group.durationMs = Math.max(0, group.finishedAt - startedAt);
          saveState();
        }
        if (controller.signal.aborted) {
          const error = new Error('用户截断');
          error.code = 'CANCELLED';
          throw error;
        }
        const usable = experiment.groups.filter((group) => group.status === 'done' && group.candidates.length);
        if (usable.length < 2) throw new Error('可比较的组不足（少于两组有候选）');
        const order = experiment.groups.filter((group) => group.status === 'done' && group.candidates.length).slice();
        for (let i = order.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          [order[i], order[j]] = [order[j], order[i]];
        }
        const labels = ['A', 'B', 'C', 'D'];
        const blindMapping = order.map((group, index) => ({ label: labels[index], group: group.name }));
        const blindItems = order.map((group, index) => ({
          label: labels[index],
          candidates: group.candidates.map((candidate) => ({
            title: candidate.title, idea: candidate.idea, sources: candidate.sources,
            mappings: candidate.mappings, recombination: candidate.recombination,
            counterexample: candidate.counterexample, nextCheck: candidate.nextCheck, risk: candidate.risk,
          })),
        }));
        const judgeSystem = [
          '你是匿名盲评员。你不知道这些候选来自哪一组、哪段记忆或哪种策略；不要猜来源，只评价面前的候选文本。',
          '每组的候选请按四个维度各打 1–5 分：structure（结构对应是否清楚、不是词面换皮）、counterexample（反例/边界是否真的能推翻或限制类比）、feasibility（下一步验证是否可执行）、farDomain（是否带来远域的新角度）。再给 total（1–5，可带小数）与排序。',
          '只输出一个 JSON 对象，不要代码围栏或解释。格式：{"scores":{"A":{"structure":0,"counterexample":0,"feasibility":0,"farDomain":0,"total":0}, "...":{}},"ranking":["A","B","C"],"note":"..."}。',
        ].join('\n');
        const judgeUser = JSON.stringify(blindItems, null, 2);
        try {
          const judged = await callModelText({
            llm, selection, effort: resolved.effort, system: judgeSystem, user: judgeUser,
            maxTokens: 1400, signal: controller.signal,
          });
          experiment.judge = {
            ok: true,
            receivedAt: Date.now(),
            result: parseJudgeReport(judged.text, blindMapping.map((item) => item.label)),
            rawText: judged.text.slice(0, 4000),
            note: '同源模型匿名盲评，不是独立评审；分组来历对评审隐藏，但生成与评审使用同一模型。',
          };
        } catch (error) {
          experiment.judge = {
            ok: false,
            error: String(error && error.message ? error.message : error).slice(0, 500),
            note: '盲评未完成；只能看过程与结构代理，不能把候选质量排序当结论。',
          };
        }
        experiment.blindMapping = blindMapping;
        experiment.status = 'done';
        experiment.finishedAt = Date.now();
        experiment.durationMs = Math.max(0, experiment.finishedAt - experiment.at);
        appendAudit('experiment.completed', sessionId, {
          experimentId: expId,
          groups: experiment.groups.map((group) => ({ name: group.name, status: group.status, candidates: group.candidates.length })),
          judgeOk: !!experiment.judge.ok,
          durationMs: experiment.durationMs,
        });
      } catch (error) {
        experiment.status = controller.signal.aborted ? 'cancelled' : 'error';
        experiment.error = String(error && error.message ? error.message : error).slice(0, 600);
        experiment.finishedAt = Date.now();
        experiment.durationMs = Math.max(0, experiment.finishedAt - experiment.at);
        appendAudit(experiment.status === 'cancelled' ? 'experiment.cancelled' : 'experiment.failed', sessionId, {
          experimentId: expId, error: experiment.error,
        });
      } finally {
        if (active.get(sessionId) && active.get(sessionId).scanId === expId) active.delete(sessionId);
        if (!moduleUnloaded) saveState();
      }
    })();

    return { ok: true, experimentId: expId, running: true, state: publicState(sessionId, store, active) };
  }

  async function handleRoute(route, req, res) {
    try {
      if (route.method === 'GET') {
        const url = new URL(req.url || '/', 'http://localhost');
        if (route.key === 'state') {
          const sessionId = url.searchParams.get('sessionId');
          if (!validSessionId(sessionId)) return sendJson(res, 400, { ok: false, error: 'sessionId is required' });
          const store = ensureSession(sessionId);
          return sendJson(res, 200, publicState(sessionId, store, active));
        }
        if (route.key === 'aside') {
          const candidateId = url.searchParams.get('candidateId');
          if (!candidateId) return sendJson(res, 400, { ok: false, error: 'candidateId is required' });
          let found = null;
          for (const [ownerSessionId, ownerStore] of Object.entries(state.sessions)) {
            if (!Array.isArray(ownerStore.scans)) continue;
            for (const scan of ownerStore.scans) {
              for (const candidate of scan.candidates || []) {
                if (candidate && candidate.id === candidateId) {
                  found = { ownerSessionId, scan, candidate };
                  break;
                }
              }
              if (found) break;
            }
            if (found) break;
          }
          if (!found) return sendJson(res, 404, { ok: false, error: '找不到这枚标记对应的念头' });
          const firstReveal = !found.candidate.asideRevealedAt;
          found.candidate.asideRevealedAt = Date.now();
          found.candidate.asideRevealCount = (Number(found.candidate.asideRevealCount) || 0) + 1;
          if (firstReveal) {
            appendAudit('aside.revealed', found.ownerSessionId, {
              candidateId,
              revealedInSessionId: url.searchParams.get('sessionId') || null,
            });
          }
          saveState();
          return sendJson(res, 200, {
            ok: true,
            title: found.candidate.title || 'MitaGleam',
            note: plainNoteFor(found.candidate),
          });
        }
        return sendJson(res, 404, { ok: false, error: 'not found' });
      }

      if (stateWritesBlocked) {
        return sendJson(res, 503, {
          ok: false,
          error: '状态文件未能安全加载，已暂停写入；请先修复或恢复 data/state.json，再重新加载插件。',
        });
      }
      const body = await readJsonBody(req);
      const sessionId = body.sessionId;
      if (!validSessionId(sessionId)) return sendJson(res, 400, { ok: false, error: 'sessionId is required' });
      const store = ensureSession(sessionId);

      if (route.key === 'scan') {
        const result = startScan(sessionId, body);
        return sendJson(res, 200, result);
      }

      if (route.key === 'cancel') {
        return sendJson(res, 200, cancelScan(sessionId));
      }

      if (route.key === 'strategy') {
        if (body.undo === true) {
          if (!undoStrategy(store)) return sendJson(res, 409, { ok: false, error: '没有可撤销的策略改动' });
          appendAudit('strategy.undone', sessionId, {});
          saveState();
          return sendJson(res, 200, publicState(sessionId, store, active));
        }
        const patch = {};
        if (body.count !== undefined) patch.count = clampCount(body.count, store.strategy.count);
        if (body.focus !== undefined) patch.focus = typeof body.focus === 'string' ? body.focus.replace(/\r\n?/g, '\n').trim().slice(0, MAX_FOCUS_CHARS) : '';
        if (body.delaySec !== undefined) patch.delaySec = clampInt(body.delaySec, 0, 3600, store.strategy.delaySec);
        const changed = setStrategyFields(store, patch, body.reason || 'manual');
        if (changed) {
          appendAudit('strategy.updated', sessionId, {
            count: store.strategy.count,
            delaySec: store.strategy.delaySec,
            focus: shortText(store.strategy.focus, 140),
            reason: cleanText(body.reason, 60) || 'manual',
          });
        }
        saveState();
        return sendJson(res, 200, publicState(sessionId, store, active));
      }

      if (route.key === 'auto') {
        if (body.enabled === true) {
          const agents = ctx.get('agents');
          const agent = agents && typeof agents.get === 'function' ? agents.get(sessionId) : undefined;
          if (!agent || !agent.session) return sendJson(res, 409, { ok: false, error: '阳轨不在线，不能开启低唤醒自动回扫' });
          const intervalSec = clampInt(body.intervalSec, MIN_AUTO_INTERVAL, MAX_AUTO_INTERVAL, store.auto.intervalSec || 120);
          const pulsesRemaining = clampInt(body.pulsesRemaining, 1, 20, 1);
          store.auto = {
            enabled: true,
            intervalSec,
            pulsesRemaining,
            nextPulseAt: Date.now() + intervalSec * 1000,
            lastPulseAt: store.auto.lastPulseAt || 0,
            lastError: null,
            runs: store.auto.runs || 0,
          };
          appendAudit('auto.enabled', sessionId, { intervalSec, pulsesRemaining });
        } else {
          store.auto.enabled = false;
          store.auto.pulsesRemaining = 0;
          store.auto.nextPulseAt = 0;
          appendAudit('auto.disabled', sessionId, {});
        }
        saveState();
        return sendJson(res, 200, publicState(sessionId, store, active));
      }

      if (route.key === 'aside-config') {
        const enabled = body.enabled !== false;
        store.aside.enabled = enabled;
        store.aside.quiet = enabled;
        if (!enabled) store.aside.lastInjectedAt = 0;
        appendAudit('aside.config', sessionId, { enabled, quiet: enabled });
        saveState();
        return sendJson(res, 200, publicState(sessionId, store, active));
      }

      if (route.key === 'memory') {
        if (body.action === 'add') {
          const text = cleanText(body.text, 4000);
          if (!text) return sendJson(res, 400, { ok: false, error: '素材内容不能为空' });
          const scope = body.scope === 'global' ? 'manual:library' : sessionId;
          const entry = addMemory({
            id: 'mem-manual-' + randomUUID().slice(0, 12),
            at: Date.now(),
            kind: 'manual',
            sourceSessionId: scope,
            title: cleanText(body.title, 120) || ('长期素材：' + shortText(text, 30)),
            text,
            tags: ['manual'],
            sources: [],
            mappings: [],
            nextCheck: '',
            useCount: 0,
            lastUsedAt: null,
            pinned: true,
          });
          appendAudit('memory.added', sessionId, { id: entry ? entry.id : null, scope, title: entry ? entry.title : '' });
          saveState();
          return sendJson(res, 200, { ok: true, memory: entry, state: publicState(sessionId, store, active) });
        }
        if (body.action === 'remove') {
          const before = state.memory.length;
          state.memory = state.memory.filter((entry) => entry.id !== body.id);
          appendAudit('memory.removed', sessionId, { id: body.id || null, removed: before - state.memory.length });
          saveState();
          return sendJson(res, 200, { ok: true, state: publicState(sessionId, store, active) });
        }
        return sendJson(res, 400, { ok: false, error: '未知素材动作' });
      }

      if (route.key === 'experiment') {
        const result = startExperiment(sessionId, body);
        return sendJson(res, 200, result);
      }

      if (route.key === 'clear') {
        const current = active.get(sessionId);
        if (current) { try { current.controller.abort(); } catch { /* ignore */ } }
        store.scans = [];
        store.lastError = null;
        const before = state.memory.length;
        state.memory = state.memory.filter((entry) => !(entry.sourceSessionId === sessionId && (entry.kind === 'candidate' || entry.kind === 'seed')));
        appendAudit('session.cleared', sessionId, { memoryRemoved: before - state.memory.length });
        saveState();
        return sendJson(res, 200, publicState(sessionId, store, active));
      }

      if (route.key === 'candidate') {
        const found = findCandidate(store, body.candidateId);
        if (!found) return sendJson(res, 404, { ok: false, error: '找不到这条候选（可能已清除）' });
        const { candidate } = found;
        const note = cleanText(body.note, 300);
        if (body.action === 'withdraw') {
          if (candidate.status !== 'upwelled') return sendJson(res, 409, { ok: false, error: '只有已回涌候选可以撤回归涌' });
          const agents = ctx.get('agents');
          const agent = agents && typeof agents.get === 'function' ? agents.get(sessionId) : undefined;
          const inbox = agent && agent.inbox;
          if (!agent || !inbox || typeof inbox.remove !== 'function' || !candidate.upwellMessageId) {
            return sendJson(res, 409, { ok: false, error: '队列接口不可用，无法只撤回归涌；请使用强制回滚' });
          }
          let removed = false;
          try {
            removed = inbox.remove(candidate.upwellMessageId);
          } catch (error) {
            return sendJson(res, 500, { ok: false, error: '撤回归涌失败：' + String(error && error.message ? error.message : error).slice(0, 300) });
          }
          if (!removed) {
            return sendJson(res, 409, { ok: false, error: '回涌消息已被主轨接收，不能只撤回归涌；请使用强制回滚' });
          }
          candidate.status = 'isolated';
          candidate.withdrawnAt = Date.now();
          candidate.withdrawNote = note;
          delete candidate.upwelledAt;
          delete candidate.upwellMessageCount;
          if (candidate.lessonApplied) {
            store.strategy.lessons = store.strategy.lessons.filter((item) => item !== candidate.lessonApplied);
            candidate.withdrawnLesson = candidate.lessonApplied;
            candidate.lessonApplied = null;
          }
          candidate.reviewReadyAt = Date.now();
          appendAudit('candidate.withdrawn', sessionId, {
            candidateId: candidate.id,
            scanId: found.scan.id,
            removedFromInbox: true,
            note,
            lessonRolledBack: !!candidate.withdrawnLesson,
          });
          saveState();
          return sendJson(res, 200, { ok: true, candidate, state: publicState(sessionId, store, active) });
        }
        if (body.action === 'restore') {
          if (candidate.status !== 'archived') return sendJson(res, 409, { ok: false, error: '只有已归档候选可以恢复隔离' });
          candidate.status = 'isolated';
          candidate.restoredAt = Date.now();
          appendAudit('candidate.restored', sessionId, { candidateId: candidate.id, scanId: found.scan.id });
          saveState();
          return sendJson(res, 200, { ok: true, candidate, state: publicState(sessionId, store, active) });
        }
        if (candidate.status !== 'isolated') return sendJson(res, 409, { ok: false, error: '这条候选已经处理过（已回涌或已归档）' });
        const remaining = Math.ceil((Number(candidate.reviewReadyAt || 0) - Date.now()) / 1000);
        if (remaining > 0) return sendJson(res, 409, { ok: false, error: '延迟判别中：还需等待 ' + remaining + ' 秒' });

        if (body.action === 'upwell') {
          const agents = ctx.get('agents');
          const agent = agents && typeof agents.get === 'function' ? agents.get(sessionId) : undefined;
          if (!agent || typeof agent.followup !== 'function') {
            return sendJson(res, 409, { ok: false, error: '当前会话的阳轨不在线，无法回涌；请在该会话中再试' });
          }
          let upwellMessageCount = 0;
          try {
            const liveSession = agent.session || (ctx.get('sessions') && ctx.get('sessions').get ? ctx.get('sessions').get(sessionId) : undefined);
            if (liveSession) upwellMessageCount = collectConversation(liveSession).messageCount;
          } catch { /* best effort */ }
          const messageId = randomUUID();
          try {
            await agent.followup({
              id: messageId,
              role: 'user',
              content: [{ type: 'text', text: buildUpwellText(candidate) }],
              source: { kind: 'user' },
            });
          } catch (error) {
            return sendJson(res, 500, { ok: false, error: '回涌失败：' + String(error && error.message ? error.message : error).slice(0, 300) });
          }
          candidate.status = 'upwelled';
          candidate.upwelledAt = Date.now();
          candidate.upwellMessageCount = upwellMessageCount;
          candidate.upwellMessageId = messageId;
          candidate.decisionNote = note;
          const lessonText = '优先延续「' + (candidate.title || '未命名候选') + '」：' + (candidate.nextCheck || candidate.idea || '');
          appendLesson(store, lessonText);
          candidate.lessonApplied = lessonText;
          appendAudit('candidate.upwelled', sessionId, { candidateId: candidate.id, scanId: found.scan.id, note, lessonApplied: true });
          saveState();
          return sendJson(res, 200, { ok: true, candidate, state: publicState(sessionId, store, active) });
        }
        if (body.action === 'archive') {
          candidate.status = 'archived';
          candidate.archivedAt = Date.now();
          candidate.decisionNote = note;
          if (note) appendLesson(store, '避开：' + note);
          appendAudit('candidate.archived', sessionId, { candidateId: candidate.id, scanId: found.scan.id, note, lessonApplied: !!note });
          saveState();
          return sendJson(res, 200, { ok: true, candidate, state: publicState(sessionId, store, active) });
        }
        return sendJson(res, 400, { ok: false, error: '未知候选动作' });
      }

      return sendJson(res, 404, { ok: false, error: 'not found' });
    } catch (error) {
      const status = error && Number.isInteger(error.status) ? error.status : 500;
      return sendJson(res, status, { ok: false, error: String(error && error.message ? error.message : error).slice(0, 700) });
    }
  }

  ctx.on('agent/pre-step', async ({ agent, step, turn, signal }, next) => {
    const decision = await next();
    if (decision.kind !== 'enter' || signal.aborted) return decision;
    if (stateWritesBlocked) return decision;
    const sessionId = agent && agent.session && agent.session.id;
    if (!sessionId) return decision;
    const store = ensureSession(sessionId);
    const aside = store.aside;
    if (!aside.enabled) return decision;
    if (!aside.activated) {
      aside.activated = true;
      aside.lastQuietAt = Date.now();
      aside.lastQuietMessageCount = 0;
      saveState();
    }
    if (step !== 1) return decision;
    let prompt = '';
    for (let index = decision.messages.length - 1; index >= 0; index -= 1) {
      const message = decision.messages[index];
      if (message && message.role === 'user' && message.source && message.source.kind === 'user') {
        prompt = cleanText(contentToText(message.content), 4000);
        break;
      }
    }
    if (!prompt || prompt.length < aside.minPromptChars) return decision;
    if (prompt.includes('【MitaGleam · 回涌候选】')) return decision;
    const now = Date.now();
    if (now - (aside.lastInjectedAt || 0) < aside.cooldownSec * 1000) return decision;
    const picked = chooseAsideCandidate(sessionId, prompt, now);
    if (!picked) return decision;
    picked.candidate.asideOfferedAt = now;
    picked.candidate.asideOfferedBySessionId = sessionId;
    picked.candidate.asideTurn = turn;
    aside.lastInjectedAt = now;
    aside.offers.push({ at: now, candidateId: picked.candidate.id, sourceSessionId: picked.ownerSessionId, turn });
    aside.offers = aside.offers.slice(-20);
    appendAudit('aside.offered', sessionId, {
      candidateId: picked.candidate.id,
      sourceSessionId: picked.ownerSessionId,
      turn,
      relevance: Math.round(picked.relevance * 1000) / 1000,
      overlap: picked.overlap,
      coreOverlap: picked.coreOverlap,
    });
    saveState();
    const injected = {
      id: randomUUID(),
      role: 'user',
      content: [{ type: 'text', text: asideInjectionText(picked.candidate) }],
      source: { kind: 'mitagleam-aside', form: 'snapshot' },
    };
    return { ...decision, messages: [...decision.messages, injected] };
  }, { prepend: true });

  ctx.effect(() => {
    const webServer = ctx.get('webServer');
    if (!webServer || typeof webServer.register !== 'function') return undefined;
    const disposers = ROUTES.map((route) => webServer.register({
      kind: 'exact',
      path: route.path,
      auth: 'required',
      handler: (req, res, peer) => {
        if (!isOwner(peer)) {
          sendJson(res, 403, { ok: false, error: 'owner access required' });
          return;
        }
        if (String(req.method || '').toUpperCase() !== route.method) {
          sendJson(res, 405, { ok: false, error: 'method not allowed' });
          return;
        }
        void handleRoute(route, req, res);
      },
    }));
    return () => {
      for (const dispose of disposers) { try { dispose(); } catch { /* ignore */ } }
    };
  }, 'mitagleam: same-origin routes');

  ctx.effect(() => {
    const timer = setInterval(() => { void autoTick(); void quietTick(); }, 5000);
    if (timer && typeof timer.unref === 'function') timer.unref();
    return () => clearInterval(timer);
  }, 'mitagleam: low-wake and quiet-observer scheduler');

  ctx.effect(() => () => {
    moduleUnloaded = true;
    for (const current of active.values()) {
      try { current.controller.abort(); } catch { /* ignore */ }
    }
    active.clear();
  }, 'mitagleam: abort scans on unload');
}
