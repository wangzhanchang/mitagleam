/**
 * MitaGleam · 创造性涌现（Client 半 v1.0.0 回答生成版）
 *
 * 可见部分组成：
 *   - conversation.session.header.utilities 里常驻绿色 MitaGleam 品牌标；
 *   - 对指向 mitagleam.local/c/ 的句末链接着色，点击后在右下角显示自然口语短释；
 *   - conversation.composer.dock 里挂里层“实验台”：按需回扫、隔离候选、
 *     回涌/归档/撤回、策略教训、O/E 代理、审计、记忆置换自实验。
 *
 * 只和 Host 的同源认证路由通信，不直接读写会话、不执行工具。
 */
window.__ModuleLoader__.load({
  id: 'mitagleam',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const NS = 'mitagleam';
    const API = '/__mitagleam';

    const ZH = {
      brand: 'MitaGleam',
      brandFull: 'MitaGleam · 弥它灵光',
      panelTitle: 'MitaGleam · 弥它灵光 · 实验台',
      toggle: '展开或收起 MitaGleam 面板',
      idle: '阴轨待机',
      scanning: '阴轨回扫中…',
      candidateCount: '{n} 条候选隔离',
      loadError: '读取状态失败：',
      description: '主线照常推进；安静观察会有界回扫并跨会话取长期记忆。候选先隔离：若本会话开关开启，回答开始生成前最多递入一条可选远域角度，由主模型判断是否采用并参与整份回答；其余候选等你回涌或归档。',
      start: '开阴轨回扫',
      starting: '阴轨回扫中…',
      stop: '截断回扫',
      stopping: '正在截断…',
      refresh: '刷新',
      collapse: '收起',
      seedLabel: '回扫素材 / 远域提示（可留空）',
      seedPlaceholder: '例如：试着映射到生态恢复、免疫系统、城市应急，或任何你觉得远的领域…',
      settings: '探索设定（可改写下一轮）',
      countLabel: '候选数',
      focusLabel: '下一轮探索方向',
      focusPlaceholder: '例如：优先给能实验验证的跨域类比；避开纯比喻',
      saveStrategy: '保存下一轮设定',
      saving: '保存中…',
      unsaved: '有未保存改动；开始回扫时自动保存',
      strategySaved: '下一轮设定已保存（可回退）',
      directionSet: '已把这条候选的下一步设为下一轮探索方向',
      started: '已开始阴轨回扫；阳轨照常工作。',
      cancelled: '已截断本次回扫。',
      upwelled: '已回涌给主轨；如主轨在忙，会排队到下一轮。',
      archived: '已归档，不会进入主线。',
      cleared: '已清空本会话的候选与回看记录。',
      confirmClear: '清除本会话的全部候选与回看记录？已经回涌到主线的消息不会被撤销。',
      noSession: '没有当前会话',
      loading: '正在读取阴轨状态…',
      noCandidates: '还没有候选。点「开阴轨回扫」后，阴轨会在隔离区生成候选；若本会话开启静默观察，之后可能在回答开始生成前递入一条可选远域角度，由主模型判断是否采用并融入整份回答。',
      goal: '当时目标',
      seed: '素材 / 提示',
      contextExcerpt: '回看材料摘要',
      scanStatusRunning: '回扫中',
      scanStatusDone: '已完成',
      scanStatusError: '失败',
      scanStatusCancelled: '已截断',
      scanError: '上次回扫失败：',
      statusIsolated: '隔离中',
      statusUpwelled: '已回涌',
      statusArchived: '已归档',
      upwell: '回涌到主线',
      archive: '归档',
      setDirection: '设为下一轮方向',
      sources: '来源',
      recombination: '重组',
      nextCheck: '下一步验证',
      risk: '风险',
      upwelledNote: '已回涌到主线；若还在队列中可撤回，已被主轨接收则需要强制回滚。',
      archivedNote: '已归档，不会进入主线。',
      history: '回看更早扫描（{n}）',
      clear: '清除本会话候选',
      noCandidatesInScan: '这次没有产生候选。',
      scanningDetail: '阴轨正在回扫并隔离生成候选；完成后不会自动作为消息回涌，是否在回答开始生成前递入可选远域角度由上方静默观察开关决定。',
      boundary: '候选是生成物，不是结论；O/E 是工程代理不是论文实测；回涌后的主线消息本插件不能撤回；不冒充意识。',
      criteria: '五要素：显轨在跑 · 阴轨伏扫 · 结构化偏离 · 延迟判别 · 非线性回涌',
      criteriaConsolidation: '固化判据：可切换 · 跨会话保存 · 可回看 · 可改策略 · 可观测/截断/审计',
      untitled: '未命名候选',
      autoTitle: '低唤醒自动回扫（有限次数）',
      autoInterval: '间隔',
      autoPulses: '次数',
      autoStart: '开启低唤醒',
      autoStop: '暂停低唤醒',
      autoStarted: '低唤醒自动回扫已开启；它只回扫生成候选，不会自动把候选作为消息涌入主线。',
      autoStopped: '低唤醒自动回扫已暂停。',
      autoRemaining: '自动回扫：剩余 {n} 次，每 {s} 秒最多一次',
      autoOff: '自动回扫：关',
      autoLastError: '上次自动回扫失败：',
      autoHint: '有界次数内定时回扫；阳轨离线时暂缓。',
      memorySave: '把素材存入长期库',
      memorySaved: '已存入跨会话长期素材库。',
      memoryEmpty: '先在上面的“回扫素材 / 远域提示”填写内容。',
      asideConfigLabel: '本会话静默观察与自动远域角度：{state}',
      asideOn: '开',
      asideOff: '关',
      asideEnableBtn: '开启静默观察',
      asideDisableBtn: '关闭静默观察',
      asideEnableDone: '已开启静默观察与自动远域角度。',
      asideDisableDone: '已关闭静默观察与自动远域角度；手动实验台仍可用。',
      asideOffers: '本会话已递出 {n} 次自动远域角度',
      stateNoticeLabel: '状态提示：',
      persistErrorLabel: '状态保存异常：',
      quietSource: '安静观察',
      memoryStats: '长期记忆：{total} 条（本会话 {own} · 跨会话/素材库 {cross}）',
      delayLabel: '延迟判别（秒）',
      lessonsTitle: '已固化策略教训（{n}）',
      noLessons: '暂无策略教训；候选被回涌/归档后会沉淀。',
      undoStrategy: '撤销上次策略改动',
      undoDone: '已撤销上次策略改动。',
      mappings: '结构对应',
      counterexample: '反例 / 边界',
      decisionNote: '判别说明',
      reviewCooldown: '延迟判别中：还需 {n} 秒',
      restore: '恢复隔离',
      restored: '已恢复为隔离候选。',
      withdraw: '撤回归涌',
      withdrawn: '已撤回归涌：队列中的候选消息已移除，策略教训已回滚。',
      reasonUpwell: '为什么回涌？请写判别说明（会进入策略教训）',
      reasonArchive: '为什么归档？请写判别说明（会进入策略教训）',
      probesLine: '工程探针（代理）：O≈{o} / E≈{e} · {corridor} · 结构通过 {p}% · 新颖 {nov} · 结构 {st} · 来源覆盖 {g}',
      inCorridor: '在 0.5<O<0.8 航道内',
      outCorridor: '在航道外',
      probeHint: '这是字面/结构工程代理，不是论文 O/E 实测，也不是创造力分数。',
      memoryUsed: '用到的长期记忆（{n}）',
      feedbackUsed: '上一轮判别反馈',
      rejected: '结构校验丢弃：{n} 条',
      auditTitle: '审计哈希链（{n} 条，{status}）',
      auditOk: '链完整',
      auditBad: '链断裂@第{at}条',
      autoSource: '低唤醒自动',
      manualSource: '手动',
      decisionConfirm: '确认判别',
      decisionCancel: '取消',
      experimentRun: '跑记忆置换自实验',
      experimentStarted: '已开始记忆置换自实验：真记忆 / 置换记忆 / 空记忆三组，完成后做匿名自评。',
      experimentTitle: '记忆置换自实验（{n}）',
      experimentGroups: '真记忆 {real} 条 · 置换记忆 {permuted} 条 · 空记忆 0 条',
      experimentGroupReal: '真记忆',
      experimentGroupPermuted: '置换记忆',
      experimentGroupEmpty: '空记忆',
      experimentJudge: '匿名盲评排序：{ranking}（同源自评）',
      experimentNoJudge: '盲评未完成',
      experimentBlindMap: '揭盲：{map}',
      experimentGroupLine: '{group}：候选 {n} · 丢弃 {r} · O≈{o} · {ms}s',
      experimentNote: '三组共享同一目标/上下文/素材/策略/反馈，只改变长期记忆；盲评由同一模型匿名打分，不是独立评审。',
      experimentScoresTitle: '各维评分（1–5）',
      experimentScoreLine: '{label}（{group}）：结构 {structure} · 反例 {counterexample} · 可执行 {feasibility} · 远域 {farDomain} · 总分 {total}',
      expRunning: '运行中…',
      expDone: '已完成',
      expError: '失败',
      expCancelled: '已截断',
      asideLoading: '…',
      asideError: '暂时打不开这枚标记：',
      asideClose: '收起说明',
      labOpen: '实验台',
      badgeTitle: 'MitaGleam · 弥它灵光 · 打开实验台',
    };

    const EN = {
      brand: 'MitaGleam',
      brandFull: 'MitaGleam · 弥它灵光',
      panelTitle: 'MitaGleam · 弥它灵光 · Lab',
      toggle: 'Open or close the MitaGleam panel',
      idle: 'Hidden track idle',
      scanning: 'Hidden track scanning…',
      candidateCount: '{n} candidate(s) isolated',
      loadError: 'Failed to read state: ',
      description: 'The main track works as usual. Quiet observation rescans in bounded low-wake pulses and retrieves cross-session memory. Candidates stay isolated first; while this session’s quiet switch is on, one optional far-domain note may be offered to the main track before a reply and the main model decides whether to use it. Other candidates wait for your upwell or archive decision.',
      start: 'Start hidden-track rescan',
      starting: 'Hidden track scanning…',
      stop: 'Stop this rescan',
      stopping: 'Stopping…',
      refresh: 'Refresh',
      collapse: 'Collapse',
      seedLabel: 'Rescan material / far-domain hint (optional)',
      seedPlaceholder: 'For example: map it to ecological recovery, the immune system, city emergency response, or any far domain…',
      settings: 'Exploration settings (editable for the next round)',
      countLabel: 'Candidate count',
      focusLabel: 'Next-round exploration focus',
      focusPlaceholder: 'For example: prefer cross-domain analogies that can be tested; avoid pure metaphors',
      saveStrategy: 'Save next-round settings',
      saving: 'Saving…',
      unsaved: 'Unsaved changes; starting a rescan saves them automatically',
      strategySaved: 'Next-round settings saved (reversible)',
      directionSet: 'This candidate’s next check is now the next-round exploration focus',
      started: 'Hidden-track rescan started; the main track is unaffected.',
      cancelled: 'This rescan was stopped.',
      upwelled: 'Upwelled to the main track; it queues for the next turn if the main track is busy.',
      archived: 'Archived; it will not enter the mainline.',
      cleared: 'Cleared this session’s candidates and history.',
      confirmClear: 'Clear all candidates and history for this session? Messages already upwelled into the mainline are not undone.',
      noSession: 'No active session',
      loading: 'Reading hidden-track state…',
      noCandidates: 'No candidates yet. Click “Start hidden-track rescan”; the hidden track will create isolated candidates. With quiet observation on for this session, an optional aside may appear later and the main model decides whether to use it.',
      goal: 'Goal at the time',
      seed: 'Material / hint',
      contextExcerpt: 'Source excerpt for review',
      scanStatusRunning: 'Scanning',
      scanStatusDone: 'Done',
      scanStatusError: 'Failed',
      scanStatusCancelled: 'Stopped',
      scanError: 'Last rescan failed: ',
      statusIsolated: 'Isolated',
      statusUpwelled: 'Upwelled',
      statusArchived: 'Archived',
      upwell: 'Upwell to mainline',
      archive: 'Archive',
      setDirection: 'Use as next-round focus',
      sources: 'Sources',
      recombination: 'Recombination',
      nextCheck: 'Next check',
      risk: 'Risk',
      upwelledNote: 'Upwelled to the mainline; withdraw while it is still queued; once consumed by the main track, use rollback instead.',
      archivedNote: 'Archived; will not enter the mainline.',
      history: 'Review earlier rescans ({n})',
      clear: 'Clear this session’s candidates',
      noCandidatesInScan: 'This rescan produced no candidates.',
      scanningDetail: 'The hidden track is rescanning and creating isolated candidates. Nothing is upwelled as a message automatically; whether an optional aside can be offered is controlled by the quiet-observation switch above.',
      boundary: 'Candidates are proposals, not conclusions. O/E are engineering proxies, not measurements from the paper. Upwelled mainline messages cannot be retracted by this plugin; no consciousness claim.',
      criteria: 'Five elements: main track running · hidden-track rescan · structured deviation · delayed discrimination · non-linear upwelling',
      criteriaConsolidation: 'Consolidation criteria: addressable switch · cross-session persistence · reviewable · rewritable strategy · observable/stoppable/audited',
      untitled: 'Untitled candidate',
      autoTitle: 'Low-wake automatic rescan (bounded)',
      autoInterval: 'Every',
      autoPulses: 'Pulses',
      autoStart: 'Start low-wake',
      autoStop: 'Pause low-wake',
      autoStarted: 'Low-wake automatic rescan enabled; it only creates isolated candidates and never upwells them as messages automatically.',
      autoStopped: 'Low-wake automatic rescan paused.',
      autoRemaining: 'Auto rescan: {n} pulse(s) left, at most once per {s}s',
      autoOff: 'Auto rescan: off',
      autoLastError: 'Last automatic rescan failed: ',
      autoHint: 'Bounded scheduled rescans; deferred while the main track is offline.',
      memorySave: 'Save material to long-term library',
      memorySaved: 'Saved to the cross-session long-term library.',
      memoryEmpty: 'Write something in “Rescan material / far-domain hint” first.',
      asideConfigLabel: 'Quiet observation & automatic aside (this session): {state}',
      asideOn: 'on',
      asideOff: 'off',
      asideEnableBtn: 'Enable quiet observation',
      asideDisableBtn: 'Disable quiet observation',
      asideEnableDone: 'Quiet observation and automatic aside enabled.',
      asideDisableDone: 'Quiet observation and automatic aside disabled; the manual lab still works.',
      asideOffers: 'Automatic asides offered in this session: {n}',
      stateNoticeLabel: 'State notice: ',
      persistErrorLabel: 'State save problem: ',
      quietSource: 'quiet observation',
      memoryStats: 'Long-term memory: {total} (this session {own} · cross-session/library {cross})',
      delayLabel: 'Review cooldown (seconds)',
      lessonsTitle: 'Solidified strategy lessons ({n})',
      noLessons: 'No lessons yet; upwelling or archiving a candidate adds one.',
      undoStrategy: 'Undo last strategy edit',
      undoDone: 'Last strategy edit undone.',
      mappings: 'Structural mappings',
      counterexample: 'Counterexample / boundary',
      decisionNote: 'Judgment note',
      reviewCooldown: 'Delayed review: {n}s left',
      restore: 'Restore to isolation',
      restored: 'Restored to isolated candidates.',
      withdraw: 'Withdraw upwell',
      withdrawn: 'Upwell withdrawn: the queued candidate message was removed and its strategy lesson rolled back.',
      reasonUpwell: 'Why upwell? Give a judgment note (it becomes a strategy lesson).',
      reasonArchive: 'Why archive? Give a judgment note (it becomes a strategy lesson).',
      probesLine: 'Engineering probes (proxies): O≈{o} / E≈{e} · {corridor} · schema pass {p}% · novelty {nov} · structure {st} · source coverage {g}',
      inCorridor: 'inside 0.5<O<0.8 corridor',
      outCorridor: 'outside corridor',
      probeHint: 'These are lexical/structural proxies, not measurements of the paper’s O/E and not creativity scores.',
      memoryUsed: 'Long-term memory used ({n})',
      feedbackUsed: 'Previous judgment feedback',
      rejected: 'Rejected by schema check: {n}',
      auditTitle: 'Audit hash chain ({n} entries, {status})',
      auditOk: 'chain intact',
      auditBad: 'broken at #{at}',
      autoSource: 'low-wake auto',
      manualSource: 'manual',
      decisionConfirm: 'Confirm judgment',
      decisionCancel: 'Cancel',
      experimentRun: 'Run memory-swap self-experiment',
      experimentStarted: 'Memory-swap self-experiment started: real / permuted / empty memory groups, followed by anonymized self-judging.',
      experimentTitle: 'Memory-swap self-experiment ({n})',
      experimentGroups: 'Real memory {real} · Permuted memory {permuted} · Empty memory 0',
      experimentGroupReal: 'real memory',
      experimentGroupPermuted: 'permuted memory',
      experimentGroupEmpty: 'empty memory',
      experimentJudge: 'Anonymized judge ranking: {ranking} (same-model self-judging)',
      experimentNoJudge: 'Blind judging did not complete',
      experimentBlindMap: 'Unblinded mapping: {map}',
      experimentGroupLine: '{group}: candidates {n} · rejected {r} · O≈{o} · {ms}s',
      experimentNote: 'All groups share the same goal, context, material, strategy and feedback; only long-term memory changes. Judging is anonymized but uses the same model, not an independent reviewer.',
      experimentScoresTitle: 'Dimension scores (1–5)',
      experimentScoreLine: '{label} ({group}): structure {structure} · counterexample {counterexample} · feasibility {feasibility} · far domain {farDomain} · total {total}',
      expRunning: 'Running…',
      expDone: 'Done',
      expError: 'Failed',
      expCancelled: 'Stopped',
      asideLoading: '…',
      asideError: 'Could not open this mark: ',
      asideClose: 'Close note',
      labOpen: 'Lab',
      badgeTitle: 'MitaGleam · 弥它灵光 · Open lab',
    };

    let translate = null;
    function t(key, params) {
      if (typeof translate !== 'function') return key;
      try {
        const value = translate(key, params);
        return value == null ? key : String(value);
      } catch (error) {
        return key;
      }
    }

    const C = {
      text: 'var(--dsw-alias-label-primary, #222)',
      muted: 'var(--dsw-alias-label-secondary, #777)',
      border: 'var(--dsw-alias-border-l2, rgba(128,128,128,.35))',
      borderSoft: 'var(--dsw-alias-border-l1, rgba(128,128,128,.24))',
      surface: 'var(--dsw-alias-bg-layer-1, transparent)',
      surface2: 'var(--dsw-alias-bg-layer-2, transparent)',
      baseBg: 'var(--dsw-alias-bg-base, transparent)',
      accent: 'var(--dsw-alias-button-primary-fill, #4f7fa8)',
      accentText: 'var(--dsw-alias-label-on-color, #fff)',
      warn: 'var(--dsw-alias-state-warn-primary, #b8860b)',
      ok: 'var(--dsw-alias-state-success-primary, #218a52)',
      err: 'var(--dsw-alias-state-error-primary, #c0392b)',
      link: 'var(--dsw-alias-link, #4f7fa8)',
    };

    const baseBtn = {
      font: 'inherit',
      fontSize: '12px',
      lineHeight: 1.4,
      borderRadius: '8px',
      padding: '5px 10px',
      cursor: 'pointer',
      border: '1px solid ' + C.border,
      background: 'transparent',
      color: C.text,
      whiteSpace: 'nowrap',
    };

    const S = {
      root: {
        width: '100%', maxWidth: '1000px', minWidth: 0, boxSizing: 'border-box',
        margin: '6px auto 0', fontSize: '12px', lineHeight: 1.55, color: C.text, fontFamily: 'inherit',
      },
      bar: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', minHeight: '28px' },
      toggle: {
        display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'transparent',
        border: '1px solid ' + C.borderSoft, borderRadius: '999px', padding: '3px 10px',
        color: C.text, font: 'inherit', fontSize: '12px', cursor: 'pointer', whiteSpace: 'nowrap',
      },
      brand: { fontWeight: 600 },
      pill: {
        fontSize: '11px', padding: '1px 7px', borderRadius: '999px',
        border: '1px solid ' + C.borderSoft, whiteSpace: 'nowrap',
      },
      panel: {
        marginTop: '8px', padding: '12px', borderRadius: '12px',
        border: '1px solid ' + C.borderSoft, background: C.surface,
        maxHeight: '460px', overflowY: 'auto', overscrollBehavior: 'contain',
        boxSizing: 'border-box',
      },
      panelHead: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' },
      titleRow: { display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '13px' },
      desc: { margin: '6px 0 8px', color: C.muted, fontSize: '12px' },
      errorBox: {
        margin: '6px 0', padding: '6px 8px', borderRadius: '8px',
        border: '1px solid ' + C.err, color: C.err, overflowWrap: 'anywhere',
        background: 'transparent',
      },
      flashBox: {
        margin: '6px 0', padding: '6px 8px', borderRadius: '8px',
        border: '1px solid ' + C.ok, color: C.ok, overflowWrap: 'anywhere',
        background: 'transparent',
      },
      actionRow: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', margin: '8px 0' },
      primary: {
        ...baseBtn,
        background: C.accent,
        borderColor: 'transparent',
        color: C.accentText,
        fontWeight: 600,
      },
      btn: { ...baseBtn },
      link: {
        border: 'none', background: 'transparent', color: C.link,
        font: 'inherit', fontSize: '12px', cursor: 'pointer', padding: '2px 4px',
      },
      label: { display: 'block', margin: '8px 0 4px', color: C.muted, fontSize: '11px' },
      textarea: {
        width: '100%', boxSizing: 'border-box', padding: '6px 8px', borderRadius: '8px',
        border: '1px solid ' + C.border, background: C.baseBg, color: C.text,
        font: 'inherit', fontSize: '12px', lineHeight: 1.5, resize: 'vertical', minHeight: '48px',
      },
      input: {
        width: '100%', boxSizing: 'border-box', padding: '5px 8px', borderRadius: '8px',
        border: '1px solid ' + C.border, background: C.baseBg, color: C.text,
        font: 'inherit', fontSize: '12px',
      },
      details: { margin: '8px 0 0', borderTop: '1px solid ' + C.borderSoft, paddingTop: '6px' },
      summary: { cursor: 'pointer', color: C.muted, fontSize: '11px', userSelect: 'none' },
      settingsRow: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '10px', margin: '8px 0 4px' },
      select: {
        marginLeft: '6px', padding: '3px 6px', borderRadius: '6px', border: '1px solid ' + C.border,
        background: C.baseBg, color: C.text, font: 'inherit', fontSize: '12px',
      },
      muted: { color: C.muted, fontSize: '11px' },
      scan: {
        marginTop: '10px', padding: '9px', borderRadius: '10px',
        border: '1px solid ' + C.borderSoft, background: C.surface2,
      },
      scanHead: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' },
      scanMeta: { color: C.muted, fontSize: '11px', marginLeft: 'auto', overflowWrap: 'anywhere' },
      scanLine: { fontSize: '11px', color: C.muted, overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' },
      pre: {
        margin: '4px 0 0', padding: '6px 8px', borderRadius: '8px', background: C.baseBg,
        border: '1px solid ' + C.borderSoft, fontSize: '11px', whiteSpace: 'pre-wrap',
        overflowWrap: 'anywhere', maxHeight: '140px', overflowY: 'auto',
      },
      card: {
        marginTop: '8px', padding: '9px', borderRadius: '10px',
        borderLeft: '3px solid ' + C.border, background: C.baseBg,
      },
      cardHead: { display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' },
      cardTitle: { fontWeight: 600, fontSize: '12px', overflowWrap: 'anywhere' },
      cardIdea: { fontSize: '12px', margin: '2px 0 6px', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' },
      fieldRow: { display: 'flex', gap: '6px', margin: '2px 0', fontSize: '11px', lineHeight: 1.5 },
      fieldLabel: { flex: '0 0 auto', color: C.muted, minWidth: '56px' },
      fieldValue: { flex: '1 1 auto', overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' },
      cardActions: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginTop: '8px' },
      cardNote: { marginTop: '6px', fontSize: '11px', color: C.muted },
      smallBtn: { ...baseBtn, padding: '4px 8px', fontSize: '11px' },
      smallPrimary: {
        ...baseBtn, padding: '4px 8px', fontSize: '11px', background: C.accent,
        borderColor: 'transparent', color: C.accentText, fontWeight: 600,
      },
      footer: {
        marginTop: '10px', paddingTop: '8px', borderTop: '1px solid ' + C.borderSoft,
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap',
      },
      footerText: { flex: '1 1 220px', color: C.muted, fontSize: '11px', overflowWrap: 'anywhere' },
      dangerBtn: { ...baseBtn, padding: '4px 8px', fontSize: '11px', color: C.err, borderColor: C.err },
    };

    function Mark(props) {
      const size = props && props.size ? props.size : 16;
      return h('svg', {
        width: size, height: size, viewBox: '0 0 36 36', 'aria-hidden': true,
        style: { display: 'block', flex: '0 0 auto' },
      },
      h('g', { fill: 'none', strokeLinecap: 'round' },
        h('ellipse', { cx: 18, cy: 18, rx: 13, ry: 6.2, transform: 'rotate(-28 18 18)', stroke: '#7a9fbe', strokeWidth: 1.8 }),
        h('ellipse', { cx: 18, cy: 18, rx: 13, ry: 6.2, transform: 'rotate(28 18 18)', stroke: '#d2a457', strokeWidth: 1.8, opacity: 0.88 }),
      ),
      h('circle', { cx: 18, cy: 18, r: 2.4, fill: '#7a9fbe' }));
    }

    function HeaderBadge() {
      return h('button', {
        type: 'button',
        title: t('badgeTitle'),
        'aria-label': t('badgeTitle'),
        style: {
          display: 'inline-flex', alignItems: 'center', gap: '5px',
          padding: '4px 10px', borderRadius: '999px', border: 'none',
          background: '#148f5d', color: '#ffffff', font: 'inherit',
          fontSize: '11px', fontWeight: 700, letterSpacing: '.045em',
          cursor: 'pointer', whiteSpace: 'nowrap', lineHeight: 1.3,
          boxShadow: '0 1px 0 rgba(0,0,0,.08)',
        },
        onClick: function () {
          if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
            window.dispatchEvent(new CustomEvent('mitagleam:open-lab'));
          }
        },
      },
        h('svg', { width: 13, height: 13, viewBox: '0 0 36 36', 'aria-hidden': true, style: { display: 'block', flex: '0 0 auto' } },
          h('g', { fill: 'none', stroke: '#ffffff', strokeWidth: 2.2, strokeLinecap: 'round' },
            h('ellipse', { cx: 18, cy: 18, rx: 13, ry: 6.2, transform: 'rotate(-28 18 18)' }),
            h('ellipse', { cx: 18, cy: 18, rx: 13, ry: 6.2, transform: 'rotate(28 18 18)', opacity: 0.72 }),
          ),
          h('circle', { cx: 18, cy: 18, r: 2.6, fill: '#ffffff' })
        ),
        h('span', null, t('brand'))
      );
    }

    function fmtTime(ms) {
      const date = new Date(ms);
      if (Number.isNaN(date.getTime())) return '';
      const pad = function (value) { return String(value).padStart(2, '0'); };
      return pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
    }

    function shortText(value, max) {
      const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
      return text.length > max ? text.slice(0, max) + '…' : text;
    }

    function errorText(error) {
      return error && error.message ? String(error.message) : String(error || 'error');
    }

    async function getJson(pathname) {
      const response = await fetch(API + pathname, { cache: 'no-store' });
      const data = await response.json().catch(function () { return null; });
      if (!response.ok || !data || data.ok === false) {
        throw new Error(data && data.error ? data.error : 'HTTP ' + response.status);
      }
      return data;
    }

    async function postJson(pathname, body) {
      const response = await fetch(API + pathname, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
        cache: 'no-store',
      });
      const data = await response.json().catch(function () { return null; });
      if (!response.ok || !data || data.ok === false) {
        throw new Error(data && data.error ? data.error : 'HTTP ' + response.status);
      }
      return data;
    }

    function Dock(props) {
      const sessionId = props && typeof props.sessionId === 'string' ? props.sessionId : '';
      const [open, setOpen] = React.useState(false);
      const [aside, setAside] = React.useState(null);
      const [st, setSt] = React.useState(null);
      const [loadErr, setLoadErr] = React.useState('');
      const [actionErr, setActionErr] = React.useState('');
      const [flash, setFlash] = React.useState('');
      const [busy, setBusy] = React.useState('');
      const [seed, setSeed] = React.useState('');
      const [count, setCount] = React.useState(3);
      const [focus, setFocus] = React.useState('');
      const [delaySec, setDelaySec] = React.useState(30);
      const [autoInterval, setAutoInterval] = React.useState(60);
      const [autoPulses, setAutoPulses] = React.useState(2);
      const [dirty, setDirty] = React.useState(false);
      const [pendingDecision, setPendingDecision] = React.useState(null);
      const [decisionNote, setDecisionNote] = React.useState('');
      const flashTimer = React.useRef(null);

      function showFlash(message) {
        setFlash(message);
        if (flashTimer.current) clearTimeout(flashTimer.current);
        flashTimer.current = setTimeout(function () { setFlash(''); }, 4500);
      }

      React.useEffect(function () {
        return function () {
          if (flashTimer.current) clearTimeout(flashTimer.current);
        };
      }, []);

      React.useEffect(function () {
        if (typeof window === 'undefined') return undefined;
        function openFromHeader() {
          setAside(null);
          setOpen(true);
        }
        window.addEventListener('mitagleam:open-lab', openFromHeader);
        return function () { window.removeEventListener('mitagleam:open-lab', openFromHeader); };
      }, []);

      React.useEffect(function () {
        if (!aside || typeof document === 'undefined') return undefined;
        function onKeyDown(event) {
          if (event && event.key === 'Escape') setAside(null);
        }
        document.addEventListener('keydown', onKeyDown);
        return function () { document.removeEventListener('keydown', onKeyDown); };
      }, [aside]);

      const refresh = React.useCallback(function () {
        if (!sessionId) return Promise.resolve();
        return getJson('/state?sessionId=' + encodeURIComponent(sessionId)).then(function (data) {
          setSt(data);
          setLoadErr('');
        }).catch(function (error) {
          setLoadErr(errorText(error));
        });
      }, [sessionId]);

      React.useEffect(function () {
        setSt(null);
        setLoadErr('');
        setActionErr('');
        setFlash('');
        setDirty(false);
        setSeed('');
        setPendingDecision(null);
        setDecisionNote('');
        setAside(null);
        setOpen(false);
        if (sessionId) void refresh();
      }, [sessionId, refresh]);

      React.useEffect(function () {
        if (typeof document === 'undefined') return undefined;
        const style = document.createElement('style');
        style.setAttribute('data-mitagleam-mark', 'true');
        style.textContent = [
          'a[href^="https://mitagleam.local/c/"]{color:var(--dsw-alias-state-success-primary,#1fa463)!important;font-size:.72em!important;font-weight:650!important;letter-spacing:.045em!important;text-decoration:none!important;margin-left:.42em;white-space:nowrap;vertical-align:.08em;cursor:pointer;opacity:.92;}',
          'a[href^="https://mitagleam.local/c/"]:hover{opacity:1;text-decoration:none!important;}',
        ].join('\n');
        document.head.appendChild(style);
        function onDocumentClick(event) {
          const target = event.target;
          if (!target || typeof target.closest !== 'function') return;
          const anchor = target.closest('a[href^="https://mitagleam.local/c/"]');
          if (anchor) {
            event.preventDefault();
            event.stopPropagation();
            let id = '';
            try {
              const url = new URL(anchor.href, window.location.href);
              id = decodeURIComponent(url.pathname.split('/').filter(Boolean).pop() || '');
            } catch (error) {
              id = '';
            }
            if (!id) return;
            setAside({
              candidateId: id,
              loading: true,
              note: '',
              error: '',
            });
            getJson('/aside?candidateId=' + encodeURIComponent(id) + '&sessionId=' + encodeURIComponent(sessionId || '')).then(function (data) {
              setAside(function (previous) {
                return previous && previous.candidateId === id ? { ...previous, loading: false, note: data.note || '', title: data.title || '' } : previous;
              });
            }).catch(function (error) {
              setAside(function (previous) {
                return previous && previous.candidateId === id ? { ...previous, loading: false, error: errorText(error) } : previous;
              });
            });
            return;
          }
          if (target.closest('[data-mitagleam-popover="true"]')) return;
          setAside(null);
        }
        document.addEventListener('click', onDocumentClick, true);
        return function () {
          document.removeEventListener('click', onDocumentClick, true);
          if (style.parentNode) style.parentNode.removeChild(style);
        };
      }, [sessionId]);

      const scanning = !!(st && st.scanning);
      const scStrategy = st && st.strategy ? st.strategy : null;

      React.useEffect(function () {
        if (!sessionId) return undefined;
        if (!open && !scanning) return undefined;
        const timer = setInterval(function () { void refresh(); }, 1300);
        return function () { clearInterval(timer); };
      }, [sessionId, open, scanning, refresh]);

      React.useEffect(function () {
        if (scStrategy && !dirty) {
          setCount(scStrategy.count);
          setFocus(scStrategy.focus || '');
          setDelaySec(scStrategy.delaySec == null ? 30 : scStrategy.delaySec);
        }
      }, [scStrategy ? scStrategy.count : null, scStrategy ? scStrategy.focus : null, scStrategy ? scStrategy.delaySec : null, dirty]);

      function runAction(label, work) {
        if (busy) return;
        setBusy(label);
        setActionErr('');
        Promise.resolve().then(work).then(function () {
          return refresh();
        }).catch(function (error) {
          setActionErr(errorText(error));
        }).finally(function () {
          setBusy('');
        });
      }

      function startScan() {
        runAction('scan', async function () {
          if (!sessionId) throw new Error(t('noSession'));
          if (dirty) {
            await postJson('/strategy', { sessionId, count: Number(count), focus: focus || '', delaySec: Number(delaySec), reason: 'before-scan' });
            setDirty(false);
          }
          await postJson('/scan', { sessionId, seed: seed || '' });
          setOpen(true);
          showFlash(t('started'));
        });
      }

      function cancelScan() {
        runAction('cancel', async function () {
          await postJson('/cancel', { sessionId });
          showFlash(t('cancelled'));
        });
      }

      function saveStrategy() {
        runAction('save', async function () {
          await postJson('/strategy', { sessionId, count: Number(count), focus: focus || '', delaySec: Number(delaySec), reason: 'manual' });
          setDirty(false);
          showFlash(t('strategySaved'));
        });
      }

      function undoStrategy() {
        runAction('undo', async function () {
          await postJson('/strategy', { sessionId, undo: true });
          setDirty(false);
          showFlash(t('undoDone'));
        });
      }

      function toggleAuto() {
        const on = !!(st && st.auto && st.auto.enabled);
        runAction('auto', async function () {
          if (on) {
            await postJson('/auto', { sessionId, enabled: false });
            showFlash(t('autoStopped'));
          } else {
            await postJson('/auto', {
              sessionId, enabled: true,
              intervalSec: Number(autoInterval), pulsesRemaining: Number(autoPulses),
            });
            showFlash(t('autoStarted'));
          }
        });
      }

      function toggleAsideConfig() {
        const on = !!(st && st.aside && st.aside.enabled);
        runAction('aside-config', async function () {
          await postJson('/aside-config', { sessionId, enabled: !on });
          showFlash(!on ? t('asideEnableDone') : t('asideDisableDone'));
        });
      }

      function saveSeedMemory() {
        if (!seed || !seed.trim()) {
          showFlash(t('memoryEmpty'));
          return;
        }
        runAction('memory', async function () {
          await postJson('/memory', { sessionId, action: 'add', text: seed, scope: 'global' });
          showFlash(t('memorySaved'));
        });
      }

      function runExperiment() {
        runAction('experiment', async function () {
          if (!sessionId) throw new Error(t('noSession'));
          if (dirty) {
            await postJson('/strategy', { sessionId, count: Number(count), focus: focus || '', delaySec: Number(delaySec), reason: 'before-experiment' });
            setDirty(false);
          }
          await postJson('/experiment', { sessionId, seed: seed || '', count: Number(count) });
          setOpen(true);
          showFlash(t('experimentStarted'));
        });
      }

      function clearAll() {
        const confirmed = typeof window !== 'undefined' && typeof window.confirm === 'function'
          ? window.confirm(t('confirmClear'))
          : true;
        if (!confirmed) return;
        runAction('clear', async function () {
          await postJson('/clear', { sessionId });
          showFlash(t('cleared'));
        });
      }

      function requestDecision(scan, candidate, action) {
        setActionErr('');
        setPendingDecision({ scanId: scan.id, candidateId: candidate.id, action });
        setDecisionNote(action === 'upwell' ? '可验证，值得进入主线检验' : '远域结构不足或风险偏高');
      }

      function decide() {
        if (!pendingDecision) return;
        const chosen = pendingDecision;
        const note = String(decisionNote || '').trim().slice(0, 300);
        runAction(chosen.action, async function () {
          await postJson('/candidate', {
            sessionId,
            scanId: chosen.scanId,
            candidateId: chosen.candidateId,
            action: chosen.action,
            note,
          });
          setPendingDecision(null);
          setDecisionNote('');
          showFlash(chosen.action === 'upwell' ? t('upwelled') : t('archived'));
        });
      }

      function restoreCandidate(scan, candidate) {
        runAction('restore', async function () {
          await postJson('/candidate', {
            sessionId,
            scanId: scan.id,
            candidateId: candidate.id,
            action: 'restore',
          });
          showFlash(t('restored'));
        });
      }

      function withdrawCandidate(scan, candidate) {
        runAction('withdraw', async function () {
          await postJson('/candidate', {
            sessionId,
            scanId: scan.id,
            candidateId: candidate.id,
            action: 'withdraw',
          });
          showFlash(t('withdrawn'));
        });
      }

      function setDirection(candidate) {
        const next = shortText((candidate.title || '') + '：' + (candidate.nextCheck || candidate.idea || ''), 500);
        runAction('direction', async function () {
          await postJson('/strategy', { sessionId, count: Number(count), focus: next, delaySec: Number(delaySec), reason: 'direction' });
          setDirty(false);
          showFlash(t('directionSet'));
        });
      }

      const scans = st && Array.isArray(st.scans) ? st.scans : [];
      const latest = scans.length ? scans[0] : null;
      const older = scans.slice(1);
      const summary = st && st.summary ? st.summary : null;
      const audits = st && st.audits ? st.audits : null;
      const autoState = st && st.auto ? st.auto : null;
      const lessons = scStrategy && Array.isArray(scStrategy.lessons) ? scStrategy.lessons : [];
      const experiments = st && Array.isArray(st.experiments) ? st.experiments : [];
      const latestExperiment = experiments.length ? experiments[0] : null;

      function groupLabel(name) {
        if (name === 'real') return t('experimentGroupReal');
        if (name === 'permuted') return t('experimentGroupPermuted');
        return t('experimentGroupEmpty');
      }

      function expStatusText(status) {
        if (status === 'running') return t('expRunning');
        if (status === 'done') return t('expDone');
        if (status === 'cancelled') return t('expCancelled');
        return t('expError');
      }
      let isolatedCount = 0;
      for (const scan of scans) {
        for (const candidate of (scan.candidates || [])) {
          if (candidate.status === 'isolated') isolatedCount += 1;
        }
      }
      if (summary && typeof summary.isolated === 'number') isolatedCount = summary.isolated;
      const statusText = !sessionId ? t('noSession') : scanning ? t('scanning') : isolatedCount ? t('candidateCount', { n: isolatedCount }) : t('idle');
      const pillColor = scanning ? C.warn : isolatedCount ? C.ok : C.muted;

      function scanStatusText(status) {
        if (status === 'running') return t('scanStatusRunning');
        if (status === 'done') return t('scanStatusDone');
        if (status === 'cancelled') return t('scanStatusCancelled');
        return t('scanStatusError');
      }

      function renderCandidate(scan, candidate) {
        const status = candidate.status || 'isolated';
        const borderColor = status === 'upwelled' ? C.ok : status === 'isolated' ? C.warn : C.muted;
        const statusLabel = status === 'upwelled' ? t('statusUpwelled') : status === 'isolated' ? t('statusIsolated') : t('statusArchived');
        const mappingsText = Array.isArray(candidate.mappings) && candidate.mappings.length
          ? candidate.mappings.map(function (mapping) {
              return (mapping.from || '?') + ' → ' + (mapping.to || '?') + '（' + (mapping.relation || '?') + '）';
            }).join('；')
          : '';
        const fields = [
          ['sources', candidate.sources && candidate.sources.length ? candidate.sources.join('；') : ''],
          ['mappings', mappingsText],
          ['recombination', candidate.recombination || ''],
          ['counterexample', candidate.counterexample || ''],
          ['nextCheck', candidate.nextCheck || ''],
          ['risk', candidate.risk || ''],
          ['decisionNote', candidate.decisionNote || ''],
        ];
        const waitSeconds = status === 'isolated'
          ? Math.max(0, Math.ceil((Number(candidate.reviewReadyAt || 0) - Date.now()) / 1000))
          : 0;
        return h('div', { key: candidate.id, style: { ...S.card, borderLeftColor: borderColor } },
          h('div', { style: S.cardHead },
            h('span', { style: S.cardTitle }, shortText(candidate.title || t('untitled'), 80)),
            h('span', { style: { ...S.pill, color: borderColor, borderColor: borderColor } }, statusLabel)
          ),
          h('div', { style: S.cardIdea }, candidate.idea || ''),
          fields.filter(function (pair) { return pair[1]; }).map(function (pair) {
            return h('div', { key: pair[0], style: S.fieldRow },
              h('span', { style: S.fieldLabel }, t(pair[0])),
              h('span', { style: S.fieldValue }, pair[1]));
          }),
          status === 'isolated'
            ? (waitSeconds > 0
                ? h('div', { style: S.cardNote }, t('reviewCooldown', { n: waitSeconds }))
                : h('div', { style: S.cardActions },
                    h('button', { type: 'button', style: S.smallPrimary, disabled: !!busy, onClick: function () { requestDecision(scan, candidate, 'upwell'); } }, t('upwell')),
                    h('button', { type: 'button', style: S.smallBtn, disabled: !!busy, onClick: function () { requestDecision(scan, candidate, 'archive'); } }, t('archive')),
                    h('button', { type: 'button', style: S.link, disabled: !!busy, onClick: function () { setDirection(candidate); } }, t('setDirection'))
                  ))
            : status === 'archived'
              ? h('div', { style: S.cardActions },
                  h('span', { style: S.cardNote }, t('archivedNote')),
                  h('button', { type: 'button', style: S.link, disabled: !!busy, onClick: function () { restoreCandidate(scan, candidate); } }, t('restore'))
                )
              : h('div', null,
                  h('div', { style: S.cardNote }, t('upwelledNote')),
                  h('div', { style: S.cardActions },
                    h('button', { type: 'button', style: S.link, disabled: !!busy, onClick: function () { withdrawCandidate(scan, candidate); } }, t('withdraw'))
                  )
                )
        );
      }

      function renderScan(scan) {
        const candidates = Array.isArray(scan.candidates) ? scan.candidates : [];
        const metaParts = [];
        if (scan.provider || scan.model) metaParts.push((scan.provider ? scan.provider + '/' : '') + (scan.model || ''));
        if (scan.durationMs != null) metaParts.push((Math.round(scan.durationMs / 100) / 10) + 's');
        if (scan.source === 'auto') metaParts.push(t('autoSource'));
        if (scan.source === 'quiet') metaParts.push(t('quietSource'));
        const probes = scan.probes || null;
        const probeLine = probes
          ? h('div', { style: S.scanLine, title: t('probeHint') },
              t('probesLine', {
                o: Number(probes.oProxy).toFixed(2),
                e: Number(probes.eProxy).toFixed(2),
                corridor: t(probes.inCorridor ? 'inCorridor' : 'outCorridor'),
                p: Math.round(Number(probes.schemaPassRate) * 100),
                nov: Number(probes.avgLexicalNovelty).toFixed(2),
                st: Number(probes.avgStructure).toFixed(2),
                g: Number(probes.avgGrounding).toFixed(2),
              }))
          : null;
        const memoryUsed = Array.isArray(scan.memoryUsed) ? scan.memoryUsed : [];
        return h('div', { key: scan.id, style: S.scan },
          h('div', { style: S.scanHead },
            h('span', {
              style: {
                ...S.pill,
                color: scan.status === 'error' ? C.err : scan.status === 'done' ? C.ok : scan.status === 'running' ? C.warn : C.muted,
              },
            }, scanStatusText(scan.status)),
            h('span', { style: S.muted }, fmtTime(scan.at)),
            h('span', { style: S.scanMeta }, metaParts.join(' · '))
          ),
          h('div', { style: S.scanLine }, t('goal') + '：' + shortText(scan.goal, 220)),
          scan.seed ? h('div', { style: S.scanLine }, t('seed') + '：' + shortText(scan.seed, 220)) : null,
          probeLine,
          scan.rejected && scan.rejected.length
            ? h('div', { style: S.scanLine }, t('rejected', { n: scan.rejected.length }))
            : null,
          scan.error && scan.status !== 'cancelled' ? h('div', { style: S.errorBox }, t('scanError') + scan.error) : null,
          memoryUsed.length ? h('details', { style: S.details },
            h('summary', { style: S.summary }, t('memoryUsed', { n: memoryUsed.length })),
            memoryUsed.map(function (entry, index) {
              return h('div', { key: entry.id || index, style: S.scanLine }, entry.title + ' · ' + entry.kind + ' · ' + shortText(entry.sourceSessionId || '', 26));
            })
          ) : null,
          scan.feedbackUsed && scan.feedbackUsed !== '（暂无）' ? h('details', { style: S.details },
            h('summary', { style: S.summary }, t('feedbackUsed')),
            h('pre', { style: S.pre }, scan.feedbackUsed)
          ) : null,
          scan.contextExcerpt ? h('details', { style: S.details },
            h('summary', { style: S.summary }, t('contextExcerpt')),
            h('pre', { style: S.pre }, scan.contextExcerpt)) : null,
          candidates.length
            ? candidates.map(function (candidate) { return renderCandidate(scan, candidate); })
            : (scan.status === 'done' ? h('div', { style: { ...S.muted, marginTop: '6px' } }, t('noCandidatesInScan')) : null)
        );
      }

      const experimentRevealed = !!(latestExperiment && latestExperiment.status !== 'running');
      const blindMapping = experimentRevealed && latestExperiment && Array.isArray(latestExperiment.blindMapping)
        ? latestExperiment.blindMapping
        : [];
      const judgeResult = latestExperiment && latestExperiment.judge && latestExperiment.judge.ok && latestExperiment.judge.result
        ? latestExperiment.judge.result
        : null;
      const judgeScores = judgeResult && judgeResult.scores && typeof judgeResult.scores === 'object' ? judgeResult.scores : null;
      const blindGroupByLabel = new Map(blindMapping.map(function (item) { return [item.label, item.group]; }));
      const scoreRows = judgeScores
        ? (blindMapping.length ? blindMapping.map(function (item) { return item.label; }) : Object.keys(judgeScores)).map(function (label) {
            const row = judgeScores[label];
            return row && typeof row === 'object' ? { label, row } : null;
          }).filter(Boolean)
        : [];
      function scoreNum(value) {
        const n = Number(value);
        return Number.isFinite(n) ? String(Math.round(n * 100) / 100) : '—';
      }

      if (!open && !aside) return null;
      const popover = aside ? h('div', {
        'data-mitagleam-popover': 'true',
        role: 'dialog',
        'aria-label': t('brandFull'),
        style: {
          position: 'fixed', right: '18px', bottom: '180px', zIndex: 2147483000,
          width: 'min(320px, calc(100vw - 24px))', boxSizing: 'border-box',
          padding: '10px 12px', borderRadius: '12px', border: '1px solid ' + C.borderSoft,
          background: 'var(--dsw-alias-bg-layer-1, #1f2125)', color: C.text,
          boxShadow: '0 10px 28px rgba(0,0,0,.22)',
          font: 'inherit', fontSize: '12px', lineHeight: 1.65,
        },
      },
        h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' } },
          h('span', { style: { color: C.ok, fontSize: '10px', fontWeight: 650, letterSpacing: '.055em' } }, t('brandFull')),
          h('button', {
            type: 'button',
            style: { border: 'none', background: 'transparent', color: C.muted, cursor: 'pointer', font: 'inherit', fontSize: '14px', lineHeight: 1, padding: '0 2px' },
            'aria-label': t('asideClose'),
            onClick: function () { setAside(null); },
          }, '×')
        ),
        aside.loading
          ? h('div', { style: { color: C.muted } }, t('asideLoading'))
          : aside.error
            ? h('div', { style: { color: C.err, overflowWrap: 'anywhere' } }, t('asideError') + aside.error)
            : h('div', { style: { whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }, aside.note || ''),
        h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center', justifyContent: 'space-between', marginTop: '7px' } },
          h('button', {
            type: 'button',
            style: { border: 'none', background: 'transparent', color: C.muted, cursor: 'pointer', font: 'inherit', fontSize: '11px', padding: 0 },
            onClick: function () { setAside(null); },
          }, t('collapse')),
          h('button', {
            type: 'button',
            style: { border: 'none', background: 'transparent', color: C.link, cursor: 'pointer', font: 'inherit', fontSize: '11px', padding: 0 },
            onClick: function () { setAside(null); setOpen(true); },
          }, t('labOpen'))
        )
      ) : null;

      const lab = open
        ? h('div', { style: S.root },
            h('div', { style: S.panel, role: 'region', 'aria-label': t('brand') },
              h('div', { style: S.panelHead },
                h('div', { style: S.titleRow }, h(Mark, { size: 20 }), h('strong', null, t('panelTitle'))),
                h('button', { type: 'button', style: S.link, onClick: function () { setOpen(false); } }, t('collapse'))
              ),
              h('div', { style: S.desc }, t('description')),
              loadErr ? h('div', { style: S.errorBox }, t('loadError') + loadErr) : null,
              actionErr ? h('div', { style: S.errorBox }, actionErr) : null,
              st && st.stateNotice ? h('div', { style: S.errorBox }, t('stateNoticeLabel') + st.stateNotice) : null,
              st && st.persistError ? h('div', { style: S.errorBox }, t('persistErrorLabel') + st.persistError) : null,
              flash ? h('div', { style: S.flashBox }, flash) : null,
              pendingDecision ? h('div', { style: S.card },
                h('div', { style: S.cardTitle }, t(pendingDecision.action === 'upwell' ? 'reasonUpwell' : 'reasonArchive')),
                h('textarea', {
                  value: decisionNote, rows: 2, maxLength: 300, style: { ...S.textarea, marginTop: '6px' },
                  onChange: function (event) { setDecisionNote(event.target.value); },
                }),
                h('div', { style: S.cardActions },
                  h('button', { type: 'button', style: S.smallPrimary, disabled: !!busy, onClick: decide }, t('decisionConfirm')),
                  h('button', { type: 'button', style: S.smallBtn, disabled: !!busy, onClick: function () { setPendingDecision(null); setDecisionNote(''); } }, t('decisionCancel'))
                )
              ) : null,
              h('div', { style: S.actionRow },
                h('button', {
                  type: 'button', style: S.primary, disabled: !!busy || scanning || !sessionId,
                  onClick: startScan,
                }, busy === 'scan' || scanning ? t('starting') : t('start')),
                scanning ? h('button', {
                  type: 'button', style: S.btn, disabled: busy === 'cancel',
                  onClick: cancelScan,
                }, busy === 'cancel' ? t('stopping') : t('stop')) : null,
                h('button', { type: 'button', style: S.link, onClick: function () { void refresh(); } }, t('refresh'))
              ),
              scanning ? h('div', { style: S.muted }, t('scanningDetail')) : null,
              h('details', { style: S.details },
                h('summary', { style: S.summary }, t('autoTitle')),
                h('div', { style: S.settingsRow },
                  h('label', { style: S.muted }, t('autoInterval'),
                    h('select', {
                      value: String(autoInterval), style: S.select,
                      onChange: function (event) { setAutoInterval(Number(event.target.value)); },
                    }, [30, 60, 120, 300].map(function (n) { return h('option', { key: n, value: String(n) }, n + 's'); }))
                  ),
                  h('label', { style: S.muted }, t('autoPulses'),
                    h('select', {
                      value: String(autoPulses), style: S.select,
                      onChange: function (event) { setAutoPulses(Number(event.target.value)); },
                    }, [1, 2, 3, 5].map(function (n) { return h('option', { key: n, value: String(n) }, String(n)); }))
                  ),
                  h('button', {
                    type: 'button', style: autoState && autoState.enabled ? S.smallBtn : S.smallPrimary,
                    disabled: !!busy || !sessionId, onClick: toggleAuto,
                  }, autoState && autoState.enabled ? t('autoStop') : t('autoStart'))
                ),
                h('div', { style: S.muted }, autoState && autoState.enabled
                  ? t('autoRemaining', { n: autoState.pulsesRemaining, s: autoState.intervalSec })
                  : t('autoOff')),
                autoState && autoState.lastError ? h('div', { style: S.errorBox }, t('autoLastError') + autoState.lastError) : null,
                h('div', { style: S.muted }, t('autoHint'))
              ),
              h('div', { style: S.settingsRow },
                h('span', { style: S.muted }, t('asideConfigLabel', {
                  state: st && st.aside && st.aside.enabled ? t('asideOn') : t('asideOff'),
                })),
                h('button', {
                  type: 'button', style: S.smallBtn, disabled: !!busy || !sessionId, onClick: toggleAsideConfig,
                }, st && st.aside && st.aside.enabled ? t('asideDisableBtn') : t('asideEnableBtn')),
                st && st.aside && typeof st.aside.offers === 'number'
                  ? h('span', { style: S.muted }, t('asideOffers', { n: st.aside.offers }))
                  : null
              ),
              h('label', { style: S.label }, t('seedLabel')),
              h('textarea', {
                value: seed, rows: 2, maxLength: 1800, style: S.textarea,
                placeholder: t('seedPlaceholder'),
                onChange: function (event) { setSeed(event.target.value); },
              }),
              h('div', { style: { ...S.actionRow, marginBottom: '2px' } },
                h('button', { type: 'button', style: S.smallBtn, disabled: !!busy, onClick: saveSeedMemory }, t('memorySave')),
                h('button', { type: 'button', style: S.smallBtn, disabled: !!busy || scanning || !sessionId, onClick: runExperiment }, t('experimentRun'))
              ),
              h('details', { style: S.details },
                h('summary', { style: S.summary }, t('settings')),
                h('div', { style: S.settingsRow },
                  h('label', { style: S.muted }, t('countLabel'),
                    h('select', {
                      value: String(count), style: S.select,
                      onChange: function (event) { setCount(Number(event.target.value)); setDirty(true); },
                    }, [1, 2, 3, 4, 5].map(function (n) { return h('option', { key: n, value: String(n) }, String(n)); }))
                  ),
                  h('label', { style: S.muted }, t('delayLabel'),
                    h('select', {
                      value: String(delaySec), style: S.select,
                      onChange: function (event) { setDelaySec(Number(event.target.value)); setDirty(true); },
                    }, [0, 5, 15, 30, 60].map(function (n) { return h('option', { key: n, value: String(n) }, n + 's'); }))
                  )
                ),
                h('label', { style: S.label }, t('focusLabel')),
                h('input', {
                  type: 'text', value: focus, maxLength: 500, style: S.input,
                  placeholder: t('focusPlaceholder'),
                  onChange: function (event) { setFocus(event.target.value); setDirty(true); },
                }),
                h('div', { style: { ...S.actionRow, marginBottom: '2px' } },
                  h('button', { type: 'button', style: S.btn, disabled: busy === 'save' || !dirty, onClick: saveStrategy },
                    busy === 'save' ? t('saving') : t('saveStrategy')),
                  scStrategy && scStrategy.canUndo
                    ? h('button', { type: 'button', style: S.link, disabled: busy === 'undo', onClick: undoStrategy }, t('undoStrategy'))
                    : null,
                  dirty ? h('span', { style: S.muted }, t('unsaved')) : null
                ),
                h('div', { style: S.label }, t('lessonsTitle', { n: lessons.length })),
                lessons.length
                  ? lessons.map(function (lesson, index) {
                      return h('div', { key: index, style: S.scanLine }, '· ' + lesson);
                    })
                  : h('div', { style: S.muted }, t('noLessons'))
              ),
              st === null && !loadErr ? h('div', { style: { ...S.muted, marginTop: '8px' } }, t('loading')) : null,
              st !== null && !scans.length ? h('div', { style: { ...S.muted, marginTop: '8px' } }, t('noCandidates')) : null,
              latest ? renderScan(latest) : null,
              older.length
                ? h('details', { style: S.details },
                    h('summary', { style: S.summary }, t('history', { n: older.length })),
                    older.map(function (scan) { return renderScan(scan); })
                  )
                : null,
              latestExperiment ? h('details', { style: S.details },
                h('summary', { style: S.summary }, t('experimentTitle', { n: experiments.length }) + ' · ' + expStatusText(latestExperiment.status)),
                h('div', { style: S.scanLine }, t('experimentGroups', {
                  real: latestExperiment.memory && Array.isArray(latestExperiment.memory.real) ? latestExperiment.memory.real.length : 0,
                  permuted: latestExperiment.memory && Array.isArray(latestExperiment.memory.permuted) ? latestExperiment.memory.permuted.length : 0,
                })),
                (latestExperiment.groups || []).map(function (group) {
                  return h('div', { key: group.name, style: S.scanLine }, t('experimentGroupLine', {
                    group: groupLabel(group.name),
                    n: group.candidates ? group.candidates.length : 0,
                    r: group.rejected ? group.rejected.length : 0,
                    o: group.probes && Number.isFinite(Number(group.probes.oProxy)) ? Number(group.probes.oProxy).toFixed(2) : '-',
                    ms: group.durationMs != null ? Math.round(group.durationMs / 100) / 10 : '-',
                  }));
                }),
                blindMapping.length ? h('div', { style: S.scanLine },
                  t('experimentBlindMap', {
                    map: blindMapping.map(function (item) { return item.label + ' = ' + groupLabel(item.group); }).join(' · '),
                  })
                ) : null,
                latestExperiment.judge && latestExperiment.judge.ok && latestExperiment.judge.result
                  ? h('div', { style: S.scanLine }, t('experimentJudge', {
                    ranking: Array.isArray(latestExperiment.judge.result.ranking) ? latestExperiment.judge.result.ranking.join(' > ') : '—',
                  }))
                  : (latestExperiment.status === 'done' && latestExperiment.judge && !latestExperiment.judge.ok
                    ? h('div', { style: S.errorBox }, t('experimentNoJudge') + ' — ' + (latestExperiment.judge.error || ''))
                    : null),
                judgeResult && scoreRows.length ? h('div', { style: S.scanLine },
                  h('div', { style: S.muted }, t('experimentScoresTitle')),
                  scoreRows.map(function (item) {
                    return h('div', { key: 'score-' + item.label, style: S.scanLine },
                      t('experimentScoreLine', {
                        label: item.label,
                        group: blindGroupByLabel.has(item.label) ? groupLabel(blindGroupByLabel.get(item.label)) : '—',
                        structure: scoreNum(item.row.structure),
                        counterexample: scoreNum(item.row.counterexample),
                        feasibility: scoreNum(item.row.feasibility),
                        farDomain: scoreNum(item.row.farDomain),
                        total: scoreNum(item.row.total),
                      }));
                  })
                ) : null,
                latestExperiment.error ? h('div', { style: S.errorBox }, t('scanError') + latestExperiment.error) : null,
                h('div', { style: S.muted }, t('experimentNote'))
              ) : null,
              audits ? h('details', { style: S.details },
                h('summary', { style: S.summary }, t('auditTitle', {
                  n: audits.count,
                  status: audits.ok ? t('auditOk') : t('auditBad', { at: audits.brokenAt || '?' }),
                })),
                (audits.entries || []).map(function (entry) {
                  return h('div', { key: entry.seq, style: S.scanLine },
                    '#' + entry.seq + ' ' + fmtTime(entry.at) + ' ' + entry.type +
                    (entry.sessionId ? ' · ' + shortText(entry.sessionId, 20) : '')
                  );
                })
              ) : null,
              h('div', { style: S.footer },
                h('div', { style: S.footerText },
                  summary ? h('div', null, t('memoryStats', { total: summary.memoryTotal, own: summary.memoryOwn, cross: summary.memoryCross })) : null,
                  h('div', null, t('criteria')),
                  h('div', null, t('criteriaConsolidation')),
                  h('div', null, t('boundary'))
                ),
                scans.length
                  ? h('button', { type: 'button', style: S.dangerBtn, disabled: !!busy, onClick: clearAll }, t('clear'))
                  : null
              )
            )
          )
        : null;
      return h(React.Fragment, null, popover, lab);
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        translate = ctx.locale.bind(NS);
        ctx.effect(function () { return ctx.locale.register(NS, { zh: ZH, en: EN }); }, 'mitagleam: dictionaries');
        ctx.slots.inject('conversation.session.header.utilities', function () {
          return ctx.slots.register({
            name: 'conversation.session.header.utilities',
            id: 'mitagleam-badge',
            order: -10,
            locale: NS,
          }, HeaderBadge);
        });
        ctx.slots.inject('conversation.composer.dock', function () {
          return ctx.slots.register({
            name: 'conversation.composer.dock',
            id: 'mitagleam',
            order: 60,
            locale: NS,
          }, Dock);
        });
      },
    };
  },
});
