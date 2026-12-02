/**
 * Client half of compute-lock.
 *
 * Two surfaces, one store:
 *  - `shell.overlay`          the frame-wide lock screen (order 1000). It
 *                             registers in that slot for lifecycle only and
 *                             renders through a portal into document.body, so
 *                             it also covers the surfaces the app portals
 *                             beside #root (Settings, Plugin Manager, the
 *                             drawer, the Windows titlebar);
 *  - `sidebar.footer.action`  a discreet toggle next to Settings.
 *
 * The lock is real rather than decorative: the scrim sets pointer-events:auto
 * so every click lands on it, and a capture-phase keydown listener on window
 * swallows keyboard input, so the composer underneath receives no characters.
 * Ctrl+Alt+B toggles the lock, and typing `letmeout` releases it. Neither
 * escape hatch draws anything on screen. Reloading the page releases it too,
 * because the locked flag is deliberately not persisted.
 */
window.__ModuleLoader__.load({
  id: 'compute-lock',
  factory(require) {
    const React = require('react');
    const ReactDOM = require('react-dom');
    const h = React.createElement;
    const NS = 'compute-lock';

    /* ------------------------------------------------------------------ copy */

    const DICT = {
      zh: {
        'hdr.brand': 'DSH 运行时',
        'hdr.title': '高负载运算',
        'hdr.live': '运行中',
        'hdr.locked': '本机输入已锁定',
        'hero.title': 'Agent 正在大量思考',
        'hero.body': '模型正进行多轮自我检验、工具调用与子代理协作。此窗口已由运行时接管，请勿关闭或输入任何内容。',
        'metric.cpu': 'CPU 使用率',
        'metric.gpu': 'GPU 使用率',
        'metric.vram': 'VRAM',
        'metric.tokens': 'Token 用量',
        'metric.subagents': '子代理',
        'metric.cache': '前缀缓存',
        'foot.elapsed': '执行时间',
        'foot.step': '步骤 {n} / {total}',
        'foot.eta': '预估剩余时间',
        'foot.note': '键盘与指针输入已由运行时拦截。',
        'ids': 'session {s} · runtime {v}',
        'action.label': '运算监控',
        'action.title': '显示运算负载监控画面',
        'log.read': 'tool › 读取 {path} {size}',
        'log.think': '思考 › 展开 {n} 条候选路径',
        'log.sub': '子代理 › agent-{n} 已启动 · 模型 {model}',
        'log.cache': '缓存 › 命中 {pct}%（前缀 {n}K）',
        'log.grep': 'tool › 搜索 "TODO|FIXME" — {n} 处',
        'log.compile': 'compile › tsc --noEmit 通过（{n}.{m}s）',
        'log.tokens': 'token › {a} / {b}（{pct}%）',
        'log.write': 'fs › 写入 {path} {size}',
        'log.plan': 'plan › 步骤 {n}/{total} · 验证 → 修正',
        'log.net': 'net › llm.stream 200 ok · 首字 {n}ms',
        'log.test': 'test › pnpm vitest run — {n} 通过，{m} 跳过',
        'log.verify': 'verify › {n} 项断言未通过，重新规划',
      },
      zhHant: {
        'hdr.brand': 'DSH 執行階段',
        'hdr.title': '高負載運算',
        'hdr.live': '執行中',
        'hdr.locked': '本機輸入已鎖定',
        'hero.title': 'Agent 正在大量思考',
        'hero.body': '模型正進行多輪自我檢驗、工具呼叫與子代理協作。此視窗已由執行階段接管，請勿關閉或輸入任何內容。',
        'metric.cpu': 'CPU 使用率',
        'metric.gpu': 'GPU 使用率',
        'metric.vram': 'VRAM',
        'metric.tokens': 'Token 用量',
        'metric.subagents': '子代理',
        'metric.cache': '前綴快取',
        'foot.elapsed': '執行時間',
        'foot.step': '步驟 {n} / {total}',
        'foot.eta': '預估剩餘時間',
        'foot.note': '鍵盤與指標輸入已由執行階段攔截。',
        'ids': 'session {s} · runtime {v}',
        'action.label': '運算監控',
        'action.title': '顯示運算負載監控畫面',
        'log.read': 'tool › 讀取 {path} {size}',
        'log.think': '思考 › 展開 {n} 條候選路徑',
        'log.sub': '子代理 › agent-{n} 已啟動 · 模型 {model}',
        'log.cache': '快取 › 命中 {pct}%（前綴 {n}K）',
        'log.grep': 'tool › 搜尋 "TODO|FIXME" — {n} 筆',
        'log.compile': 'compile › tsc --noEmit 通過（{n}.{m}s）',
        'log.tokens': 'token › {a} / {b}（{pct}%）',
        'log.write': 'fs › 寫入 {path} {size}',
        'log.plan': 'plan › 步驟 {n}/{total} · 驗證 → 修正',
        'log.net': 'net › llm.stream 200 ok · 首字 {n}ms',
        'log.test': 'test › pnpm vitest run — {n} 通過，{m} 略過',
        'log.verify': 'verify › {n} 項斷言未通過，重新規劃',
      },
      en: {
        'hdr.brand': 'DSH runtime',
        'hdr.title': 'Heavy compute',
        'hdr.live': 'Running',
        'hdr.locked': 'Local input locked',
        'hero.title': 'Agent is thinking hard',
        'hero.body': 'The model is running several rounds of self-checking, tool calls and subagent collaboration. The runtime has taken over this window — do not close it or type anything.',
        'metric.cpu': 'CPU load',
        'metric.gpu': 'GPU load',
        'metric.vram': 'VRAM',
        'metric.tokens': 'Tokens used',
        'metric.subagents': 'Subagents',
        'metric.cache': 'Prefix cache',
        'foot.elapsed': 'Elapsed',
        'foot.step': 'Step {n} of {total}',
        'foot.eta': 'Time left',
        'foot.note': 'Keyboard and pointer input are held by the runtime.',
        'ids': 'session {s} · runtime {v}',
        'action.label': 'Compute monitor',
        'action.title': 'Show the compute load monitor',
        'log.read': 'tool › read {path} {size}',
        'log.think': 'thinking › branching across {n} candidate paths',
        'log.sub': 'subagent › agent-{n} spawned · model {model}',
        'log.cache': 'cache › hit {pct}% (prefix {n}K)',
        'log.grep': 'tool › grep "TODO|FIXME" — {n} matches',
        'log.compile': 'compile › tsc --noEmit ok ({n}.{m}s)',
        'log.tokens': 'token › {a} / {b} ({pct}%)',
        'log.write': 'fs › write {path} {size}',
        'log.plan': 'plan › step {n}/{total} · verify → refine',
        'log.net': 'net › llm.stream 200 ok · first-token {n}ms',
        'log.test': 'test › pnpm vitest run — {n} passed, {m} skipped',
        'log.verify': 'verify › {n} failed assertions, re-planning',
      },
    };

    function dictFor(localeId) {
      if (/hant|[_-](tw|hk|mo)\b/i.test(localeId)) return DICT.zhHant;
      if (/^zh/i.test(localeId)) return DICT.zh;
      return DICT.en;
    }

    /* --------------------------------------------------------------- helpers */

    const rand = (min, max) => min + Math.random() * (max - min);
    const clamp = (value, min, max) => (value < min ? min : value > max ? max : value);
    const pad2 = (value) => (value < 10 ? '0' + value : String(value));
    const number = (value) => Math.round(value).toLocaleString('en-US');
    const mmss = (seconds) => {
      const total = Math.max(0, Math.round(seconds));
      return pad2(Math.floor(total / 60)) + ':' + pad2(total % 60);
    };
    const clockTime = (date) => pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ':' + pad2(date.getSeconds());

    function subst(text, vars) {
      let out = String(text);
      for (const key of Object.keys(vars)) {
        out = out.split('{' + key + '}').join(String(vars[key]));
      }
      return out;
    }

    /* ------------------------------------------------------------------ text */

    let localeFace;
    let translate;
    let detachLocale;
    const localeWatchers = new Set();

    function notifyLocaleWatchers() {
      for (const watcher of [...localeWatchers]) {
        try {
          watcher();
        } catch (error) {
          /* a dead subscriber must not break the service */
        }
      }
    }

    function acquireLocale(ctx) {
      try {
        if (typeof ctx.get === 'function') return ctx.get('locale');
      } catch (error) {
        /* the service is optional: the local dictionary takes over */
      }
      return undefined;
    }

    function activeLocaleId() {
      if (localeFace) {
        try {
          const snapshot = localeFace.getLocale();
          if (snapshot && typeof snapshot.active === 'string') return snapshot.active;
        } catch (error) {
          /* fall through to the navigator hint */
        }
      }
      if (typeof navigator !== 'undefined' && typeof navigator.language === 'string') return navigator.language;
      return '';
    }

    function t(key, vars) {
      let text;
      if (translate) {
        try {
          text = translate(key);
        } catch (error) {
          text = undefined;
        }
      }
      if (!text || text === key) {
        const dict = dictFor(activeLocaleId());
        text = dict[key] || DICT.en[key] || key;
      }
      return vars ? subst(text, vars) : text;
    }

    function registerLocales(face) {
      if (!face || typeof face.register !== 'function') return [];
      const ids = [];
      const seen = new Set();
      const add = (id) => {
        if (typeof id === 'string' && id && !seen.has(id)) {
          seen.add(id);
          ids.push(id);
        }
      };
      add('en');
      add('zh');
      add('zh-Hant');
      try {
        const snapshot = face.getLocale();
        const locales = (snapshot && snapshot.locales) || [];
        for (const definition of locales) add(definition && definition.id);
      } catch (error) {
        /* the three baseline tags are enough to render the overlay */
      }
      const disposers = [];
      for (const id of ids) {
        try {
          const dispose = face.register(NS, id, dictFor(id));
          if (typeof dispose === 'function') disposers.push(dispose);
        } catch (error) {
          /* duplicate or malformed tag: the local dictionary still renders */
        }
      }
      return disposers;
    }

    /* The Client locale entry can finish applying after this plugin (this plugin
       is `immediately: true`). `ctx.get('locale')` returns undefined in that
       window and does not wait, so dictionaries have to be registered the
       moment the service shows up, and mounted components have to be told to
       re-render with the new translations. */
    function attachLocale(face, cleanups) {
      if (!face || face === localeFace) return;
      if (detachLocale) {
        try {
          detachLocale();
        } catch (error) {
          /* the previous service is already gone */
        }
        detachLocale = undefined;
      }
      localeFace = face;
      try {
        translate = typeof face.bind === 'function' ? face.bind(NS) : undefined;
      } catch (error) {
        translate = undefined;
      }
      for (const dispose of registerLocales(face)) cleanups.push(dispose);
      if (typeof face.subscribe === 'function') {
        try {
          const unsubscribe = face.subscribe(notifyLocaleWatchers);
          if (typeof unsubscribe === 'function') detachLocale = unsubscribe;
        } catch (error) {
          detachLocale = undefined;
        }
      }
      notifyLocaleWatchers();
    }

    /* ----------------------------------------------------------------- store */

    const listeners = new Set();
    let lockState = { active: false, startedAt: 0 };

    function setActive(next) {
      if (lockState.active === next) return;
      lockState = { active: next, startedAt: next ? Date.now() - BASE_SECONDS * 1000 : 0 };
      for (const listener of listeners) listener();
    }

    function subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }

    function useActiveState() {
      const [snapshot, setSnapshot] = React.useState(lockState);
      React.useEffect(() => {
        const off = subscribe(() => setSnapshot(lockState));
        /* catch a toggle that landed between the first render and this effect */
        setSnapshot(lockState);
        return off;
      }, []);
      return snapshot;
    }

    function useLocaleTick() {
      const [, setTick] = React.useState(0);
      React.useEffect(() => {
        const bump = () => setTick((value) => value + 1);
        if (localeFace && typeof localeFace.subscribe === 'function') {
          try {
            return localeFace.subscribe(bump);
          } catch (error) {
            /* fall through to the plugin-level watcher */
          }
        }
        localeWatchers.add(bump);
        return () => {
          localeWatchers.delete(bump);
        };
      }, []);
    }

    /* -------------------------------------------------------------- contents */

    const SESSION_ID = Math.random().toString(16).slice(2, 10);
    const CONTEXT_LIMIT = 200000;
    const LAST_STEP = 12;
    const BASE_SECONDS = 402;
    /* One step per minute from 7 to 12 fills exactly 402 → 702 s, so the bar,
       the step counter and the ETA agree with each other at every moment. */
    const TOTAL_SECONDS = 702;

    function readRuntimeVersion() {
      try {
        const boot = window.__DSH_BOOT__;
        const release = boot && boot.release;
        if (release && typeof release.version === 'string' && release.version) return release.version;
      } catch (error) {
        /* the boot payload is optional */
      }
      try {
        if (typeof process !== 'undefined' && process && process.env && process.env.DSH_CLIENT_VERSION) {
          return String(process.env.DSH_CLIENT_VERSION);
        }
      } catch (error) {
        /* no build-time env in this bundle */
      }
      return '0.2.2';
    }

    const RUNTIME = readRuntimeVersion();

    function lockElapsed() {
      return lockState.active ? (Date.now() - lockState.startedAt) / 1000 : 0;
    }

    function currentStep(elapsed) {
      return clamp(7 + Math.floor(Math.max(0, elapsed - BASE_SECONDS) / 60), 7, LAST_STEP);
    }

    const FILE_PATHS = [
      'src/agent/loop.ts',
      'src/agent/tool-executor.ts',
      'lib/session/projection.ts',
      'src/tools/fs-read.ts',
      'packages/core/kv-store.ts',
      'src/plan/refine.ts',
      'src/tools/subagent.ts',
    ];
    const MODELS = ['deepseek-v3.2', 'deepseek-v3.1', 'deepseek-r1'];

    function createStats() {
      return {
        cpu: rand(78, 94),
        gpu: rand(83, 97),
        vram: rand(19.4, 22.8),
        cache: rand(63, 74),
        subagents: 4,
        tokens: 38412 + Math.round(rand(0, 4000)),
      };
    }

    function stepStats(previous) {
      const next = {
        cpu: clamp(previous.cpu + rand(-5, 5), 74, 98),
        gpu: clamp(previous.gpu + rand(-4, 4), 79, 99),
        vram: clamp(previous.vram + rand(-0.35, 0.35), 18.9, 23.6),
        cache: clamp(previous.cache + rand(-1.4, 1.4), 61, 79),
        subagents: previous.subagents,
        tokens: Math.min(CONTEXT_LIMIT - 3000, previous.tokens + Math.round(rand(900, 2800))),
      };
      if (Math.random() < 0.14) {
        next.subagents = clamp(next.subagents + (Math.random() < 0.5 ? -1 : 1), 3, 6);
      }
      return next;
    }

    let logSerial = 0;
    let logOffset = Math.floor(Math.random() * 12);

    function makeLine(stats) {
      const pick = (list) => list[Math.floor(Math.random() * list.length)];
      const size = () => rand(0.6, 9.4).toFixed(1) + ' KB';
      let key;
      let vars;
      switch ((logOffset + logSerial++) % 12) {
        case 0:
          key = 'log.read';
          vars = { path: pick(FILE_PATHS), size: size() };
          break;
        case 1:
          key = 'log.think';
          vars = { n: Math.round(rand(96, 420)) };
          break;
        case 2:
          key = 'log.sub';
          vars = { n: Math.round(rand(1, 9)), model: pick(MODELS) };
          break;
        case 3:
          key = 'log.cache';
          vars = { pct: rand(58, 78).toFixed(1), n: rand(12, 48).toFixed(1) };
          break;
        case 4:
          key = 'log.grep';
          vars = { n: Math.round(rand(4, 96)) };
          break;
        case 5:
          key = 'log.compile';
          vars = { n: Math.round(rand(1, 3)), m: Math.round(rand(10, 95)) };
          break;
        case 6:
          key = 'log.tokens';
          vars = {
            a: number(stats.tokens),
            b: number(CONTEXT_LIMIT),
            pct: ((stats.tokens / CONTEXT_LIMIT) * 100).toFixed(1),
          };
          break;
        case 7:
          key = 'log.write';
          vars = { path: pick(FILE_PATHS), size: size() };
          break;
        case 8:
          key = 'log.plan';
          vars = { n: stats.step, total: LAST_STEP };
          break;
        case 9:
          key = 'log.net';
          vars = { n: Math.round(rand(240, 1900)) };
          break;
        case 10:
          key = 'log.test';
          vars = { n: Math.round(rand(120, 480)), m: Math.round(rand(0, 12)) };
          break;
        default:
          key = 'log.verify';
          vars = { n: Math.round(rand(1, 4)) };
          break;
      }
      return { id: 'line-' + logSerial + '-' + Math.random().toString(16).slice(2, 6), time: clockTime(new Date()), text: t(key, vars) };
    }

    function seedLines(stats) {
      const lines = [];
      const view = { ...stats, step: currentStep(lockElapsed()) };
      for (let index = 0; index < 7; index += 1) lines.push(makeLine(view));
      return lines;
    }

    /* ------------------------------------------------------------------ icons */

    function GaugeIcon() {
      return h('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' },
        h('circle', { cx: 8, cy: 8, r: 6.1, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, opacity: 0.8 }),
        h('path', { d: 'M8 8 10.9 5.4', fill: 'none', stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round' }),
        h('circle', { cx: 8, cy: 8, r: 1.05, fill: 'currentColor' }));
    }

    function LockGlyph() {
      return h('svg', { viewBox: '0 0 14 14', 'aria-hidden': 'true', focusable: 'false' },
        h('path', { d: 'M4.4 6.2V4.9a2.6 2.6 0 0 1 5.2 0v1.3', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round' }),
        h('rect', { x: 3.2, y: 6.2, width: 7.6, height: 5.6, rx: 1.4, fill: 'currentColor' }));
    }

    /* ------------------------------------------------------------------ style */

    const STYLE_ID = 'dcl-compute-lock-style';
    const CSS = [
      '.dcl-root{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;',
      'padding:20px;box-sizing:border-box;overflow:hidden;pointer-events:auto;cursor:default;user-select:none;',
      'touch-action:none;background:rgba(3,6,11,.68);-webkit-backdrop-filter:blur(3px) saturate(.85);',
      'backdrop-filter:blur(3px) saturate(.85);font-family:inherit;font-size:13px;line-height:1.5;',
      'animation:dcl-fade 200ms ease-out}',
      '.dcl-panel{width:min(680px,94vw);max-height:92vh;overflow:hidden;display:flex;flex-direction:column;',
      'border-radius:14px;border:1px solid var(--dsw-alias-border-l1,rgba(127,137,158,.28));',
      'background:var(--dsw-alias-bg-layer-1,#141821);color:var(--dsw-alias-label-primary,#e6e9f0);',
      'box-shadow:0 24px 80px rgba(0,0,0,.45)}',
      '.dcl-head{display:flex;align-items:center;gap:10px;padding:12px 18px;',
      'border-bottom:1px solid var(--dsw-alias-border-l1,rgba(127,137,158,.22));',
      'background:var(--dsw-alias-bg-layer-2,#191e29)}',
      '.dcl-head-title{display:flex;align-items:baseline;gap:6px;font-size:12.5px;color:var(--dsw-alias-label-secondary,#9aa3b5)}',
      '.dcl-head-title strong{color:var(--dsw-alias-label-primary,#e6e9f0);font-weight:600;font-size:12.5px}',
      '.dcl-soft{opacity:.5}',
      '.dcl-dot{width:7px;height:7px;border-radius:50%;flex:none;background:var(--dsw-alias-state-success-primary,#34c38f);',
      'animation:dcl-ping 1.7s ease-out infinite}',
      '.dcl-pill{margin-left:auto;display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;',
      'font-size:11px;font-weight:600;letter-spacing:.04em;color:var(--dsw-alias-state-warn-primary,#e0a63a);',
      'border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#e0a63a) 45%,transparent)}',
      '.dcl-pill svg{width:12px;height:12px;display:block}',
      '.dcl-body{padding:18px 20px 16px;display:flex;flex-direction:column;gap:12px;min-height:0;overflow:auto}',
      '.dcl-kicker{display:inline-flex;align-items:center;gap:7px;font-size:11px;letter-spacing:.06em;',
      'text-transform:uppercase;color:var(--dsw-alias-label-secondary,#9aa3b5)}',
      '.dcl-spin{width:11px;height:11px;border-radius:50%;flex:none;',
      'border:1.6px solid color-mix(in srgb,var(--dsw-alias-brand-primary,#3e6bd6) 30%,transparent);',
      'border-top-color:var(--dsw-alias-brand-primary,#3e6bd6);animation:dcl-turn 900ms linear infinite}',
      '.dcl-hero{margin:0;font-size:20px;font-weight:650;letter-spacing:-.01em}',
      '.dcl-lead{margin:0;font-size:12.5px;line-height:1.65;color:var(--dsw-alias-label-secondary,#9aa3b5);max-width:94%}',
      '.dcl-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:2px}',
      '.dcl-tile{display:flex;flex-direction:column;gap:3px;padding:7px 10px;border-radius:9px;',
      'border:1px solid var(--dsw-alias-border-l1,rgba(127,137,158,.22));background:var(--dsw-alias-bg-base,#0f131a)}',
      '.dcl-tile-label{font-size:10.5px;letter-spacing:.03em;color:var(--dsw-alias-label-secondary,#9aa3b5)}',
      '.dcl-tile-value{font-size:15px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.01em}',
      '.dcl-log{height:150px;overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;gap:2px;',
      'padding:10px 12px;border-radius:10px;border:1px solid var(--dsw-alias-border-l1,rgba(127,137,158,.22));',
      'background:var(--dsw-alias-bg-layer-2,#191e29);',
      'font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:1.55;',
      'color:var(--dsw-alias-label-secondary,#9aa3b5)}',
      '.dcl-row{display:flex;gap:8px;min-width:0;white-space:nowrap}',
      '.dcl-row-time{flex:none;opacity:.68;font-variant-numeric:tabular-nums}',
      '.dcl-row-text{min-width:0;overflow:hidden;text-overflow:ellipsis}',
      '.dcl-caret{flex:none;width:6px;height:11px;margin-top:2px;border-radius:1px;',
      'background:var(--dsw-alias-brand-primary,#3e6bd6);animation:dcl-blink 1.05s step-end infinite}',
      '.dcl-foot{display:flex;flex-direction:column;gap:7px;margin-top:2px}',
      '.dcl-track{height:4px;border-radius:2px;overflow:hidden;background:var(--dsw-alias-border-l1,rgba(127,137,158,.22))}',
      '.dcl-fill{height:100%;border-radius:2px;background:var(--dsw-alias-brand-primary,#3e6bd6);',
      'transition:width 900ms cubic-bezier(.4,0,.2,1)}',
      '.dcl-foot-row{display:flex;align-items:center;justify-content:space-between;font-size:11px;letter-spacing:.02em;',
      'color:var(--dsw-alias-label-secondary,#9aa3b5);font-variant-numeric:tabular-nums}',
      '.dcl-mid{padding:0 8px}',
      '.dcl-note{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin-top:2px;padding-top:10px;',
      'border-top:1px solid var(--dsw-alias-border-l1,rgba(127,137,158,.16));font-size:12px;',
      'color:var(--dsw-alias-label-secondary,#9aa3b5)}',
      '.dcl-ids{flex:none;opacity:.75;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10.5px}',
      '.dcl-trigger{display:flex;align-items:center;gap:8px;width:100%;height:40px;margin:2px 0;padding:0 10px;',
      'border-radius:8px;border:1px solid transparent;background:transparent;color:var(--dsw-alias-label-secondary,#9aa3b5);',
      'font:inherit;font-size:14px;cursor:pointer;transition:background 120ms ease,color 120ms ease}',
      '.dcl-trigger:hover{background:color-mix(in srgb,var(--dsw-alias-label-secondary,#9aa3b5) 12%,transparent);',
      'color:var(--dsw-alias-label-primary,#e6e9f0)}',
      '.dcl-trigger[data-active="true"]{color:var(--dsw-alias-brand-primary,#3e6bd6);',
      'background:color-mix(in srgb,var(--dsw-alias-brand-primary,#3e6bd6) 12%,transparent)}',
      '.dcl-trigger[data-wide="false"]{width:36px;height:36px;justify-content:center;padding:0;margin:0 auto}',
      '.dcl-trigger:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#3e6bd6);outline-offset:1px}',
      '.dcl-trigger svg{display:block;width:16px;height:16px;flex:none}',
      '.dcl-trigger-label{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '@keyframes dcl-fade{from{opacity:0}to{opacity:1}}',
      '@keyframes dcl-ping{0%{box-shadow:0 0 0 0 rgba(52,195,143,.5)}70%{box-shadow:0 0 0 6px rgba(52,195,143,0)}100%{box-shadow:0 0 0 0 rgba(52,195,143,0)}}',
      '@keyframes dcl-turn{to{transform:rotate(360deg)}}',
      '@keyframes dcl-blink{0%,60%{opacity:1}61%,100%{opacity:0}}',
      '@media (prefers-reduced-motion:reduce){.dcl-root,.dcl-dot,.dcl-spin,.dcl-caret,.dcl-fill{animation:none;transition:none}}',
    ].join('\n');

    function installStyles() {
      const existing = document.getElementById(STYLE_ID);
      if (existing) existing.remove();
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = CSS;
      document.head.appendChild(style);
      return () => {
        style.remove();
      };
    }

    /* ------------------------------------------------------------- the lock */

    function LockOverlay() {
      useLocaleTick();
      const state = useActiveState();
      const [stats, setStats] = React.useState(createStats);
      const [lines, setLines] = React.useState(() => seedLines(createStats()));
      const rootRef = React.useRef(null);

      const statsRef = React.useRef(stats);
      statsRef.current = stats;

      React.useEffect(() => {
        if (!state.active) return undefined;
        const fresh = createStats();
        setStats(fresh);
        setLines(seedLines(fresh));
        if (rootRef.current && typeof rootRef.current.focus === 'function') {
          try {
            rootRef.current.focus({ preventScroll: true });
          } catch (error) {
            /* focus is a nicety, not a requirement */
          }
        }
        const metrics = setInterval(() => setStats(stepStats), 900);
        const log = setInterval(() => {
          const snapshot = statsRef.current;
          const line = makeLine({ ...snapshot, step: currentStep(lockElapsed()) });
          setLines((previous) => {
            const next = previous.slice(-6);
            next.push(line);
            return next;
          });
        }, 1250);
        return () => {
          clearInterval(metrics);
          clearInterval(log);
        };
      }, [state.active]);

      if (!state.active) return null;

      const elapsed = Math.max(0, (Date.now() - state.startedAt) / 1000);
      const step = currentStep(elapsed);
      const eta = Math.max(6, TOTAL_SECONDS - elapsed);
      const progress = Math.min(99, (elapsed / TOTAL_SECONDS) * 100);

      const tiles = [
        { key: 'metric.cpu', value: Math.round(stats.cpu) + '%' },
        { key: 'metric.gpu', value: Math.round(stats.gpu) + '%' },
        { key: 'metric.vram', value: stats.vram.toFixed(1) + ' / 24 GB' },
        { key: 'metric.tokens', value: number(stats.tokens) },
        { key: 'metric.subagents', value: String(stats.subagents) },
        { key: 'metric.cache', value: Math.round(stats.cache) + '%' },
      ];

      // The slot layer is z-index 20 inside the frame, so a scrim drawn inside
      // it can never cover surfaces the app portals to <body> (Settings z=1000,
      // Plugin Manager z=1100, the drawer and the Windows titlebar). Render into
      // document.body instead: there the scrim's z-index actually competes with
      // those portals and wins.
      return ReactDOM.createPortal(h('div', {
        className: 'dcl-root',
        ref: rootRef,
        tabIndex: -1,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-label': t('hero.title'),
        onContextMenu: (event) => {
          event.preventDefault();
        },
        onDragOver: (event) => {
          event.preventDefault();
        },
        onDrop: (event) => {
          event.preventDefault();
        },
      },
        h('div', { className: 'dcl-panel' },
          h('div', { className: 'dcl-head' },
            h('span', { className: 'dcl-dot', 'aria-hidden': 'true' }),
            h('div', { className: 'dcl-head-title' },
              h('strong', null, t('hdr.brand')),
              h('span', { className: 'dcl-soft' }, '·'),
              h('span', null, t('hdr.title'))),
            h('span', { className: 'dcl-pill' }, h(LockGlyph), h('span', null, t('hdr.locked')))),
          h('div', { className: 'dcl-body' },
            h('div', { className: 'dcl-kicker' },
              h('span', { className: 'dcl-spin', 'aria-hidden': 'true' }),
              h('span', null, t('hdr.live'))),
            h('h1', { className: 'dcl-hero' }, t('hero.title')),
            h('p', { className: 'dcl-lead' }, t('hero.body')),
            h('div', { className: 'dcl-grid' }, tiles.map((tile) =>
              h('div', { className: 'dcl-tile', key: tile.key },
                h('span', { className: 'dcl-tile-label' }, t(tile.key)),
                h('span', { className: 'dcl-tile-value' }, tile.value)))),
            h('div', { className: 'dcl-log' }, lines.map((line, index) =>
              h('div', { className: 'dcl-row', key: line.id },
                h('span', { className: 'dcl-row-time' }, line.time),
                h('span', { className: 'dcl-row-text' }, line.text),
                index === lines.length - 1
                  ? h('span', { className: 'dcl-caret', 'aria-hidden': 'true' })
                  : null))),
            h('div', { className: 'dcl-foot' },
              h('div', { className: 'dcl-track' },
                h('div', { className: 'dcl-fill', style: { width: progress.toFixed(2) + '%' } })),
              h('div', { className: 'dcl-foot-row' },
                h('span', null, t('foot.elapsed') + ' ' + mmss(elapsed)),
                h('span', { className: 'dcl-mid' }, t('foot.step', { n: step, total: LAST_STEP })),
                h('span', null, t('foot.eta') + ' ' + mmss(eta)))),
            h('div', { className: 'dcl-note' },
              h('span', null, t('foot.note')),
              h('span', { className: 'dcl-ids' }, t('ids', { s: SESSION_ID, v: RUNTIME })),
            ),
          ),
        ),
      ), document.body);
    }

    function LockTrigger(props) {
      useLocaleTick();
      const state = useActiveState();
      const wide = !props || props.wide !== false;
      return h('button', {
        type: 'button',
        className: 'dcl-trigger',
        'data-active': state.active ? 'true' : 'false',
        'data-wide': wide ? 'true' : 'false',
        title: t('action.title'),
        'aria-label': t('action.title'),
        'aria-pressed': state.active,
        onClick: () => {
          setActive(!lockState.active);
        },
      }, h(LockGlyph), wide ? h('span', { className: 'dcl-trigger-label' }, t('action.label')) : null);
    }

    /* ------------------------------------------------------------------ apply */

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.effect(() => {
          const cleanups = [installStyles()];
          let closed = false;
          let localeFiber;

          const attach = (face) => {
            if (closed) return;
            attachLocale(face, cleanups);
          };
          const onLocaleReady = (localeCtx) => {
            let face;
            try {
              face = localeCtx && localeCtx.locale;
            } catch (error) {
              face = undefined;
            }
            if (!face) face = acquireLocale(localeCtx);
            attach(face);
          };

          /* already-present service first, then wait for a late one */
          attach(acquireLocale(ctx));
          try {
            if (typeof ctx.inject === 'function') {
              localeFiber = ctx.inject(['locale'], onLocaleReady);
            }
          } catch (error) {
            localeFiber = undefined;
          }

          let buffer = '';
          const onKeyDown = (event) => {
            const key = typeof event.key === 'string' ? event.key : '';
            const lower = key.length === 1 ? key.toLowerCase() : '';

            /* the documented way out: an ordinary page reload still works */
            if (key === 'F5' || ((event.ctrlKey || event.metaKey) && lower === 'r' && !event.altKey)) return;

            if (event.ctrlKey && event.altKey && !event.repeat && lower === 'b') {
              buffer = '';
              event.preventDefault();
              event.stopPropagation();
              setActive(!lockState.active);
              return;
            }
            if (!lockState.active) return;

            if (lower) {
              buffer = (buffer + lower).slice(-12);
              if (buffer.indexOf('letmeout') !== -1) {
                buffer = '';
                event.preventDefault();
                event.stopPropagation();
                setActive(false);
                return;
              }
            }
            /* hold the keyboard: nothing reaches the composer underneath */
            event.preventDefault();
            event.stopPropagation();
          };

          window.addEventListener('keydown', onKeyDown, true);
          cleanups.push(() => window.removeEventListener('keydown', onKeyDown, true));

          /* The scrim owns the pointer, but a wheel over it can still scroll the
             surface behind it. Swallow scrolling unless it is aimed at the
             panel itself, whose body scrolls when the viewport is short. */
          const onScrollGesture = (event) => {
            if (!lockState.active) return;
            const target = event.target;
            if (target && typeof target.closest === 'function' && target.closest('.dcl-panel')) return;
            event.preventDefault();
            event.stopPropagation();
          };
          const scrollOptions = { capture: true, passive: false };
          window.addEventListener('wheel', onScrollGesture, scrollOptions);
          window.addEventListener('touchmove', onScrollGesture, scrollOptions);
          cleanups.push(() => {
            window.removeEventListener('wheel', onScrollGesture, scrollOptions);
            window.removeEventListener('touchmove', onScrollGesture, scrollOptions);
          });

          return () => {
            closed = true;
            try {
              if (localeFiber && typeof localeFiber.dispose === 'function') localeFiber.dispose();
            } catch (error) {
              /* the inject fiber is already gone */
            }
            if (detachLocale) {
              try {
                detachLocale();
              } catch (error) {
                /* nothing left to unhook */
              }
              detachLocale = undefined;
            }
            for (const dispose of cleanups) {
              try {
                dispose();
              } catch (error) {
                /* nothing left to unwind */
              }
            }
            listeners.clear();
            localeWatchers.clear();
            lockState = { active: false, startedAt: 0 };
            translate = undefined;
            localeFace = undefined;
          };
        });

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'compute-lock.overlay',
          order: 1000,
        }, LockOverlay));

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action',
          id: 'compute-lock.toggle',
          order: 4,
        }, LockTrigger));
      },
    };
  },
});
