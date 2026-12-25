/* 数字生命 Part 3 无头测试 — 回归 100 + 喂食/抚摸/对话/日志/音效/昼夜/哲学 */
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const code = html.match(/<script>([\s\S]*?)<\/script>/)[1];

let pass = 0, fail = 0;
function ok(cond, name) {
  if (cond) pass++;
  else { fail++; console.log('FAIL: ' + name); }
}

const RealDate = Date;
const FIXED = new RealDate(2026, 11, 25, 14, 0, 0).getTime();
function FakeDate(...args) {
  if (args.length) return new RealDate(...args);
  return new RealDate(FIXED);
}
FakeDate.now = () => FIXED;

function makeCtx() {
  return new Proxy({}, {
    get(t, k) {
      if (k === 'createRadialGradient' || k === 'createLinearGradient')
        return () => ({ addColorStop() {} });
      if (typeof k === 'string') return t[k] !== undefined ? t[k] : () => {};
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; }
  });
}

function boot(storageSeed, opts) {
  opts = opts || {};
  const storage = new Map(Object.entries(storageSeed || {}));
  const listeners = {}, docListeners = {}, winListeners = {};
  const els = {};
  let rafCb = null;
  const audioStats = { osc: 0 };
  const focusLog = [];
  const vibStats = [];
  function makeEl(id) {
    const el = {
      id, width: 0, height: 0, style: {}, dataset: {}, hidden: false,
      value: '', scrollTop: 0, scrollHeight: 0, children: [], _attr: {},
      classList: {
        _s: new Set(),
        add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); },
        contains(c) { return this._s.has(c); },
        toggle(c) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); }
      },
      getContext: () => makeCtx(),
      addEventListener(ev, fn) { (listeners[id + ':' + ev] = listeners[id + ':' + ev] || []).push(fn); },
      appendChild(c) { this.children.push(c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); return c; },
      setAttribute(k, v) { this._attr[k] = String(v); },
      getAttribute(k) { return k in this._attr ? this._attr[k] : null; },
      focus() { focusLog.push(id); }
    };
    let _text = '';
    Object.defineProperty(el, 'textContent', {
      get() { return _text; },
      set(v) { _text = v; el.children.length = 0; }
    });
    return el;
  }
  function AudioContextStub() {
    this.state = 'running'; this.currentTime = 0; this.destination = {};
    this.resume = () => {};
    this.createOscillator = () => ({
      type: '', frequency: { setValueAtTime() {} },
      connect() {}, start() { audioStats.osc++; }, stop() {}
    });
    this.createGain = () => ({
      gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} },
      connect() {}
    });
  }
  const sandbox = {
    console, Math, JSON, Set, Map, Array, Object, Number, String, Boolean, Promise,
    parseInt, parseFloat, isNaN, isFinite,
    Date: FakeDate,
    AudioContext: AudioContextStub,
    devicePixelRatio: 2,
    innerWidth: opts.width || 1280, innerHeight: opts.height || 800,
    matchMedia: q => ({ matches: /coarse/.test(q) ? !!opts.coarse : !!opts.reduced }),
    navigator: { vibrate: ms => { vibStats.push(ms); return true; } },
    localStorage: {
      getItem: k => storage.has(k) ? storage.get(k) : null,
      setItem: (k, v) => storage.set(k, String(v))
    },
    addEventListener(ev, fn) { (winListeners[ev] = winListeners[ev] || []).push(fn); },
    requestAnimationFrame: cb => { rafCb = cb; return 1; },
    document: {
      hidden: false, activeElement: null,
      documentElement: { dataset: { theme: 'dark' } },
      getElementById: id => (els[id] = els[id] || makeEl(id)),
      createElement: () => makeEl('anon'),
      addEventListener(ev, fn) { (docListeners[ev] = docListeners[ev] || []).push(fn); }
    }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  let err = null;
  try { vm.runInContext(code, sandbox, { filename: 'life-inline.js' }); }
  catch (e) { err = e; }
  const R = expr => vm.runInContext(expr, sandbox);
  function frames(n) {
    let ts = R('clock') * 1000;
    for (let i = 0; i < n; i++) {
      ts += 16.7;
      const cb = rafCb; rafCb = null;
      if (!cb) throw new Error('raf not armed');
      cb(ts);
    }
  }
  return { sandbox, els, listeners, docListeners, winListeners, storage, R, frames, err, audioStats,
           focusLog, vibStats, rafAlive: () => rafCb !== null };
}

/* ================= Phase A：全新诞生 ================= */
const A = boot({});
ok(!A.err, 'A: script runs' + (A.err ? ' -> ' + A.err.message : ''));
if (A.err) { console.log(pass + ' passed, ' + fail + ' failed'); process.exit(1); }
const R = A.R;
const downs = A.listeners['life:pointerdown'];
const ups = A.listeners['life:pointerup'];
const moves = A.listeners['life:pointermove'];
function tap(x, y) { downs[0]({ clientX: x, clientY: y }); ups[0](); }
ok(A.els['bubble'].classList.contains('show'), 'bubble shown at birth');

/* --- 回归（Part 1+2） --- */
ok(R('VERSION') === '1.2.0', 'version 1.2.0');
ok(R('core.length') === 760, 'core 760');
ok(R('dust.length') === 64, 'dust 64');
ok(R('strands.length') === 7, 'strands 7');
ok(R('typeof heartbeat') === 'function', 'heartbeat fn');
ok(R('typeof scatter') === 'function', 'scatter fn');
ok(R('heartbeat(0.136)') > .9, 'lub peak');
const hP2 = R('heartbeat(0.51)');
ok(hP2 > .5 && hP2 < R('heartbeat(0.136)'), 'dub weaker');
ok(R('heartbeat(1.2)') < .05, 'rest near zero');
ok(Math.abs(R('heartbeat(0.136)') - R('heartbeat(1.836)')) < 1e-9, 'periodic 1.7s calm');
let fe = null;
try { A.frames(120); } catch (e) { fe = e; }
ok(!fe, '120 frames' + (fe ? ' -> ' + fe.message : ''));
ok(R('clock') > 1.5, 'clock advanced');
ok(A.rafAlive(), 'raf re-armed');
ok(R('creature.blinkAt') > 0, 'blink scheduler');
R('creature.blinkAt = 0.001');
try { A.frames(4); } catch (e) { ok(false, 'blink frame'); }
ok(R('creature.blink') > 0 || R('creature.blinkAt') > 1, 'blink fired');
ok(downs && downs.length === 1, 'pointerdown bound');
ok(ups && ups.length === 1, 'pointerup bound');
tap(R('creature.x'), R('creature.y'));
ok(R('creature.startle') > .5, 'startle');
ok(R('ripples.length') >= 1, 'ripple');
ok(R('interacted') === true, 'interacted');
ok(A.els['hint'].classList.contains('gone'), 'hint gone');
ok(A.els['name-tag'].classList.contains('show'), 'name tag');
ok(R('core.reduce((s,p)=>s+Math.abs(p.vx)+Math.abs(p.vy),0)') > 1000, 'scatter velocities');
try { A.frames(240); } catch (e) { ok(false, 'settle: ' + e.message); }
ok(R('creature.startle') === 0, 'startle decayed');
ok(R('core.reduce((s,p)=>s+Math.abs(p.ox)+Math.abs(p.oy),0)') < 50, 'settled');
ok(R('petting') === false, 'tap does not pet');
const s0 = R('creature.startle');
tap(5, 5);
ok(R('creature.startle') === s0, 'far tap no startle');
ok(moves && moves.length === 1, 'pointermove bound');
moves[0]({ clientX: 200, clientY: 200 });
try { A.frames(150); } catch (e) { ok(false, 'follow: ' + e.message); }
ok(Math.hypot(R('creature.x') - 200, R('creature.y') - 200) < R('creature.R') * 2.5, 'follows pointer');
const vis = A.docListeners['visibilitychange'];
ok(vis && vis.length === 1, 'visibility bound');
ok(R('isFirstBirth') === true, 'first birth');
ok(R('life.visits') === 1, 'visits 1');
ok(R('life.bornAt') === FIXED, 'bornAt fixed');
ok(String(A.els['bubble'].textContent).includes('诞生'), 'birth greeting');
ok(A.storage.has('ember_life'), 'saved on load');
const saved0 = JSON.parse(A.storage.get('ember_life'));
ok(saved0.v === 1 && saved0.visits === 1, 'persisted v1');
ok(R('stageOf(0).n') === '初生' && R('stageOf(1).n') === '幼年' &&
   R('stageOf(7).n') === '成长' && R('stageOf(30).n') === '成熟', 'stage boundaries');
ok(Math.abs(R('creature.R') - 104 * .82) < .01, 'newborn radius');
R('lastMove = clock - 40');
A.frames(40);
ok(R('ecgBuf.length') === 220, 'ecg 220');
ok(R('ecgBuf.some(v=>v>0.5)'), 'ecg peaks');
ok(A.els['hud-bpm'].textContent === 35, 'bpm 35 calm');
ok(String(A.els['hud-mood'].textContent).includes('平静'), 'calm label');
ok(String(A.els['hud-visits'].textContent) === '第 1 次相遇', 'visits label');
ok(String(A.els['hud-born'].textContent).includes('诞生 2026-12-25'), 'born label');
ok(String(A.els['hud-stage'].textContent) === '初生', 'stage label');
ok(String(A.els['hud-energy'].style.width).endsWith('%'), 'energy bar');
ok(R('bondTitle().n') === '初识' && R('bondPct()') === 0, 'bond initial');
ok(R('BONDS.length') === 5, 'bond titles 5');
R('life.bond = 42');
ok(R('bondTitle().n') === '亲密', 'bond 亲密');
R('life.bond = 100');
ok(R('bondTitle().n') === '心有灵犀' && R('bondPct()') === 100, 'bond max');
R('life.bond = 0');
const tog = A.listeners['hud-toggle:click'];
ok(tog && tog.length === 1, 'hud toggle bound');
ok(!A.els['hud'].classList.contains('closed'), 'hud open desktop');
tog[0](); ok(A.els['hud'].classList.contains('closed'), 'hud closes');
tog[0](); ok(!A.els['hud'].classList.contains('closed'), 'hud reopens');
R('life.pokes = 0; life.energy = 50');
tap(R('creature.x'), R('creature.y'));
ok(R('life.pokes') === 1, 'poke counted');
ok(R('life.energy') > 51.9, 'poke feeds');
R('life.pokes = 9; life.bond = 0');
tap(R('creature.x'), R('creature.y'));
ok(R('life.bond') === 1, '10th poke bonds');
R('life.energy = 20');
A.frames(40);
ok(R('vital.mood') === 'missing', 'low energy missing');
ok(R('vital.period') === 2.2 && R('vital.dim') === .8, 'missing vitals');
ok(A.els['hud-bpm'].textContent === 27, 'bpm 27');
R('life.energy = 80');
moves[0]({ clientX: 300, clientY: 300 });
A.frames(40);
ok(R('vital.mood') === 'happy', 'happy after interaction');
ok(R('vital.period') === 1.25, 'happy faster');
ok(Math.abs(R('heartbeat(0.1)') - R('heartbeat(1.35)')) < 1e-9, 'period follows mood');
R('lastMove = clock - 40');
A.frames(40);
ok(R('vital.mood') === 'calm', 'calm idle');
R('nowHour = () => 2');
A.frames(40);
ok(R('vital.mood') === 'sleeping', 'sleeps 2am');
ok(R('vital.period') === 2.8 && R('vital.dim') === .55, 'sleep vitals');
ok(String(A.els['hud-mood'].textContent).includes('休眠'), 'sleep label');
A.frames(120);
ok(R('zzz.length') > 0, 'zzz spawn');
tap(R('creature.x'), R('creature.y'));
ok(R('vital.wakeUntil') > R('clock'), 'wake window');
ok(R('vital.mood') !== 'sleeping', 'woken');
ok(String(A.els['bubble'].textContent).includes('揉眼睛'), 'wake bubble');
R('clock = vital.wakeUntil + 1');
A.frames(40);
ok(R('vital.mood') === 'sleeping', 'back asleep');
R('nowHour = () => 14');
A.frames(40);
ok(R('vital.mood') !== 'sleeping', 'awake 14pm');
const e0 = R('life.energy');
A.frames(120);
ok(R('life.energy') < e0, 'energy decays');
R('saveTimer = 29.9');
A.frames(10);
const saved1 = JSON.parse(A.storage.get('ember_life'));
ok(saved1.lastSeen === FIXED && saved1.pokes === R('life.pokes'), 'autosave');
ok(A.winListeners['beforeunload'] && A.winListeners['beforeunload'].length === 1, 'beforeunload bound');
R('life.bond = 7');
A.winListeners['beforeunload'][0]();
ok(JSON.parse(A.storage.get('ember_life')).bond === 7, 'beforeunload saves');
R('life.bond = 9');
A.sandbox.document.hidden = true; vis[0]();
ok(R('running') === false, 'paused hidden');
ok(JSON.parse(A.storage.get('ember_life')).bond === 9, 'hidden saves');
A.sandbox.document.hidden = false; vis[0]();
ok(R('running') === true && A.rafAlive(), 'resumed');
ok(R('PAL.composite') === 'lighter', 'dark additive');
ok(R('PALETTES.light.core.length') === 4, 'light palette');

/* --- Part 3：诞生编年史 --- */
ok(R('logArr.length') >= 1 && R('logArr[0].icon') === '🌟', 'birth chronicle');
ok(A.storage.has('ember_log'), 'log persisted');

/* --- 喂食 --- */
R('life.energy = 50; feedCd = 0');
const feedBtn = A.listeners['btn-feed:click'][0];
ok(feedBtn() === true || R('foods.length') === 1, 'feed spawns candy');
ok(R('foods.length') === 1, 'one candy flying');
ok(R('feedCd') > 0, 'feed cooldown');
ok(feedBtn() === false && R('foods.length') === 1, 'cooldown blocks second feed');
A.frames(600); /* 10s 足够飞抵 */
ok(R('foods.length') === 0, 'candy absorbed');
ok(R('life.feeds') === 1, 'feeds counted');
ok(R('life.energy') > 55, 'energy +8 net of decay');
ok(R('logArr.some(e=>e.icon==="🍬")'), 'feed logged');
R('life.energy = 98; feedCd = 0');
ok(feedBtn() === false, 'full refuses feed');
ok(String(A.els['bubble'].textContent).includes('吃饱'), 'full bubble');
R('life.feeds = 4; life.bond = 0; life.energy = 50; feedCd = 0');
feedBtn();
A.frames(600);
ok(R('life.bond') === 1, 'every 5th feed bonds');

/* --- 抚摸（长按） --- */
R('life.bond = 0; life.pets = 0; life.energy = 20');
downs[0]({ clientX: R('creature.x'), clientY: R('creature.y') });
A.frames(50); /* 0.83s > 0.7s 阈值 */
ok(R('petting') === true, 'long-press pets');
ok(R('life.pets') === 1, 'pets counted');
ok(R('life.bond') === 1, 'pet bonds');
ok(R('vital.mood') === 'happy', 'petting forces happy even low energy');
ok(R('logArr.some(e=>e.icon==="🤲")'), 'pet logged');
A.frames(35); /* 等 HUD 0.5s 节拍刷新 */
ok(A.els['hud-bpm'].textContent === 56, 'petting bpm 56 (relaxed)');
const pe = R('life.energy');
A.frames(120);
ok(R('life.energy') > pe, 'petting nourishes');
ok(Math.abs(R('heartbeat(0.1)') - R('heartbeat(0.1 + 1.25*0.85)')) < 1e-9, 'petting heart slower');
ups[0]();
ok(R('petting') === false, 'release ends pet');
/* 远处长按不抚摸 */
downs[0]({ clientX: 5, clientY: 5 });
A.frames(60);
ok(R('petting') === false, 'far hold no pet');
ups[0]();

/* --- 对话 --- */
const chatToggle = A.listeners['btn-chat:click'][0];
ok(A.els['chatbox'].hidden === true, 'chatbox initially hidden');
chatToggle();
ok(A.els['chatbox'].hidden === false, 'chat opens');
const submit = A.listeners['chatform:submit'][0];
A.els['chatin'].value = '你好';
submit({ preventDefault() {} });
ok(A.els['chatlog'].children.length === 2, 'transcript 2 rows');
ok(R('life.chats') === 1, 'chats counted');
ok(String(A.els['bubble'].textContent).includes('您好呀'), 'greeting reply bubble');
ok(R('logArr.some(e=>e.icon==="💬")'), 'chat logged');
ok(A.els['chatin'].value === '', 'input cleared');
submit({ preventDefault() {} });
ok(A.els['chatlog'].children.length === 2, 'empty input ignored');
const tuyR = R('replyTo("图恒宇")');
ok(tuyR.includes('文明') || tuyR.includes('思念'), 'tuyangyu easter egg');
ok(R('replyTo("数字生命")').includes('🕯️'), 'digital life egg points to candle');
ok(R('replyTo("你几岁了")').includes('小暖今年'), 'age reply dynamic');
R('life.energy = 20');
ok(R('replyTo("饿不饿")').includes('糖'), 'hungry reply');
R('life.energy = 90');
ok(R('replyTo("饿不饿")').includes('饱'), 'full reply');
ok(R('replyTo("量子力学")').length > 0, 'fallback reply');
ok(R('replyTo("晚安")').length > 0, 'goodnight reply');
ok(R('replyTo("我好难过")').includes('小暖'), 'comfort reply');
ok(R('CHAT_RULES.length') >= 14, 'rule coverage');

/* --- Esc 关闭顺序 --- */
const keydown = A.docListeners['keydown'][0];
A.listeners['btn-about:click'][0]();
A.listeners['btn-log:click'][0]();
ok(A.els['aboutov'].hidden === false && A.els['logov'].hidden === false, 'overlays open');
keydown({ key: 'Escape' });
ok(A.els['aboutov'].hidden === true && A.els['logov'].hidden === false, 'esc closes about first');
keydown({ key: 'Escape' });
ok(A.els['logov'].hidden === true, 'esc closes log');
keydown({ key: 'Escape' });
ok(A.els['chatbox'].hidden === true, 'esc closes chat');

/* --- 编年史面板 --- */
A.listeners['btn-log:click'][0]();
ok(A.els['logov'].hidden === false, 'log opens');
ok(A.els['loglist'].children.length === R('logArr.length') + 1, 'log rows rendered (+day header)');
A.listeners['logclose:click'][0]();
ok(A.els['logov'].hidden === true, 'log closes');
R('for(let i=0;i<250;i++) addLog("✨","测试"+i)');
ok(R('logArr.length') === 200, 'log cap 200');

/* --- 关于生命 --- */
A.listeners['btn-about:click'][0]();
ok(A.els['aboutov'].hidden === false, 'about opens');
const aboutTxt = String(A.els['aboutstats'].textContent);
ok(aboutTxt.includes('陪伴') && aboutTxt.includes('羁绊') && aboutTxt.includes('喂食'), 'about personalized stats');
A.listeners['aboutclose:click'][0]();
ok(A.els['aboutov'].hidden === true, 'about closes');

/* --- 昼夜切换 --- */
const themeBtn = A.listeners['btn-theme:click'][0];
ok(A.els['btn-theme'].textContent === '☀️', 'dark shows sun action');
themeBtn();
ok(R('theme') === 'light', 'switch to light');
ok(A.sandbox.document.documentElement.dataset.theme === 'light', 'dataset light');
ok(R('PAL.composite') === 'source-over', 'light normal composite');
ok(JSON.parse(A.storage.get('ember_theme')) === 'light', 'theme persisted');
ok(A.els['btn-theme'].textContent === '🌙', 'light shows moon action');
let themeErr = null;
try { A.frames(30); } catch (e) { themeErr = e; }
ok(!themeErr, 'light theme renders' + (themeErr ? ' -> ' + themeErr.message : ''));
themeBtn();
ok(R('theme') === 'dark' && R('PAL.composite') === 'lighter', 'back to dark');

/* --- 音效 --- */
const soundBtn = A.listeners['btn-sound:click'][0];
ok(R('soundOn') === false, 'sound default off');
ok(A.els['btn-sound'].textContent === '🔇', 'muted icon');
soundBtn();
ok(R('soundOn') === true, 'sound on');
ok(JSON.parse(A.storage.get('ember_sound')) === true, 'sound persisted');
ok(A.els['btn-sound'].textContent === '🔊', 'sound icon');
ok(A.audioStats.osc > 0, 'boop scheduled on enable');
const osc0 = A.audioStats.osc;
A.frames(150); /* 2.5s 至少一次心跳回绕 */
ok(A.audioStats.osc > osc0, 'heartbeat sound sync');
soundBtn();
ok(R('soundOn') === false, 'sound off again');

/* --- F 键喂食 --- */
R('feedCd = 0; life.energy = 50');
const foodsBefore = R('foods.length');
keydown({ key: 'f' });
ok(R('foods.length') === foodsBefore + 1, 'F feeds');
chatToggle(); /* 聊天打开时 F 不喂食 */
R('feedCd = 0');
const fb2 = R('foods.length');
keydown({ key: 'f' });
ok(R('foods.length') === fb2, 'F ignored while chatting');
chatToggle();

/* --- 新字段持久化 --- */
A.winListeners['beforeunload'][0]();
const savedF = JSON.parse(A.storage.get('ember_life'));
ok(savedF.feeds === R('life.feeds') && savedF.pets === R('life.pets') && savedF.chats === R('life.chats'), 'part3 stats persisted');

/* ================= Phase B：10 小时后再访 ================= */
const B = boot({
  ember_festday: '"2026-12-25"',
  ember_life: JSON.stringify({
    v: 1, bornAt: FIXED - 10 * 86400000, lastSeen: FIXED - 10 * 3600000,
    visits: 3, energy: 80, bond: 4, pokes: 25
  })
});
ok(!B.err, 'B: boots' + (B.err ? ' -> ' + B.err.message : ''));
ok(B.R('life.visits') === 4, 'B: visits');
ok(B.R('life.energy') === 50, 'B: decay 10h');
ok(B.R('life.bond') === 5, 'B: reunion bond');
ok(B.R('isFirstBirth') === false, 'B: not first');
ok(B.R('stageOf(ageMs()/86400000).n') === '成长', 'B: 成长');
ok(String(B.els['hud-age'].textContent).startsWith('10 天'), 'B: age 10d');
ok(!B.els['bubble'].classList.contains('show'), 'B: no greeting 10h');
ok(Math.abs(B.R('creature.R') - 104) < .01, 'B: grown radius');
ok(B.R('life.feeds') === 0 && B.R('life.pets') === 0, 'B: old save new fields default');
ok(!B.R('logArr.some(e=>e.icon==="🚪")'), 'B: no reunion log at 10h');

/* ================= Phase C：4 天没来 ================= */
const C = boot({
  ember_festday: '"2026-12-25"',
  ember_life: JSON.stringify({
    v: 1, bornAt: FIXED - 40 * 86400000, lastSeen: FIXED - 4 * 86400000,
    visits: 20, energy: 80, bond: 30, pokes: 100
  })
});
ok(!C.err, 'C: boots');
ok(C.R('life.energy') === 10, 'C: floor 10');
ok(C.R('vital.mood') === 'missing', 'C: missing');
ok(String(C.els['bubble'].textContent).includes('等您'), 'C: longing');
ok(C.R('stageOf(ageMs()/86400000).n') === '成熟', 'C: mature');
ok(C.R('bondTitle().n') === '熟悉', 'C: 熟悉');
ok(C.R('logArr.some(e=>e.icon==="🚪")'), 'C: reunion logged');

/* ================= Phase D：手机端 ================= */
const D = boot({}, { width: 390, height: 844 });
ok(!D.err, 'D: boots mobile');
ok(D.els['hud'].classList.contains('closed'), 'D: hud collapsed');
ok(Math.abs(D.R('creature.R') - 56 * .82) < .01, 'D: mobile radius');

/* ================= Phase E：跨阶段+羁绊升级编年史 ================= */
const E = boot({
  ember_life: JSON.stringify({
    v: 1, bornAt: FIXED - 8 * 86400000, lastSeen: FIXED - 2 * 86400000,
    visits: 6, energy: 80, bond: 4, pokes: 10
  })
});
ok(!E.err, 'E: boots');
ok(E.R('logArr.some(e=>e.icon==="🌱" && e.text.includes("成长"))'), 'E: stage-up logged');
ok(E.R('logArr.some(e=>e.icon==="💞" && e.text.includes("相识"))'), 'E: bond-up logged');

/* ================= Phase F：主题持久化读取 ================= */
const F = boot({ ember_theme: '"light"' });
ok(!F.err, 'F: boots');
ok(F.R('theme') === 'light' && F.R('PAL.composite') === 'source-over', 'F: saved theme restored');
ok(F.els['btn-theme'].textContent === '🌙', 'F: theme btn correct');

/* ================= Phase G：第一轮 生命感深化（视觉） ================= */
const G = boot({});
ok(!G.err, 'G: boots' + (G.err ? ' -> ' + G.err.message : ''));
const GR = G.R;
/* ③ 情绪光晕 */
ok(Object.keys(GR('MOOD_HALO')).length === 4, 'G: MOOD_HALO 4 moods');
ok(GR('haloColor()') === GR('MOOD_HALO.calm'), 'G: halo calm initial');
ok(GR('SPRITES.moodHalo.happy') && GR('SPRITES.moodHalo.sleeping'), 'G: mood halo sprites built');
GR('life.energy = 20'); G.frames(40);
ok(GR('vital.mood') === 'missing' && GR('haloColor()') === GR('MOOD_HALO.missing'), 'G: halo follows mood');
GR('life.energy = 80');
/* ② 上升气泡 */
ok(GR('bubbles.length') === 18, 'G: bubbles 18');
ok(typeof GR('seedBubbles') === 'function', 'G: seedBubbles fn');
GR('bubbles[0].y = innerHeight * 0.5');
const by0 = GR('bubbles[0].y');
G.frames(10);
ok(GR('bubbles[0].y') < by0, 'G: bubble rises');
GR('bubbles[0].y = -20'); G.frames(2);
ok(GR('bubbles[0].y') > GR('innerHeight') - 1, 'G: bubble wraps to bottom');
/* ④ 指针尾迹 */
ok(typeof GR('addWake') === 'function' && Array.isArray(GR('wake')), 'G: wake structure');
const gm = G.listeners['life:pointermove'];
gm[0]({ clientX: 100, clientY: 100 });
gm[0]({ clientX: 260, clientY: 240 }); /* 大位移 → 尾迹 */
ok(GR('wake.length') > 0, 'G: fast move spawns wake');
const wkBefore = GR('wake.length');
gm[0]({ clientX: 262, clientY: 241 }); /* 微位移 → 不生成 */
ok(GR('wake.length') === wkBefore, 'G: tiny move no wake');
G.frames(90);
ok(GR('wake.length') === 0, 'G: wake decays');
/* ① 触手拖曳（平滑速度） */
ok(GR('strands.length') === 7, 'G: strands still 7');
gm[0]({ clientX: 900, clientY: 600 });
G.frames(80);
ok(Math.abs(GR('creature.vx')) + Math.abs(GR('creature.vy')) > 1, 'G: velocity tracked while moving');
GR('lastMove = clock - 40');
G.frames(120);
ok(Math.abs(GR('creature.vx')) < 160, 'G: velocity relaxes to wander range');
let gerr = null;
try { G.frames(60); } catch (e) { gerr = e; }
ok(!gerr, 'G: visual render no throw' + (gerr ? ' -> ' + gerr.message : ''));
/* 主题切换重建情绪光晕 */
G.listeners['btn-theme:click'][0]();
ok(GR('theme') === 'light' && GR('SPRITES.moodHalo.happy'), 'G: mood halo rebuilt on theme');
G.listeners['btn-theme:click'][0]();

/* ================= Phase H：reduced-motion 降级 ================= */
const H = boot({}, { reduced: true });
ok(!H.err, 'H: boots reduced' + (H.err ? ' -> ' + H.err.message : ''));
ok(H.R('REDUCED') === true, 'H: REDUCED flag');
ok(H.R('core.length') === 380, 'H: core LOD 380');
ok(H.R('dust.length') === 24, 'H: dust LOD 24');
ok(H.R('bubbles.length') === 0, 'H: bubbles off reduced');
const hm = H.listeners['life:pointermove'];
hm[0]({ clientX: 50, clientY: 50 }); hm[0]({ clientX: 400, clientY: 400 });
ok(H.R('wake.length') === 0, 'H: no wake reduced');
let herr = null;
try { H.frames(60); } catch (e) { herr = e; }
ok(!herr, 'H: reduced render no throw' + (herr ? ' -> ' + herr.message : ''));

/* ================= Phase I：第二轮 羁绊深化 ================= */
const dayKeyOf = t => { const d = new RealDate(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const TODAY = dayKeyOf(FIXED), YEST = dayKeyOf(FIXED - 86400000);

const I = boot({});
ok(!I.err, 'I: boots' + (I.err ? ' -> ' + I.err.message : ''));
const IR = I.R;
/* ⑧ 对话扩充 15→25 */
ok(IR('CHAT_RULES.length') === 26, 'I: chat rules 26');
ok(IR('replyTo("你的梦想是什么")').length > 0, 'I: dream reply');
const fearR = IR('replyTo("我有点害怕")');
ok(fearR.includes('小暖') || fearR.includes('别怕'), 'I: fear comfort');
ok(IR('replyTo("抱抱我")').includes('抱'), 'I: hug reply');
const memR = IR('replyTo("你会记得我吗")');
ok(memR.includes('记得') || memR.includes('次'), 'I: memory reply');
const compR = IR('replyTo("陪陪我")');
ok(compR.includes('朋友') || compR.includes('羁绊'), 'I: company reply');
const starR = IR('replyTo("星星")');
ok(starR.includes('星') || starR.includes('宇宙'), 'I: star reply');
const glowR = IR('replyTo("为什么发光")');
ok(glowR.includes('光') || glowR.includes('亮'), 'I: glow reply');
ok(IR('replyTo("好困")').length > 0, 'I: sleepy reply');
ok(IR('replyTo("永远")').length > 0, 'I: forever reply');
/* ⑤ 称呼记忆（羁绊解锁） */
ok(IR('NAME_UNLOCK_BOND') === 5, 'I: name unlock bond 5');
ok(IR('nameUnlocked()') === false && IR('callName()') === '', 'I: name locked at bond 0');
ok(IR('setCallName("测试")') === false && IR('callName()') === '', 'I: setCallName refused when locked');
ok(IR('replyTo("叫我小明")').includes('相识'), 'I: chat name rule locked hint');
IR('life.bond = 5');
ok(IR('nameUnlocked()') === true, 'I: name unlocked at bond 5');
ok(IR('setCallName("小明")') === true && IR('callName()') === '小明', 'I: setCallName works');
ok(IR('addr()') === '小明，', 'I: addr prefix');
ok(JSON.parse(I.storage.get('ember_life')).callName === '小明', 'I: callName persisted');
ok(IR('achUnlocked("name")') === true, 'I: name achievement unlocked');
ok(IR('replyTo("叫我阿暖")').includes('阿暖') && IR('callName()') === '阿暖', 'I: chat name rule sets name');
IR('setCallName("一二三四五六七八九十壹贰叁")');
ok(IR('callName().length') === 12, 'I: callName capped 12');
ok(IR('replyTo("你好")').includes(IR('callName()')), 'I: greeting uses callName');
I.listeners['btn-about:click'][0]();
ok(I.els['nameform'].hidden === false, 'I: name form shown when unlocked');
ok(String(I.els['namecur'].textContent).includes(IR('callName()')), 'I: namecur shows callName');
ok(String(I.els['namelock'].textContent) === '', 'I: namelock empty when unlocked');
/* ⑦ 成就里程碑 + 吐司 */
ok(IR('ACHIEVEMENTS.length') === 28, 'I: achievements 28');
ok(IR('achCount()') > 0, 'I: some achievements unlocked');
IR('life.feeds = 10; checkAchievements()');
ok(IR('achUnlocked("feed1")') && IR('achUnlocked("feed10")'), 'I: feed achievements unlock');
ok(I.els['toast'].classList.contains('show'), 'I: toast shown on unlock');
ok(String(I.els['toast'].textContent).includes('成就达成'), 'I: toast text');
ok(JSON.parse(I.storage.get('ember_ach')).feed10 > 0, 'I: achievement persisted');
ok(IR('logArr.some(e=>e.icon==="🍭")'), 'I: achievement logged');
I.frames(300);
ok(!I.els['toast'].classList.contains('show'), 'I: toast auto-hides');
I.listeners['btn-about:click'][0]();
ok(I.els['achlist'].children.length === 28, 'I: achievement panel 28 cards');
ok(String(I.els['achcount'].textContent).includes('/ 28'), 'I: ach count label');
ok(String(I.els['aboutstats'].textContent).includes('连续探望'), 'I: about stats streak');
/* ⑥ 连续探望 streak */
const J = boot({ ember_life: JSON.stringify({
  v: 1, bornAt: FIXED - 5 * 86400000, lastSeen: FIXED - 86400000,
  visits: 5, energy: 80, bond: 10, pokes: 10, streak: 2, bestStreak: 2, lastVisitDay: YEST
}) });
ok(!J.err, 'J: boots streak' + (J.err ? ' -> ' + J.err.message : ''));
ok(J.R('life.streak') === 3, 'J: streak advances consecutive day');
ok(J.R('life.bestStreak') === 3, 'J: bestStreak updated');
ok(J.R('life.lastVisitDay') === TODAY, 'J: lastVisitDay today');
ok(J.R('streakAdvanced') === true, 'J: streakAdvanced flag');
ok(J.R('logArr.some(e=>e.icon==="🔥")'), 'J: streak logged');
ok(J.R('achUnlocked("streak3")') === true, 'J: streak3 achievement');
ok(String(J.els['hud-streak'].textContent).includes('连续 3 天'), 'J: HUD streak label');
const K = boot({ ember_life: JSON.stringify({
  v: 1, bornAt: FIXED - 5 * 86400000, lastSeen: FIXED - 3600000,
  visits: 8, energy: 80, bond: 10, pokes: 10, streak: 4, bestStreak: 6, lastVisitDay: TODAY
}) });
ok(K.R('life.streak') === 4 && K.R('streakAdvanced') === false, 'K: same-day revisit no advance');
ok(K.R('life.bestStreak') === 6, 'K: bestStreak preserved');
const L = boot({ ember_life: JSON.stringify({
  v: 1, bornAt: FIXED - 20 * 86400000, lastSeen: FIXED - 5 * 86400000,
  visits: 30, energy: 80, bond: 50, pokes: 100, streak: 9, bestStreak: 9, lastVisitDay: dayKeyOf(FIXED - 5 * 86400000)
}) });
ok(L.R('life.streak') === 1, 'L: gap resets streak to 1');
ok(L.R('life.bestStreak') === 9, 'L: bestStreak kept after reset');
/* locked name box render */
const M = boot({});
M.listeners['btn-about:click'][0]();
ok(M.els['nameform'].hidden === true, 'M: name form hidden when locked');
ok(String(M.els['namelock'].textContent).includes('相识'), 'M: namelock hint when locked');
ok(M.els['achlist'].children.length === 28, 'M: achievement panel renders fresh');

/* ================= Phase J：第三轮 记录与分享 ================= */
/* ⑫ 深海暖光第三主题 */
const N = boot({});
ok(!N.err, 'N: boots' + (N.err ? ' -> ' + N.err.message : ''));
const NR = N.R;
ok(Object.keys(NR('PALETTES')).length === 3, 'J: palettes 3');
ok(NR('PALETTES.deep.composite') === 'lighter', 'J: deep lighter composite');
ok(NR('theme') === 'dark', 'J: default dark');
NR('setTheme("deep")');
ok(NR('theme') === 'deep' && NR('PAL.composite') === 'lighter', 'J: set deep');
ok(N.sandbox.document.documentElement.dataset.theme === 'deep', 'J: dataset deep');
ok(JSON.parse(N.storage.get('ember_theme')) === 'deep', 'J: deep persisted');
ok(N.els['btn-theme'].textContent === '🌊', 'J: deep btn wave');
ok(NR('SPRITES.moodHalo.happy') && NR('SPRITES.core.length') === 4, 'J: deep sprites rebuilt');
let nerr = null; try { N.frames(30); } catch (e) { nerr = e; }
ok(!nerr, 'J: deep renders' + (nerr ? ' -> ' + nerr.message : ''));
NR('setTheme("light")');
ok(NR('PAL.composite') === 'source-over' && N.els['btn-theme'].textContent === '🌙', 'J: deep->light');
NR('setTheme("dark")');
ok(N.els['btn-theme'].textContent === '☀️', 'J: back dark btn');
NR('setTheme("bogus")');
ok(NR('theme') === 'dark', 'J: invalid theme ignored');
const Nb = boot({ ember_theme: '"bogus"' });
ok(Nb.R('theme') === 'dark', 'J: invalid stored theme falls back dark');
N.listeners['btn-about:click'][0]();
ok(N.els['themepick'].children.length === 3, 'J: theme picker 3 chips');
/* ⑨ 存档导出 / 导入 */
const P = boot({});
ok(!P.err, 'P: boots' + (P.err ? ' -> ' + P.err.message : ''));
const PR = P.R;
const sd = PR('buildSaveData()');
ok(sd.app === 'digital-life' && sd.version === '1.2.0', 'J: save app/version');
ok(sd.life && Array.isArray(sd.log) && sd.ach && typeof sd.theme === 'string' && typeof sd.sound === 'boolean', 'J: save shape');
ok(PR('validateSaveData(buildSaveData())') === true, 'J: validate own save');
ok(PR('validateSaveData(null)') === false, 'J: validate null');
ok(PR('validateSaveData({app:"x"})') === false, 'J: validate wrong app');
ok(PR('validateSaveData({app:"digital-life",life:{bond:"x",energy:1},log:[]})') === false, 'J: validate bad bond type');
const restore = {
  app: 'digital-life', version: '0.6.0', exportedAt: FIXED,
  life: { v:1, bornAt: FIXED - 3 * 86400000, lastSeen: FIXED, visits: 42, energy: 55, bond: 88, pokes: 200, feeds: 30, pets: 12, chats: 20, callName: '测试', streak: 5, bestStreak: 9, lastVisitDay: TODAY },
  log: [{ t: FIXED, icon: '🍭', text: '成就', cat: 'ach' }, { t: FIXED, icon: '💬', text: '对话', cat: 'chat' }],
  ach: { feed10: FIXED, bond40: FIXED }, theme: 'deep', sound: true
};
ok(PR('applySaveData(' + JSON.stringify(restore) + ')') === true, 'J: apply save ok');
ok(PR('life.bond') === 88 && PR('life.visits') === 42 && PR('life.callName') === '测试' && PR('life.streak') === 5, 'J: life restored');
ok(PR('theme') === 'deep' && PR('soundOn') === true, 'J: theme/sound restored');
ok(PR('logArr.length') === 2 && PR('achUnlocked("feed10")') && PR('achUnlocked("bond40")'), 'J: log/ach restored');
ok(PR('buildSaveData().life.bond') === 88, 'J: build reflects restored');
const bondBefore = PR('life.bond');
ok(PR('applySaveData({app:"digital-life"})') === false && PR('life.bond') === bondBefore, 'J: invalid apply leaves state');
ok(PR('importSaveText(' + JSON.stringify(JSON.stringify(restore)) + ')') === true, 'J: import valid text');
ok(PR('importSaveText("not json")') === false, 'J: import bad json');
ok(PR('importSaveText(JSON.stringify({app:"x"}))') === false, 'J: import invalid obj');
ok(PR('exportSave()') === false, 'J: export degrades headless (no Blob)');
ok(P.els['toast'].classList.contains('show'), 'J: export toast shown');
/* ⑩ 分享卡 */
ok(PR('drawShareCard().width') === 720 && PR('drawShareCard().height') === 960, 'J: share card 720x960');
PR('setTheme("light")');
let serr = null; try { PR('drawShareCard()'); } catch (e) { serr = e; }
ok(!serr, 'J: share card light no throw' + (serr ? ' -> ' + serr.message : ''));
PR('setTheme("deep")');
try { PR('drawShareCard()'); } catch (e) { serr = e; }
ok(!serr, 'J: share card deep no throw');
ok(PR('shareCardPNG()') === false, 'J: share PNG degrades headless (no toDataURL)');
/* ⑪ 编年史过滤 */
const Q = boot({});
const QR = Q.R;
ok(QR('LOG_CATS.length') === 7, 'J: log cats 7');
QR('logArr.length = 0');
QR('addLog("🍭","成就A","ach"); addLog("💞","羁绊B","bond"); addLog("🍬","互动C","care"); addLog("💬","对话D","chat"); addLog("🌱","成长E","grow"); addLog("🚪","探望F","visit"); addLog("✨","其他G")');
ok(QR('logArr.length') === 7, 'J: seeded 7 logs');
QR('renderLog("all")');
ok(Q.els['loglist'].children.length === 8, 'J: filter all 7+header');
QR('renderLog("ach")');
ok(Q.els['loglist'].children.length === 2 && QR('logFilter') === 'ach', 'J: filter ach 1+header');
QR('renderLog("care")');
ok(Q.els['loglist'].children.length === 2, 'J: filter care 1+header');
QR('renderLog("chat")');
ok(Q.els['loglist'].children.length === 2, 'J: filter chat 1+header');
QR('renderLog("other")');
ok(Q.els['loglist'].children.length === 2, 'J: filter other 1+header');
QR('logArr.length = 0; addLog("🍬","仅互动","care"); renderLog("ach")');
ok(Q.els['loglist'].children.length === 1 && String(Q.els['loglist'].children[0].textContent).includes('这一类'), 'J: empty filter placeholder');
Q.listeners['btn-log:click'][0]();
ok(QR('logFilter') === 'all', 'J: log open resets all');
ok(Q.els['logfilter'].children.length === 7, 'J: log chips 7');
ok(Q.els['loglist'].children.length === QR('logArr.length') + 1, 'J: log open renders all+header');

/* ================= Phase K：第四轮 体验与性能 ================= */
/* ⑬ 自适应 LOD */
const W1 = boot({});
ok(!W1.err, 'K: boots' + (W1.err ? ' -> ' + W1.err.message : ''));
const WR = W1.R;
ok(WR('typeof perf') === 'object' && WR('perf.level') === 0, 'K: perf level 0 initial');
ok(WR('coreStride()') === 1, 'K: stride 1 full');
WR('perf.level = 1'); ok(WR('coreStride()') === 2, 'K: stride 2 medium');
WR('perf.level = 2'); ok(WR('coreStride()') === 3, 'K: stride 3 low');
let werr = null; try { W1.frames(20); } catch (e) { werr = e; }
ok(!werr, 'K: low LOD renders' + (werr ? ' -> ' + werr.message : ''));
WR('perf.level = 0');
WR('perf.ema = 16.7; perf.level = 0; perf.timer = 0; for (let i=0;i<400;i++) updatePerf(50)');
ok(WR('perf.level') === 2, 'K: sustained slow frames reach level 2');
WR('for (let i=0;i<400;i++) updatePerf(16)');
ok(WR('perf.level') === 0, 'K: fast frames recover level 0');
ok(WR('DPR') === 2, 'K: normal DPR 2');
const W2 = boot({}, { reduced: true });
ok(W2.R('DPR') === 1.5, 'K: reduced DPR cap 1.5');
/* ⑭ 手机触控 */
const W3 = boot({}, { coarse: true, width: 390, height: 844 });
ok(W3.R('COARSE') === true, 'K: COARSE flag');
ok(W1.R('COARSE') === false, 'K: desktop not coarse');
ok(String(W3.els['hint'].textContent).includes('轻点'), 'K: coarse hint text');
const wd = W3.listeners['life:pointerdown'];
wd[0]({ clientX: W3.R('creature.x'), clientY: W3.R('creature.y') });
ok(W3.vibStats.length > 0, 'K: poke haptic');
ok(W3.listeners['life:contextmenu'] && W3.listeners['life:contextmenu'].length === 1, 'K: contextmenu prevented');
W3.R('life.energy = 50; feedCd = 0; feed()');
W3.frames(600);
ok(W3.vibStats.length >= 2, 'K: feed haptic');
ok(html.includes('@media (pointer:coarse)'), 'K: coarse CSS media');
ok(html.includes('env(safe-area-inset-bottom'), 'K: safe-area inset');
ok(html.includes('-webkit-tap-highlight-color'), 'K: tap highlight removed');
/* ⑮ 键盘无障碍 + aria */
const W4 = boot({});
const W4R = W4.R;
const kd = W4.docListeners['keydown'][0];
W4R('life.bond = 0; life.pets = 0');
kd({ key: 'p' });
ok(W4R('petting') === true && W4R('life.pets') === 1, 'K: P pets');
ok(W4R('petKeyUntil') > W4R('clock'), 'K: pet key timer set');
W4.frames(90);
ok(W4R('petting') === false && W4R('petKeyUntil') === 0, 'K: P auto-releases');
kd({ key: 'c' });
ok(W4.els['chatbox'].hidden === false, 'K: C opens chat');
ok(W4.els['btn-chat'].getAttribute('aria-expanded') === 'true', 'K: chat aria-expanded');
kd({ key: 'Escape' });
ok(W4.els['chatbox'].hidden === true, 'K: Esc closes chat');
kd({ key: 'c' });
W4R('feedCd = 0; life.energy = 50');
const kfb = W4R('foods.length');
kd({ key: 'f' });
ok(W4R('foods.length') === kfb, 'K: F ignored while chat open');
kd({ key: 'Escape' });
kd({ key: 'l' });
ok(W4.els['logov'].hidden === false, 'K: L opens log');
ok(W4.focusLog[W4.focusLog.length - 1] === 'logclose', 'K: log focus close btn');
kd({ key: 'Escape' });
ok(W4.els['logov'].hidden === true, 'K: Esc closes log');
ok(W4.focusLog[W4.focusLog.length - 1] === 'btn-log', 'K: log focus restored');
kd({ key: 'a' });
ok(W4.els['aboutov'].hidden === false, 'K: A opens about');
kd({ key: 'Escape' });
ok(W4.els['aboutov'].hidden === true, 'K: Esc closes about');
const th0 = W4R('theme');
kd({ key: 't' });
ok(W4R('theme') !== th0, 'K: T toggles theme');
ok(String(W4.els['sr-live'].textContent).includes('主题'), 'K: theme announced');
const snd0 = W4R('soundOn');
kd({ key: 's' });
ok(W4R('soundOn') !== snd0, 'K: S toggles sound');
ok(W4.els['btn-sound'].getAttribute('aria-pressed') === String(W4R('soundOn')), 'K: sound aria-pressed');
const closed0 = W4.els['hud'].classList.contains('closed');
kd({ key: 'h' });
ok(W4.els['hud'].classList.contains('closed') !== closed0, 'K: H toggles hud');
ok(W4.els['hud-toggle'].getAttribute('aria-expanded') === String(!W4.els['hud'].classList.contains('closed')), 'K: hud aria-expanded');
W4.sandbox.document.activeElement = W4.els['chatin'];
W4R('feedCd = 0; life.energy = 50');
const kfb2 = W4R('foods.length');
kd({ key: 'f' });
ok(W4R('foods.length') === kfb2, 'K: F ignored while typing');
W4.sandbox.document.activeElement = null;
W4R('feedCd = 0');
const kfb3 = W4R('foods.length');
kd({ key: 'f', ctrlKey: true });
ok(W4R('foods.length') === kfb3, 'K: ctrl+F ignored');
W4R('showBubble("测试播报", 3)');
ok(W4.els['sr-live'].textContent === '测试播报', 'K: bubble announced');
ok(html.includes('id="life" role="img" tabindex="0"'), 'K: canvas role+tabindex');
ok(html.includes('id="sr-live"'), 'K: sr-live region present');
ok(html.includes('⌨️ 快捷键'), 'K: keyboard help present');
ok(html.includes('aria-modal="true"'), 'K: dialogs aria-modal');
/* ⑯ 离线归来摘要 */
const W5 = boot({ ember_life: JSON.stringify({
  v: 1, bornAt: FIXED - 40 * 86400000, lastSeen: FIXED - 3 * 86400000,
  visits: 20, energy: 80, bond: 30, pokes: 100
}) });
ok(!W5.err, 'K: reunion boots' + (W5.err ? ' -> ' + W5.err.message : ''));
ok(W5.R('reunion') !== null, 'K: reunion built >6h');
ok(W5.R('reunion.energyBefore') === 80, 'K: energyBefore captured');
ok(W5.R('reunion.energyAfter') === 10, 'K: energyAfter decayed floor');
ok(W5.R('reunion.stageBefore') === '成熟' && W5.R('reunion.stageAfter') === '成熟', 'K: reunion stages');
ok(W5.R('fmtAway(3*86400000)') === '3 天 0 小时', 'K: fmtAway days');
ok(W5.R('fmtAway(5*3600000)') === '5 小时 0 分', 'K: fmtAway hours');
const rl = W5.R('reunionLines()');
ok(Array.isArray(rl) && rl.length >= 3, 'K: reunion lines');
ok(rl[0].includes('离开'), 'K: reunion away line');
ok(W5.R('reunionSummaryText()').includes('能量'), 'K: summary energy');
ok(W5.els['reunion'].classList.contains('show'), 'K: reunion card shown');
ok(W5.R('reunionTimer') > 0, 'K: reunion timer set');
ok(W5.R('logArr.some(e=>e.icon==="🌙")'), 'K: reunion logged');
ok(String(W5.els['sr-live'].textContent).includes('离开'), 'K: reunion announced');
W5.frames(600);
ok(!W5.els['reunion'].classList.contains('show'), 'K: reunion auto-hides');
const W6 = boot({});
ok(W6.R('reunion') === null, 'K: first birth no reunion');
ok(W6.R('document.getElementById("reunion").classList.contains("show")') === false, 'K: no reunion card birth');
const W7 = boot({ ember_life: JSON.stringify({
  v: 1, bornAt: FIXED - 5 * 86400000, lastSeen: FIXED - 3 * 3600000,
  visits: 5, energy: 80, bond: 10, pokes: 10
}) });
ok(W7.R('reunion') === null, 'K: <6h no reunion');
const W8 = boot({ ember_life: JSON.stringify({
  v: 1, bornAt: FIXED - 8 * 86400000, lastSeen: FIXED - 2 * 86400000,
  visits: 6, energy: 80, bond: 4, pokes: 10
}) });
ok(W8.R('reunion.stageBefore') !== W8.R('reunion.stageAfter'), 'K: reunion stage changed');
ok(W8.R('reunionSummaryText()').includes('长到'), 'K: reunion growth line');

/* ================= Phase L：第五轮 v0.8.0 表情与自主 ================= */
/* ① 表情系统：脸孔随情绪/眨眼/视线/受惊 */
const F8 = boot({});
ok(!F8.err, 'L: face boots' + (F8.err ? ' -> ' + F8.err.message : ''));
const FR = F8.R;
ok(FR('typeof faceExpr') === 'function' && FR('typeof drawFace') === 'function', 'L: face fns');
ok(FR('typeof yawn') === 'number' && FR('typeof wiggle') === 'number', 'L: yawn/wiggle state');
FR('vital.mood="calm"; creature.startle=0; petting=false');
ok(FR('faceExpr().curve') === .25, 'L: calm soft smile');
FR('vital.mood="happy"');
ok(FR('faceExpr().curve') === 1, 'L: happy big smile');
FR('vital.mood="missing"');
ok(FR('faceExpr().curve') === -.7, 'L: missing droop');
FR('vital.mood="sleeping"; yawn=1');
ok(FR('faceExpr().open') === .8, 'L: sleeping yawn open');
FR('yawn=0');
ok(FR('faceExpr().open') === 0, 'L: sleeping no yawn closed');
FR('vital.mood="calm"; creature.startle=.9');
ok(FR('faceExpr().eyeRound') === 1.35 && FR('faceExpr().open') >= .7, 'L: startled wide');
FR('creature.startle=0; petting=true');
ok(FR('faceExpr().curve') === 1, 'L: petting smile');
FR('petting=false; vital.mood="calm"');
let f8err = null; try { F8.frames(30); } catch (e) { f8err = e; }
ok(!f8err, 'L: face renders' + (f8err ? ' -> ' + f8err.message : ''));
ok(html.includes('function drawFace'), 'L: drawFace in source');

/* ② 自主小心思：想法泡泡 + 自发小动作 */
const TH8 = boot({});
ok(!TH8.err, 'L: thought boots' + (TH8.err ? ' -> ' + TH8.err.message : ''));
const TR = TH8.R;
ok(TR('THOUGHTS.length') === 10, 'L: 10 thoughts');
ok(html.includes('id="thought" aria-hidden="true"'), 'L: thought el aria-hidden');
ok(TR('thoughtTimer') === 22, 'L: thought timer initial 22');
const srBefore = String(TH8.els['sr-live'].textContent);
TR('showThought("测试想法")');
ok(String(TH8.els['thought'].textContent).includes('💭') && String(TH8.els['thought'].textContent).includes('测试想法'), 'L: showThought text');
ok(TH8.els['thought'].classList.contains('show'), 'L: thought shown');
ok(TR('thoughtShowTimer') > 0, 'L: thought show timer');
ok(String(TH8.els['sr-live'].textContent) === srBefore, 'L: thought not announced (separate from bubble)');
TR('vital.mood="happy"; wiggle=0; idleThought()');
ok(TR('wiggle') > 0, 'L: happy idle wiggle');
TR('thoughtLogCd=0; logArr.length=0; idleThought()');
ok(TR('logArr.some(e=>e.icon==="💭" && e.text.includes("小暖自己"))'), 'L: spontaneous thought logged');
ok(TR('thoughtLogCd') > 0, 'L: thought log cooldown set');
TR('bubbleTimer=0; lastMove=-99; thoughtTimer=0.01; toy.active=false; petting=false; vital.mood="calm"');
TH8.frames(3);
ok(TH8.els['thought'].classList.contains('show'), 'L: idle step fires thought');
let th8err = null; try { TH8.frames(600); } catch (e) { th8err = e; }
ok(!th8err, 'L: long idle no crash' + (th8err ? ' -> ' + th8err.message : ''));

/* ③ 光球玩具：拖拽玩耍 + 心情羁绊 + 2 成就 */
const TY8 = boot({});
ok(!TY8.err, 'L: toy boots' + (TY8.err ? ' -> ' + TY8.err.message : ''));
const TYR = TY8.R;
ok(TYR('toy.active') === false && TYR('life.plays') === 0, 'L: toy inactive default');
ok(TY8.listeners['btn-toy:click'] && TY8.listeners['btn-toy:click'].length === 1, 'L: btn-toy bound');
ok(TYR('ACHIEVEMENTS.some(a=>a.id==="play1")') && TYR('ACHIEVEMENTS.some(a=>a.id==="play10")'), 'L: play achievements defined');
TYR('toggleToy()');
ok(TYR('toy.active') === true, 'L: toggleToy activates');
ok(TY8.els['btn-toy'].getAttribute('aria-pressed') === 'true', 'L: toy aria-pressed');
ok(TY8.els['bubble'].classList.contains('show'), 'L: toy bubble');
ok(TYR('logArr.some(e=>e.icon==="🪀")'), 'L: toy logged');
TYR('toggleToy()');
ok(TYR('toy.active') === false && TY8.els['btn-toy'].getAttribute('aria-pressed') === 'false', 'L: toggleToy deactivates');
const tyd = TY8.docListeners['keydown'][0];
tyd({ key: 'b' });
ok(TYR('toy.active') === true, 'L: B key toggles toy');
tyd({ key: 'b' });
ok(TYR('toy.active') === false, 'L: B key toggles off');
TYR('toy.active=true; life.plays=0; life.bond=0; life.energy=50; toyCatch()');
ok(TYR('life.plays') === 1 && TYR('life.bond') === 1 && TYR('life.energy') === 53, 'L: catch scores play/bond/energy');
ok(TYR('toyExcite') > 0 && TYR('vital.mood') === 'happy', 'L: catch raises mood');
ok(TYR('achUnlocked("play1")') === true, 'L: play1 achievement');
TYR('life.plays=9; toyCatch()');
ok(TYR('life.plays') === 10 && TYR('achUnlocked("play10")') === true, 'L: play10 achievement');
/* 追逐：光球激活时小暖游向光球 */
TYR('toy.active=true; toy.held=false; toy.catchCd=99; toy.x=200; toy.y=200; creature.x=640; creature.y=640; lastMove=-99');
TY8.frames(150);
ok(TYR('creature.x') < 560 && TYR('creature.y') < 560, 'L: creature chases toy');
/* 碰撞得分 */
TYR('toy.active=true; toy.held=false; toy.catchCd=0; toy.x=creature.x; toy.y=creature.y; life.plays=0; vital.mood="calm"');
TY8.frames(3);
ok(TYR('life.plays') >= 1, 'L: collision triggers catch');
/* 拖拽：pointerdown 抓球 → move 跟随 → up 释放 */
TYR('toy.active=true; toy.x=300; toy.y=300; toy.held=false');
TY8.listeners['life:pointerdown'][0]({ clientX: 300, clientY: 300 });
ok(TYR('toy.held') === true, 'L: pointerdown grabs toy');
TY8.listeners['life:pointermove'][0]({ clientX: 360, clientY: 330 });
ok(TYR('toy.x') === 360 && TYR('toy.y') === 330, 'L: drag moves toy');
TY8.listeners['life:pointerup'][0]();
ok(TYR('toy.held') === false, 'L: release drops toy');
/* 玩耍对话规则 */
TYR('toy.active=false');
const playOff = TYR('replyTo("一起玩玩具")');
ok(playOff.includes('光球') || playOff.includes('B') || playOff.includes('🪀'), 'L: play chat hint when inactive');
TYR('toy.active=true');
const playOn = TYR('replyTo("玩")');
ok(playOn.includes('追') || playOn.includes('玩'), 'L: play chat when active');
let ty8err = null; try { TY8.frames(20); } catch (e) { ty8err = e; }
ok(!ty8err, 'L: toy renders' + (ty8err ? ' -> ' + ty8err.message : ''));

/* ④ 时光问候：早午晚 + 生日 */
const GR8 = boot({ ember_festday: '"2026-12-25"', ember_life: JSON.stringify({
  v: 1, bornAt: FIXED - 40 * 86400000, lastSeen: FIXED - 4 * 86400000,
  visits: 20, energy: 80, bond: 30, pokes: 100
}) });
ok(!GR8.err, 'L: greeting boots' + (GR8.err ? ' -> ' + GR8.err.message : ''));
const G8R = GR8.R;
ok(String(GR8.els['bubble'].textContent).includes('等您'), 'L: long-absence keeps 等您');
ok(String(GR8.els['bubble'].textContent).includes('下午好'), 'L: afternoon time phrase (14h)');
ok(G8R('typeof dayPart') === 'function' && G8R('typeof timePhrase') === 'function' && G8R('typeof isBirthday') === 'function', 'L: time fns');
G8R('nowHour = () => 8');
ok(G8R('dayPart()') === 'morning' && G8R('timePhrase()') === '早安，', 'L: morning');
G8R('nowHour = () => 12');
ok(G8R('dayPart()') === 'noon' && G8R('timePhrase()') === '午安，', 'L: noon');
G8R('nowHour = () => 15');
ok(G8R('dayPart()') === 'afternoon', 'L: afternoon');
G8R('nowHour = () => 20');
ok(G8R('dayPart()') === 'evening' && G8R('timePhrase()') === '晚上好，', 'L: evening');
G8R('nowHour = () => 2');
ok(G8R('dayPart()') === 'night' && G8R('timePhrase()') === '夜深了，', 'L: night');
G8R('nowHour = () => 14');
ok(G8R('isBirthday()') === false, 'L: not birthday (born 11-15)');
/* 生日：bornAt 周年 + 短探望仍庆祝 */
const BD8 = boot({ ember_festday: '"2026-12-25"', ember_anniv: JSON.stringify({ 365: FIXED - 86400000 }), ember_life: JSON.stringify({
  v: 1, bornAt: FIXED - 365 * 86400000, lastSeen: FIXED - 2 * 3600000,
  visits: 5, energy: 80, bond: 10, pokes: 10
}) });
ok(!BD8.err, 'L: birthday boots' + (BD8.err ? ' -> ' + BD8.err.message : ''));
ok(BD8.R('isBirthday()') === true, 'L: birthday detected');
ok(String(BD8.els['bubble'].textContent).includes('生日'), 'L: birthday greeting');
ok(BD8.R('logArr.some(e=>e.icon==="🎂")'), 'L: birthday logged');
const NB8 = boot({});
ok(NB8.R('isBirthday()') === false, 'L: fresh birth not birthday');

/* ================= Phase M：第六轮 v0.9.0 光影氛围 ================= */
const M9 = boot({});
ok(!M9.err, 'M: v0.9.0 boots' + (M9.err ? ' -> ' + M9.err.message : ''));
const MR = M9.R;
ok(MR('typeof skyPhase') === 'function' && MR('typeof skyTint') === 'function' && MR('typeof drawSky') === 'function', 'M: sky fns');
ok(MR('amb.on') === true && MR('amb.sky') === true && MR('amb.season') === true && MR('amb.night') === true, 'M: amb defaults on');
ok(MR('skyPhase(6)') === 'dawn' && MR('skyPhase(12)') === 'day' && MR('skyPhase(18)') === 'dusk' && MR('skyPhase(22)') === 'night' && MR('skyPhase(2)') === 'night', 'M: four phases');
ok(MR('skyPhase(5)') === 'dawn' && MR('skyPhase(8)') === 'day' && MR('skyPhase(17)') === 'dusk' && MR('skyPhase(20)') === 'night', 'M: phase boundaries');
ok(MR('skyTint().phase') === 'day', 'M: 14h is day');
ok(JSON.stringify(MR('skyTint().c')) === JSON.stringify(MR('SKY_META.day.c')), 'M: midday pure color');
/* 边界 ±30 分钟按分钟插值：7.75 → dawn→day f=.25 */
MR('skyHour = () => 7.75');
ok(MR('skyTint().phase') === 'dawn', 'M: 7.75 still dawn');
ok(MR('skyTint().c[1]') === 192 && MR('skyTint().c[2]') === 158, 'M: 7.75 blend .25');
MR('skyHour = () => 8.25');
ok(MR('skyTint().phase') === 'day' && MR('skyTint().c[1]') === 223, 'M: 8.25 blend .75');
/* 跨午夜环绕边界 5：4.75 → night→dawn f=.25 */
MR('skyHour = () => 4.75');
ok(MR('skyTint().phase') === 'night' && MR('skyTint().c[0]') === 112, 'M: wrap boundary blend');
/* 整点不跳变：7.999 vs 8.001 颜色连续 */
MR('skyHour = () => 7.999');
const cBefore = MR('skyTint().c');
MR('skyHour = () => 8.001');
const cAfter = MR('skyTint().c');
ok(Math.abs(cBefore[1] - cAfter[1]) < 3 && Math.abs(cBefore[2] - cAfter[2]) < 3, 'M: no jump at 8:00');
MR('skyHour = () => 14');
/* HUD 时段标记 */
M9.frames(35);
ok(String(M9.els['hud-sky'].textContent).includes('白昼') && String(M9.els['hud-sky'].textContent).includes('☀️'), 'M: HUD sky marker');
MR('amb.sky = false');
M9.frames(35);
ok(M9.els['hud-sky'].textContent === '', 'M: sky off clears marker');
MR('amb.sky = true');
/* 持久化 + 非法值守卫 */
MR('saveAmb()');
ok(M9.storage.has('ember_amb'), 'M: amb persisted');
const AMB9 = boot({ ember_amb: JSON.stringify({ on: false, sky: true, season: false, night: true }) });
ok(!AMB9.err && AMB9.R('amb.on') === false && AMB9.R('amb.season') === false, 'M: amb restored from store');
const AMB9B = boot({ ember_amb: JSON.stringify({ on: 'x', sky: 3 }) });
ok(AMB9B.R('amb.on') === true && AMB9B.R('amb.sky') === true, 'M: invalid amb sanitized');
/* REDUCED：静态天光保留，氛围层不崩 */
const AMB9R = boot({}, { reduced: true });
ok(!AMB9R.err, 'M: reduced boots');
let mfe = null;
try { AMB9R.frames(30); } catch (e) { mfe = e; }
ok(!mfe, 'M: reduced frames' + (mfe ? ' -> ' + mfe.message : ''));
ok(AMB9R.R('skyTint().phase') === 'day', 'M: reduced keeps static sky');

/* --- ② 四季漂浮 --- */
ok(MR('typeof seasonOf') === 'function' && MR('typeof seedSeason') === 'function' && MR('typeof makeSeasonSprite') === 'function', 'M: season fns');
ok(MR('seasonOf(4)') === 'spring' && MR('seasonOf(7)') === 'summer' && MR('seasonOf(10)') === 'autumn' && MR('seasonOf(12)') === 'winter' && MR('seasonOf(1)') === 'winter', 'M: season by month');
ok(MR('seasonOf()') === 'winter' && MR('seasonCur') === 'winter', 'M: december is winter');
ok(MR('SEASON_N') === 16 && MR('seasonParts.length') === 16, 'M: 16 season particles');
ok(MR('seasonSprite') !== null, 'M: season sprite built');
/* 雪花缓降 + 底部回绕 */
MR('seasonParts[0].y = 400; seasonParts[0].x = 640');
const sy0 = MR('seasonParts[0].y');
M9.frames(10);
ok(MR('seasonParts[0].y') > sy0, 'M: snow falls');
MR('seasonParts[0].y = 815');
M9.frames(2);
ok(MR('seasonParts[0].y') < 0, 'M: snow wraps to top');
/* 细分开关关闭 → 冻结 */
MR('amb.season = false');
const syF = MR('seasonParts[1].y');
M9.frames(10);
ok(MR('seasonParts[1].y') === syF, 'M: season off freezes');
MR('amb.season = true');
/* REDUCED → 无漂浮物 */
ok(AMB9R.R('SEASON_N') === 0 && AMB9R.R('seasonParts.length') === 0, 'M: reduced no season particles');
/* LOD2 跳绘不崩 */
MR('perf.level = 2');
let sfe = null;
try { M9.frames(10); } catch (e) { sfe = e; }
ok(!sfe, 'M: LOD2 season frames' + (sfe ? ' -> ' + sfe.message : ''));
MR('perf.level = 0');
/* 季节变换自动重播种（独立实例覆写 seasonOf） */
const S9 = boot({});
ok(!S9.err, 'M: season instance boots' + (S9.err ? ' -> ' + S9.err.message : ''));
S9.R('seasonOf = () => "summer"');
S9.R('seasonTimer = 0.01');
S9.frames(2);
ok(S9.R('seasonCur') === 'summer', 'M: season reseed on change');
/* 萤火虫游走不坠落 */
S9.R('seasonParts[0].x = 640; seasonParts[0].y = 400');
S9.frames(30);
ok(Math.abs(S9.R('seasonParts[0].y') - 400) < 30, 'M: firefly wanders not falls');
/* 春樱 / 秋叶精灵类型 */
S9.R('seasonOf = () => "spring"');
S9.R('seedSeason()');
ok(S9.R('seasonCur') === 'spring' && S9.R('SEASON_KIND[seasonCur]') === 'petal', 'M: spring petal');
S9.R('seasonOf = () => "autumn"');
S9.R('seedSeason()');
ok(S9.R('SEASON_KIND[seasonCur]') === 'leaf', 'M: autumn leaf');
/* 哲学页 worldnow：季节 + 天光 */
M9.listeners['btn-about:click'][0]();
ok(String(M9.els['worldnow'].textContent).includes('冬·雪'), 'M: worldnow season');
ok(String(M9.els['worldnow'].textContent).includes('白昼'), 'M: worldnow sky');

/* --- ③ 夜空极光与流星 / 白昼光尘日晕 --- */
ok(MR('AURORA.length') === 3 && MR('typeof spawnMeteor') === 'function', 'M: aurora bands + meteor fn');
ok(MR('GOLD_N') === 10 && MR('goldMotes.length') === 10, 'M: 10 gold motes');
ok(MR('SPRITES.gold') != null, 'M: gold sprite');
ok(MR('meteor') === null, 'M: no meteor at day');
/* 金色光尘缓升 + 顶部回绕 */
MR('goldMotes[0].y = 400; goldMotes[0].x = 640');
const gy0 = MR('goldMotes[0].y');
M9.frames(10);
ok(MR('goldMotes[0].y') < gy0, 'M: gold rises');
MR('goldMotes[0].y = -9');
M9.frames(2);
ok(MR('goldMotes[0].y') > 400, 'M: gold wraps to bottom');
/* 夜晚：流星定时触发 → 左移 → 到期消失 */
const N9 = boot({});
ok(!N9.err, 'M: night instance boots' + (N9.err ? ' -> ' + N9.err.message : ''));
N9.R('skyHour = () => 22');
N9.R('meteorTimer = 0.01');
N9.frames(2);
ok(N9.R('meteor') !== null, 'M: meteor spawned at night');
const mx0 = N9.R('meteor.x');
N9.frames(5);
ok(N9.R('meteor') === null || N9.R('meteor.x') < mx0, 'M: meteor moves left');
N9.frames(90);
ok(N9.R('meteor') === null, 'M: meteor expired');
ok(N9.R('meteorTimer') > 30, 'M: meteor timer reset 40-90');
/* 回到白昼清除流星 */
N9.R('spawnMeteor()');
N9.R('skyHour = () => 14');
N9.frames(2);
ok(N9.R('meteor') === null, 'M: day clears meteor');
/* 细分开关关闭 → 不触发 */
N9.R('skyHour = () => 22');
N9.R('amb.night = false');
N9.R('meteorTimer = 0.01');
N9.frames(10);
ok(N9.R('meteor') === null, 'M: night off no meteor');
N9.R('amb.night = true');
/* REDUCED：无光尘无流星 */
ok(AMB9R.R('GOLD_N') === 0 && AMB9R.R('goldMotes.length') === 0, 'M: reduced no gold');
AMB9R.R('skyHour = () => 22');
AMB9R.R('meteorTimer = 0.01');
AMB9R.frames(10);
ok(AMB9R.R('meteor') === null, 'M: reduced no meteor');
/* 夜晚极光渲染不崩（含 LOD1 减带） */
N9.R('perf.level = 1');
let nfe = null;
try { N9.frames(20); } catch (e) { nfe = e; }
ok(!nfe, 'M: aurora LOD1 frames' + (nfe ? ' -> ' + nfe.message : ''));
N9.R('perf.level = 0');

/* --- ④ 氛围开关与无障碍 --- */
ok(MR('typeof toggleAmb') === 'function' && MR('typeof renderAmbPick') === 'function' && MR('typeof setAmbOpt') === 'function', 'M: amb fns');
ok(M9.els['btn-amb'].getAttribute('aria-pressed') === 'true', 'M: amb btn pressed true');
/* 按钮切换 + 持久化 + 播报 */
M9.listeners['btn-amb:click'][0]();
ok(MR('amb.on') === false, 'M: click toggles off');
ok(M9.els['btn-amb'].getAttribute('aria-pressed') === 'false', 'M: aria-pressed false');
ok(String(M9.els['sr-live'].textContent).includes('关闭'), 'M: amb announce off');
ok(JSON.parse(M9.storage.get('ember_amb')).on === false, 'M: amb off persisted');
M9.frames(35);
ok(M9.els['hud-sky'].textContent === '', 'M: master off clears HUD sky');
/* V 键（先 Esc 关掉 ② 打开的关于页） */
const kd9 = M9.docListeners['keydown'][0];
kd9({ key: 'Escape' });
kd9({ key: 'v' });
ok(MR('amb.on') === true, 'M: V key toggles on');
ok(String(M9.els['sr-live'].textContent).includes('开启'), 'M: amb announce on');
/* 细分设置 chips（最后一个 anon click = 夜空与光尘 chip） */
M9.listeners['btn-about:click'][0]();
ok(M9.els['ambpick'].children.length === 4, 'M: 4 amb chips');
ok(String(M9.els['ambpick'].children[1].textContent).includes('时之天光'), 'M: sky chip label');
const anonClicks = M9.listeners['anon:click'];
anonClicks[anonClicks.length - 1]();
ok(MR('amb.night') === false, 'M: chip click toggles night');
ok(JSON.parse(M9.storage.get('ember_amb')).night === false, 'M: chip persisted');
MR('setAmbOpt("night", true)');
/* 导出含 amb / 导入还原 */
const sd9 = MR('buildSaveData()');
ok(sd9.amb && sd9.amb.on === true && sd9.amb.sky === true, 'M: save includes amb');
MR('amb.on = false; amb.season = false');
const restore9 = { app: 'digital-life', version: '0.9.0', exportedAt: FIXED,
  life: { bond: 3, energy: 70 }, log: [], ach: {}, theme: 'dark', sound: false,
  amb: { on: true, sky: true, season: true, night: false } };
ok(MR('applySaveData(' + JSON.stringify(restore9) + ')') === true, 'M: apply with amb ok');
ok(MR('amb.on') === true && MR('amb.season') === true && MR('amb.night') === false, 'M: amb restored from save');
ok(M9.els['btn-amb'].getAttribute('aria-pressed') === 'true', 'M: btn refreshed after import');
/* 非法 amb 值忽略 */
MR('amb.night = true');
const bad9 = { app: 'digital-life', version: '0.9.0', exportedAt: FIXED,
  life: { bond: 3, energy: 70 }, log: [], amb: { on: 'x', night: 5 } };
MR('applySaveData(' + JSON.stringify(bad9) + ')');
ok(MR('amb.on') === true && MR('amb.night') === true, 'M: invalid amb ignored');
/* REDUCED 默认氛围开（仅静态天光） */
ok(AMB9R.R('amb.on') === true, 'M: reduced amb on by default');
/* 分享卡快照带氛围不崩 */
let sc9 = null;
try { MR('drawShareCard()'); sc9 = true; } catch (e) { sc9 = false; }
ok(sc9, 'M: share card with ambience');

/* ================= Phase N：第七轮 v1.0.0 记录深化 ================= */
/* ① 成长相册（专用实例：createElement 补丁提供 toDataURL） */
const N1 = boot({});
const N1R = N1.R;
ok(!N1.err, 'N: album instance boots' + (N1.err ? ' -> ' + N1.err.message : ''));
N1R(`(() => { const orig = document.createElement; document.createElement = (tag) => { const el = orig(tag); el.toDataURL = () => 'data:image/jpeg;base64,TEST'; return el; }; })()`);
ok(N1R('ALBUM_MAX') === 24, 'N: album cap 24');
ok(N1R('ALBUM_BYTES_MAX') === 1200000, 'N: album bytes guard');
ok(N1R('album.length') === 0, 'N: album empty before first frame');
ok(N1R('pendingShots.length') === 2, 'N: birth + born-achievement photos queued');
N1.frames(2);
ok(N1R('album.length') === 2 && N1R('pendingShots.length') === 0, 'N: queued photos flushed after draw');
ok(N1R('album.some(p=>p.cat==="grow"&&String(p.label).includes("诞生"))'), 'N: birth photo label');
ok(String(N1R('album[0].img')).indexOf('data:image') === 0, 'N: photo is dataURL');
ok(JSON.parse(N1.storage.get('ember_album')).length === 2, 'N: album persisted');
N1.listeners['btn-shot:click'][0]();
ok(N1R('album.length') === 3 && N1R('album[0].cat') === 'manual', 'N: manual shot newest first');
N1.listeners['btn-album:click'][0]();
ok(N1.els['albumov'].hidden === false, 'N: album opens');
ok(N1.els['albumgrid'].children.length === 3, 'N: grid renders 3 cards');
ok(String(N1.els['albummeta'].textContent).includes('3 / 24'), 'N: album meta count');
ok(N1.els['albumgrid'].children[0].children.length === 2, 'N: card = img + caption');
ok(String(N1.els['albumgrid'].children[0].children[1].textContent).includes('手动拍照'), 'N: card caption label');
N1R('openPhoto(0)');
ok(N1.els['albumview'].hidden === false && N1.els['albumgrid'].hidden === true, 'N: single photo view');
ok(N1.els['albumimg'].src === N1R('album[0].img'), 'N: enlarged img src');
N1.listeners['albumback:click'][0]();
ok(N1.els['albumview'].hidden === true && N1.els['albumgrid'].hidden === false, 'N: back to grid');
const kdN = N1.docListeners['keydown'][0];
N1R('openPhoto(0)');
kdN({ key: 'Escape' });
ok(N1.els['albumview'].hidden === true && N1.els['albumov'].hidden === false, 'N: esc closes photo first');
kdN({ key: 'Escape' });
ok(N1.els['albumov'].hidden === true, 'N: esc closes album');
kdN({ key: 'g' });
ok(N1.els['albumov'].hidden === false, 'N: G key opens album');
const feedsBeforeN = N1R('life.feeds');
kdN({ key: 'f' });
ok(N1R('life.feeds') === feedsBeforeN, 'N: letters blocked while album open');
kdN({ key: 'Escape' });
N1R('for(let i=0;i<30;i++) capturePhoto("manual","m"+i)');
ok(N1R('album.length') === 24, 'N: trim to 24');
N1R('album.push({t:1,cat:"grow",label:"old milestone",img:"data:image/jpeg;base64,X"})');
N1R('capturePhoto("manual","newest")');
ok(N1R('album.length') === 24 && N1R('album.some(p=>p.label==="old milestone")'), 'N: evict oldest manual before milestone');
N1R('album.forEach(p=>p.img="data:image/jpeg;base64,"+"x".repeat(60000))');
N1R('capturePhoto("manual","big")');
ok(N1R('albumBytes()') <= N1R('ALBUM_BYTES_MAX') && N1R('album.length') < 24, 'N: bytes guard trims');
const sdN1 = N1R('buildSaveData()');
ok(Array.isArray(sdN1.album) && sdN1.album.length === N1R('album.length'), 'N: save includes album');
const restoreN1 = { app: 'digital-life', version: '1.0.0', exportedAt: FIXED,
  life: { bond: 1, energy: 50 }, log: [],
  album: [{ t: FIXED, cat: 'grow', label: '甲', img: 'data:image/jpeg;base64,A' },
          { t: FIXED, cat: 'manual', label: '乙', img: 'data:image/jpeg;base64,B' },
          { t: 'bad', label: 5 }] };
ok(N1R('applySaveData(' + JSON.stringify(restoreN1) + ')') === true, 'N: apply with album ok');
ok(N1R('album.length') === 2 && N1R('album[1].label') === '乙', 'N: album restored, invalid dropped');
/* 无 toDataURL 环境优雅降级 */
const N0 = boot({});
ok(!N0.err, 'N: headless-no-capture boots');
N0.frames(2);
ok(N0.R('album.length') === 0, 'N: birth photo degrades headless');
ok(N0.R('capturePhoto("manual","x")') === false, 'N: capturePhoto false headless');
N0.listeners['btn-shot:click'][0]();
ok(String(N0.els['toast'].textContent).includes('拍照失败'), 'N: shot failure toast');
ok(N0.R('album.length') === 0, 'N: failed shot not stored');

/* ② 陪伴回顾：日记账 + 故事 + 热力图 + 年度卡 */
const N2 = boot({});
const N2R = N2.R;
ok(!N2.err, 'N: story instance boots');
const tk2 = N2R('todayKey');
ok(N2R('dayStats[todayKey].v') === 1, 'N: boot visit noted');
N2R('feed()');
N2.frames(600); /* 糖粒飞抵吸收后才计 feeds/noteDay('f') */
ok(N2R('dayStats[todayKey].f') === 1, 'N: feed noted');
N2R('petOnce()');
ok(N2R('dayStats[todayKey].p') === 1, 'N: pet noted');
N2.els['chatin'].value = '你好';
N2.listeners['chatform:submit'][0]({ preventDefault() {} });
ok(N2R('dayStats[todayKey].c') === 1, 'N: chat noted');
const cx2 = N2R('creature.x'), cy2 = N2R('creature.y');
N2.listeners['life:pointerdown'][0]({ clientX: cx2, clientY: cy2 });
N2.listeners['life:pointerup'][0]();
ok(N2R('dayStats[todayKey].k') === 1, 'N: poke noted');
N2R('toy.active = true; toyCatch()');
ok(N2R('dayStats[todayKey].y') === 1, 'N: play noted');
ok(JSON.parse(N2.storage.get('ember_days'))[tk2].f === 1, 'N: days persisted');
N2R('for(let i=1;i<=400;i++){ const k=dayKey(now()-i*86400000); dayStats[k]={f:1,p:0,c:0,k:0,y:0,v:1}; } pruneDays()');
ok(N2R('Object.keys(dayStats).length') <= 366, 'N: days pruned to 366');
const st2 = N2R('storyStats()');
ok(st2.acts === N2R('life.feeds + life.pets + life.chats + life.pokes + life.plays'), 'N: story acts sum');
ok(typeof st2.days === 'number' && typeof st2.best === 'number', 'N: story stats shape');
N2.listeners['btn-about:click'][0]();
ok(String(N2.els['storybox'].textContent).includes('陪伴') && String(N2.els['storybox'].textContent).includes('累计互动'), 'N: story box rendered');
ok(String(N2.els['storytimeline'].textContent).length > 0, 'N: story timeline rendered');
const hd2 = N2R('heatData()');
ok(hd2.length === 364, 'N: heatmap 364 days');
ok(hd2[363].key === tk2, 'N: heatmap ends today');
N2R('dayStats[todayKey] = {f:0,p:0,c:0,k:0,y:0,v:1}');
ok(N2R('heatData()[363].lvl') === 1, 'N: heat level 1 (n=1)');
N2R('dayStats[todayKey].v = 3');
ok(N2R('heatData()[363].lvl') === 2, 'N: heat level 2 (n=3)');
N2R('dayStats[todayKey].v = 6');
ok(N2R('heatData()[363].lvl') === 3, 'N: heat level 3 (n=6)');
N2R('dayStats[todayKey].v = 10');
ok(N2R('heatData()[363].lvl') === 4, 'N: heat level 4 (n=10)');
let heatOk = true, yearOk = true;
try { N2R('drawHeatmap()'); } catch (e) { heatOk = false; }
try { N2R('drawYearCard()'); } catch (e) { yearOk = false; }
ok(heatOk, 'N: drawHeatmap no throw');
ok(yearOk, 'N: drawYearCard no throw');
ok(N2R('yearCardPNG()') === false, 'N: year PNG degrades headless');
N2.listeners['btn-year:click'][0]();
ok(String(N2.els['toast'].textContent).includes('失败'), 'N: year failure toast');
const sdN2 = N2R('buildSaveData()');
ok(sdN2.days && typeof sdN2.days === 'object', 'N: save includes days');
const restoreN2 = { app: 'digital-life', version: '1.0.0', exportedAt: FIXED,
  life: { bond: 1, energy: 50 }, log: [], days: { '2026-12-24': { f: 2, v: 1 } } };
N2R('applySaveData(' + JSON.stringify(restoreN2) + ')');
ok(N2R('dayStats["2026-12-24"].f') === 2 && N2R('dayStats["2026-12-24"].p') === 0, 'N: days restored with defaults');

/* ③ 编年史增强：搜索 + 日期分组 + 那年今天 + txt 导出 */
const N3 = boot({});
const N3R = N3.R;
ok(!N3.err, 'N: log instance boots');
N3R('logArr.length = 0; addLog("🍎","苹果红了","care"); addLog("🍬","糖果甜甜","care"); addLog("🍎","苹果派","chat")');
N3.els['logsearch'].value = '苹果';
N3.listeners['logsearch:input'][0]({ target: N3.els['logsearch'] });
ok(N3R('logQuery') === '苹果', 'N: query set');
ok(N3.els['loglist'].children.length === 3, 'N: search 2 rows + header');
N3.els['logsearch'].value = '不存在的词';
N3.listeners['logsearch:input'][0]({ target: N3.els['logsearch'] });
ok(N3.els['loglist'].children.length === 1 && String(N3.els['loglist'].children[0].textContent).includes('没有找到'), 'N: search empty placeholder');
N3.listeners['btn-log:click'][0]();
ok(N3R('logQuery') === '' && N3.els['logsearch'].value === '', 'N: openLog resets query');
N3R('logArr.length = 0');
N3R('logArr.push({t:' + FIXED + ',icon:"✨",text:"今天事",cat:"visit"})');
N3R('logArr.push({t:' + (FIXED - 86400000) + ',icon:"✨",text:"昨天事",cat:"visit"})');
N3R('logArr.push({t:' + (FIXED - 3 * 86400000) + ',icon:"✨",text:"前天事",cat:"visit"})');
N3R('renderLog("all")');
const heads3 = N3.els['loglist'].children.filter(c => c.className === 'log-day').map(c => String(c.textContent));
ok(heads3.length === 3, 'N: 3 day headers');
ok(heads3[0] === '今天' && heads3[1] === '昨天' && heads3[2] === '12 月 22 日', 'N: day labels today/yesterday/date');
const oldTs = new RealDate(2025, 11, 25, 10, 0, 0).getTime();
N3R('logArr.push({t:' + oldTs + ',icon:"🌟",text:"去年今天的事",cat:"grow"})');
N3R('renderLog("all")');
const heads3b = N3.els['loglist'].children.filter(c => c.className === 'log-day').map(c => String(c.textContent));
ok(heads3b[3] === '2025 年 12 月 25 日', 'N: cross-year header');
N3.listeners['btn-log:click'][0]();
ok(N3.els['logretro'].hidden === false && String(N3.els['logretro'].textContent).includes('那年今天'), 'N: retro banner shown');
ok(String(N3.els['logretro'].textContent).includes('去年今天的事'), 'N: retro content');
N3R('logArr.length = 0');
N3.listeners['btn-log:click'][0]();
ok(N3.els['logretro'].hidden === true, 'N: retro hidden without match');
ok(N3R('exportLogTxt()') === false, 'N: log txt degrades headless (no Blob)');
N3.listeners['btn-logtxt:click'][0]();
ok(String(N3.els['toast'].textContent).includes('导出失败'), 'N: log txt failure toast');
const bigLog = [];
for (let i = 0; i < 250; i++) bigLog.push({ t: FIXED, icon: '✨', text: 'x' + i });
const restoreN3 = { app: 'digital-life', version: '1.0.0', exportedAt: FIXED,
  life: { bond: 1, energy: 50 }, log: bigLog };
N3R('applySaveData(' + JSON.stringify(restoreN3) + ')');
ok(N3R('logArr.length') === 200, 'N: import log capped 200');

/* ④ 时光胶囊 */
const N4 = boot({});
const N4R = N4.R;
ok(!N4.err, 'N: caps instance boots');
ok(N4R('CAPS_MAX') === 12 && N4R('caps.length') === 0, 'N: caps empty, cap 12');
ok(N4R('sealCapsule()') === false, 'N: empty letter rejected');
N4.els['capin'].value = '给未来的信';
N4.els['capsel'].value = '7';
ok(N4R('sealCapsule()') === true, 'N: seal 7d ok');
ok(N4R('caps.length') === 1 && N4R('caps[0].openAt') === FIXED + 7 * 86400000, 'N: openAt = +7d');
ok(N4.els['capin'].value === '', 'N: input cleared after seal');
ok(JSON.parse(N4.storage.get('ember_caps')).length === 1, 'N: caps persisted');
ok(N4R('logArr.some(e=>String(e.text).includes("时光胶囊"))'), 'N: seal logged');
N4.listeners['btn-about:click'][0]();
ok(String(N4.els['capcount'].textContent).includes('1 / 12'), 'N: cap count rendered');
const capCard = N4.els['caplist'].children[0];
ok(String(capCard.children[0].textContent).includes('🔒') && String(capCard.children[0].textContent).includes('7 天'), 'N: sealed countdown only');
ok(capCard.children.length === 1 && !String(capCard.children[0].textContent).includes('给未来的信'), 'N: sealed content hidden');
N4R('while(caps.length<12) caps.push({id:"x"+caps.length,text:"t",sealedAt:now(),openAt:now()+86400000,openedAt:null})');
N4.els['capin'].value = '第十三封';
ok(N4R('sealCapsule()') === false, 'N: cap full rejected');
N4R('caps.length = 0');
N4.els['capsel'].value = 'custom';
N4.listeners['capsel:change'][0]();
ok(N4.els['capdate'].hidden === false, 'N: custom shows date input');
N4.els['capdate'].value = '';
N4.els['capin'].value = '自定义';
ok(N4R('sealCapsule()') === false, 'N: custom empty date rejected');
N4.els['capdate'].value = '2020-01-01';
ok(N4R('sealCapsule()') === false, 'N: past date rejected');
N4.els['capdate'].value = '2027-01-01';
ok(N4R('sealCapsule()') === true && N4R('caps[0].openAt') === new RealDate('2027-01-01T09:00:00').getTime(), 'N: custom date 09:00');
N4.els['capsel'].value = '7';
N4.listeners['capsel:change'][0]();
ok(N4.els['capdate'].hidden === true, 'N: non-custom hides date input');
N4R('caps.length = 0');
N4.els['capsel'].value = 'bday';
N4.els['capin'].value = '生日信';
ok(N4R('sealCapsule()') === true && N4R('caps[0].openAt') === new RealDate(2027, 11, 25, 9, 0, 0).getTime(), 'N: bday = next birthday 09:00');
N4R('caps[0].openAt = now() - 1000');
ok(N4R('checkCapsules()') === true, 'N: due capsule opens');
ok(N4R('caps[0].openedAt') === FIXED, 'N: openedAt stamped');
ok(N4R('glowBoost') > 0 && N4R('pendingShots.length') >= 1, 'N: ceremony glow + photo');
ok(N4R('logArr.some(e=>String(e.text).includes("开启"))'), 'N: opening logged');
N4R('renderCaps()');
const openCard = N4.els['caplist'].children[0];
ok(String(openCard.children[0].textContent).includes('已开启'), 'N: opened card header');
ok(openCard.children.length === 2 && String(openCard.children[1].textContent).includes('生日信'), 'N: opened content revealed');
N4R('caps.push({id:"due2",text:"第二封",sealedAt:now()-9000,openAt:now()-1,openedAt:null})');
N4.frames(70);
ok(N4R('caps[1].openedAt') === FIXED, 'N: step timer auto-opens');
const N5 = boot({ 'ember_caps': JSON.stringify([{ id: 'old', text: '旧信', sealedAt: FIXED - 8 * 86400000, openAt: FIXED - 1000, openedAt: null }]) });
ok(!N5.err && N5.R('caps[0].openedAt') === FIXED, 'N: boot opens due capsule');
const sdN4 = N4R('buildSaveData()');
ok(Array.isArray(sdN4.caps) && sdN4.caps.length === 2, 'N: save includes caps');
const restoreN4 = { app: 'digital-life', version: '1.0.0', exportedAt: FIXED,
  life: { bond: 1, energy: 50 }, log: [],
  caps: [{ id: 'a', text: '已开', sealedAt: FIXED - 9000, openAt: FIXED - 1000, openedAt: FIXED },
         { id: 'b', text: '未开', sealedAt: FIXED, openAt: FIXED + 86400000, openedAt: null },
         { text: 5, openAt: 'bad' }] };
N4R('applySaveData(' + JSON.stringify(restoreN4) + ')');
ok(N4R('caps.length') === 2 && N4R('caps[0].openedAt') === FIXED && N4R('caps[1].openedAt') === null, 'N: caps restored, invalid dropped');
N4R('document.activeElement = {tagName:"SELECT"}');
const kdN4 = N4.docListeners['keydown'][0];
kdN4({ key: 'g' });
ok(N4.els['albumov'].hidden === true, 'N: SELECT counts as typing');
N4R('document.activeElement = null');

/* ================= Phase O：第八轮 v1.1.0 陪伴与仪式 ================= */
const FEST_TODAY = '"2026-12-25"'; /* FIXED=12-25 圣诞，抑制问候以便隔离断言 */
function kdO(inst, key) { inst.docListeners['keydown'][0]({ key }); }
function tapAt(inst, x, y) { inst.listeners['life:pointerdown'][0]({ clientX: x, clientY: y }); inst.listeners['life:pointerup'][0](); }

/* ---------- O1 ① 形态皮肤 ---------- */
const O1 = boot({ ember_festday: FEST_TODAY });
ok(!O1.err, 'O1: boots' + (O1.err ? ' -> ' + O1.err.message : ''));
const O1R = O1.R;
ok(O1R('SKINS.length') === 5, 'O1: 5 skins');
ok(O1R('SKINS.map(s=>s.id).join(",")') === 'ember,sakura,spring,aurora,gilded', 'O1: skin ids');
ok(O1R('skin') === 'ember', 'O1: default ember');
ok(O1R('PAL.core[0]') === O1R('PALETTES.dark.core[0]'), 'O1: ember uses base palette');
ok(O1R('skinUnlocked("ember")') === true, 'O1: ember always unlocked');
ok(O1R('skinUnlocked("sakura")') === false, 'O1: sakura locked at bond 0');
ok(O1R('setSkin("sakura")') === false && O1R('skin') === 'ember', 'O1: locked skin refused');
ok(O1R('setSkin("bogus")') === false, 'O1: invalid skin refused');
O1R('life.bond = 15');
ok(O1R('skinUnlocked("sakura")') === true, 'O1: sakura unlocks at bond 15');
ok(O1R('setSkin("sakura")') === true && O1R('skin') === 'sakura', 'O1: set sakura');
ok(O1R('PAL.core[0]') === '#ffb7c9', 'O1: sakura dark core');
ok(JSON.parse(O1.storage.get('ember_skin')) === 'sakura', 'O1: skin persisted');
ok(O1R('logArr.some(e=>e.icon==="🎨")'), 'O1: skin change logged');
O1R('setTheme("light")');
ok(O1R('PAL.core[0]') === '#d95f80', 'O1: sakura light variant');
O1R('setTheme("dark")');
ok(O1R('PAL.core[0]') === '#ffb7c9', 'O1: back to dark sakura');
O1R('life.feeds = 50; life.bestStreak = 7; life.bornAt = now() - 30 * 86400000');
ok(O1R('skinUnlocked("spring")') && O1R('skinUnlocked("aurora")') && O1R('skinUnlocked("gilded")'), 'O1: all unlock conditions');
O1R('checkAchievements()');
ok(O1R('achUnlocked("skinall")') === true, 'O1: skinall achievement');
O1.listeners['btn-about:click'][0]();
ok(O1.els['skinpick'].children.length === 5, 'O1: skin picker 5 chips');
ok(O1.els['skinpick'].children.every(c => !c.className.includes('lock')), 'O1: all unlocked no lock');
const O1b = boot({ ember_festday: FEST_TODAY, ember_skin: '"sakura"', ember_life: JSON.stringify({ v:1, bornAt: FIXED - 3*86400000, lastSeen: FIXED, visits: 3, energy: 80, bond: 15, pokes: 0 }) });
ok(O1b.R('skin') === 'sakura', 'O1: persisted skin restored when unlocked');
const O1c = boot({ ember_festday: FEST_TODAY, ember_skin: '"sakura"', ember_life: JSON.stringify({ v:1, bornAt: FIXED - 3*86400000, lastSeen: FIXED, visits: 3, energy: 80, bond: 0, pokes: 0 }) });
ok(O1c.R('skin') === 'ember', 'O1: locked persisted skin falls back ember');
O1c.listeners['btn-about:click'][0]();
ok(O1c.els['skinpick'].children.filter(c => c.className.includes('lock')).length === 4, 'O1: 4 locked chips at bond 0');
ok(O1c.els['skinpick'].children[1].getAttribute('aria-disabled') === 'true', 'O1: locked chip aria-disabled');
const sdO1 = O1R('buildSaveData()');
ok(sdO1.skin === 'sakura', 'O1: save includes skin');
O1R('applySaveData(' + JSON.stringify({ app:'digital-life', life:{ bond:88, energy:50, bornAt: FIXED - 40*86400000 }, log:[], skin:'gilded' }) + ')');
ok(O1R('skin') === 'gilded', 'O1: restore gilded when age>=30d');
O1R('applySaveData(' + JSON.stringify({ app:'digital-life', life:{ bond:88, energy:50, bornAt: FIXED - 2*86400000 }, log:[], skin:'gilded' }) + ')');
ok(O1R('skin') === 'ember', 'O1: restore revalidates locked skin to ember');

/* ---------- O2 ② 伙伴小星 ---------- */
const O2 = boot({ ember_festday: FEST_TODAY, ember_life: JSON.stringify({ v:1, bornAt: FIXED - 3*86400000, lastSeen: FIXED, visits: 3, energy: 80, bond: 39, pokes: 0 }) });
ok(!O2.err, 'O2: boots' + (O2.err ? ' -> ' + O2.err.message : ''));
const O2R = O2.R;
ok(O2R('COMP_UNLOCK_BOND') === 40, 'O2: unlock bond 40');
ok(O2R('compUnlocked()') === false, 'O2: locked at bond 39');
ok(O2.els['btn-comp'].hidden === true, 'O2: btn hidden before unlock');
O2R('life.bond = 40; checkAchievements()');
ok(O2R('compUnlocked()') === true, 'O2: unlocked crossing 40');
ok(O2R('achUnlocked("comp")') === true, 'O2: comp achievement on cross');
ok(O2R('logArr.some(e=>e.icon==="✨" && String(e.text).includes("小星"))'), 'O2: comp arrival logged');
ok(String(O2.els['bubble'].textContent).includes('小星'), 'O2: comp greet bubble');
ok(O2.els['btn-comp'].hidden === false, 'O2: comp btn visible');
ok(O2R('compOn') === true && O2.els['btn-comp'].getAttribute('aria-pressed') === 'true', 'O2: comp default on');
ok(O2R('pendingShots.length') >= 2, 'O2: comp ach + greet photos queued');
const bondBeforeTrick = O2R('life.bond');
O2R('comp.trickCd = 0');
ok(O2R('compTrick()') === true && O2R('life.bond') === bondBeforeTrick + 1, 'O2: trick +1 bond');
ok(O2R('comp.trickCd') === 30 && O2R('comp.trick') > 0, 'O2: trick cooldown 30s');
ok(O2R('dayStats[todayKey].y') >= 1, 'O2: trick noted y');
ok(O2R('compTrick()') === false, 'O2: trick refused in cooldown');
O2R('comp.trickCd = 0');
const bx = O2R('comp.x'), by = O2R('comp.y');
tapAt(O2, bx, by);
ok(O2R('life.bond') === bondBeforeTrick + 2, 'O2: tap comp triggers trick');
O2R('toggleComp()');
ok(O2R('compOn') === false && JSON.parse(O2.storage.get('ember_comp')) === false, 'O2: toggle off persisted');
ok(O2.els['btn-comp'].getAttribute('aria-pressed') === 'false', 'O2: aria-pressed off');
O2R('toggleComp()');
ok(O2R('compOn') === true, 'O2: toggle back on');
let o2err = null; try { O2.frames(120); } catch (e) { o2err = e; }
ok(!o2err, 'O2: comp orbits render' + (o2err ? ' -> ' + o2err.message : ''));
ok(O2R('comp.trail.length') <= 14, 'O2: trail capped 14');
ok(O2R('comp.ang') !== 0, 'O2: comp angle advances');
const O2b = boot({ ember_festday: FEST_TODAY });
ok(O2b.R('compUnlocked()') === false, 'O2: locked at bond 0');
ok(O2b.els['btn-comp'].hidden === true, 'O2: btn hidden when locked');
ok(O2b.R('toggleComp()') === false, 'O2: toggle refused when locked');
ok(String(O2b.els['toast'].textContent).includes('🔒'), 'O2: locked toast');
const sdO2 = O2R('buildSaveData()');
ok(sdO2.comp === true, 'O2: save includes comp');
O2R('applySaveData(' + JSON.stringify({ app:'digital-life', life:{ bond:0, energy:50 }, log:[], comp:false }) + ')');
ok(O2R('compOn') === false && O2.els['btn-comp'].hidden === true, 'O2: restore locks comp');

/* ---------- O3 ③ 节日彩蛋 ---------- */
const O3 = boot({ ember_festday: FEST_TODAY });
const O3R = O3.R;
ok(O3R('festivalOf(' + FIXED + ').id') === 'xmas', 'O3: Dec 25 xmas');
ok(O3R('festivalOf(' + new RealDate(2026,11,24).getTime() + ').id') === 'xmas', 'O3: Dec 24 xmas');
ok(O3R('festivalOf(' + new RealDate(2026,11,31).getTime() + ').id') === 'newyear', 'O3: Dec 31 newyear');
ok(O3R('festivalOf(' + new RealDate(2027,0,1).getTime() + ').id') === 'newyear', 'O3: Jan 1 newyear');
ok(O3R('festivalOf(' + new RealDate(2027,1,14).getTime() + ').id') === 'valentine', 'O3: Feb 14 valentine');
ok(O3R('festivalOf(' + new RealDate(2026,9,31).getTime() + ').id') === 'halloween', 'O3: Oct 31 halloween');
ok(O3R('festivalOf(' + new RealDate(2026,5,15).getTime() + ')') === null, 'O3: Jun 15 no festival');
ok(O3R('festCur.id') === 'xmas' && O3R('festParts.length') === 14, 'O3: xmas parts seeded');
ok(O3R('festSprite') !== null, 'O3: fest sprite built');
ok(O3R('festivalOf(' + FIXED + ').kind') === 'xlight', 'O3: xmas kind xlight');
const O3r = boot({}, { reduced: true });
ok(O3r.R('FEST_N') === 0 && O3r.R('festParts.length') === 0, 'O3: REDUCED no fest parts');
const O3g = boot({ ember_life: JSON.stringify({ v:1, bornAt: FIXED - 3*86400000, lastSeen: FIXED, visits: 3, energy: 80, bond: 4, pokes: 0 }) });
ok(String(O3g.els['bubble'].textContent).includes('圣诞'), 'O3: festival greeting bubble');
ok(O3g.R('logArr.some(e=>e.icon==="🎄")'), 'O3: festival logged');
ok(JSON.parse(O3g.storage.get('ember_festday')) === O3g.R('todayKey'), 'O3: festday stamped');
ok(O3g.R('pendingShots.length') >= 1, 'O3: festival photo queued');
const O3g2 = boot({ ember_festday: FEST_TODAY, ember_life: JSON.stringify({ v:1, bornAt: FIXED - 3*86400000, lastSeen: FIXED, visits: 3, energy: 80, bond: 4, pokes: 0 }) });
ok(!O3g2.R('logArr.some(e=>e.icon==="🎄")'), 'O3: no repeat greeting same day');
const O3first = boot({});
ok(!O3first.R('logArr.some(e=>e.icon==="🎄")'), 'O3: first birth no festival greeting');
O3.listeners['btn-about:click'][0]();
ok(String(O3.els['worldnow'].textContent).includes('今天是') && String(O3.els['worldnow'].textContent).includes('圣诞'), 'O3: worldnow festival');
const fy = O3R('festParts[0].y');
O3R('amb.on = false'); O3.frames(30);
ok(O3R('festParts[0].y') === fy, 'O3: amb off freezes fest');
O3R('amb.on = true'); O3.frames(30);
ok(O3R('festParts[0].y') !== fy, 'O3: amb on moves fest');
O3R('festCur = {id:"newyear"}; festTimer = 0.001'); O3.frames(2);
ok(O3R('festCur.id') === 'xmas', 'O3: reseed on festival change');
ok(['confetti','xlight','heart','pumpkin'].every(k => O3R('makeFestSprite("' + k + '","#fff")') !== null), 'O3: all fest sprites build');

/* ---------- O4 ④ 陪伴纪念日 ---------- */
const O4 = boot({ ember_festday: FEST_TODAY, ember_ach: JSON.stringify({ born: FIXED - 86400000 }), ember_life: JSON.stringify({ v:1, bornAt: FIXED - 86400000, lastSeen: FIXED, visits: 3, energy: 80, bond: 4, pokes: 0 }) });
ok(!O4.err, 'O4: boots' + (O4.err ? ' -> ' + O4.err.message : ''));
const O4R = O4.R;
ok(O4R('ANNIV_DAYS.join(",")') === '1,7,30,100,200,365', 'O4: anniv days');
ok(O4R('annivStore[1]') > 0, 'O4: day 1 celebrated at boot');
ok(String(O4.els['toast'].textContent).includes('💝'), 'O4: anniv toast');
ok(String(O4.els['bubble'].textContent).includes('1 天'), 'O4: anniv bubble');
ok(O4R('logArr.some(e=>e.icon==="💝")'), 'O4: anniv logged');
ok(O4R('glowBoost') > 0 && O4R('pendingShots.length') >= 1, 'O4: anniv glow + photo');
ok(O4R('checkAnniversary()') === false, 'O4: no re-celebrate same day');
ok(O4R('life.bornAt = now() - 7*86400000; checkAnniversary()') === true && O4R('annivStore[7]') > 0, 'O4: day 7 fires');
ok(O4R('life.bornAt = now() - 2*86400000; checkAnniversary()') === false, 'O4: day 2 not milestone');
O4R('life.bornAt = now() - 100*86400000; checkAchievements()');
ok(O4R('achUnlocked("anniv100")') === true, 'O4: anniv100 achievement');
O4.listeners['btn-about:click'][0]();
ok(O4.els['annivrow'].children.length === 6, 'O4: 6 anniv badges');
ok(O4.els['annivrow'].children[0].className.includes('on'), 'O4: day1 badge on');
ok(O4.els['annivrow'].children[2].className.includes('on') === false, 'O4: day30 badge off');
const sdO4 = O4R('buildSaveData()');
ok(sdO4.anniv && sdO4.anniv[1] > 0 && sdO4.anniv[7] > 0, 'O4: save includes anniv');
O4R('applySaveData(' + JSON.stringify({ app:'digital-life', life:{ bond:1, energy:50 }, log:[], anniv:{ 1: FIXED, 2: FIXED, 7: FIXED } }) + ')');
ok(O4R('annivStore[1]') > 0 && O4R('annivStore[7]') > 0 && O4R('annivStore[2]') === undefined, 'O4: restore filters invalid anniv');
O4R('life.bornAt = now() - 30*86400000; delete annivStore[30]');
O4.frames(70);
ok(O4R('annivStore[30]') > 0, 'O4: step timer fires anniv');

/* ---------- O5 ⑤ 每日捕星签到 ---------- */
const O5 = boot({});
ok(!O5.err, 'O5: boots' + (O5.err ? ' -> ' + O5.err.message : ''));
const O5R = O5.R;
ok(O5R('STAR_GAME_SECS') === 20, 'O5: 20s game');
ok(O5R('starPlayedToday()') === false, 'O5: not played fresh');
ok(O5R('startStarGame()') === true && O5R('starGame.active') === true, 'O5: game starts');
ok(O5R('starGame.t') === 20 && O5R('starGame.score') === 0, 'O5: game init');
ok(O5R('startStarGame()') === false, 'O5: no double start');
ok(O5R('logArr.some(e=>e.icon==="🌠")'), 'O5: game start logged');
O5.frames(60);
ok(O5R('starGame.stars.length') >= 1, 'O5: stars spawn');
O5R('starGame.stars.push({x:100,y:100,vy:0,r:16,tw:0})');
const sc0 = O5R('starGame.score');
ok(O5R('catchStarAt(100,100)') === true && O5R('starGame.score') === sc0 + 1, 'O5: catch scores');
ok(O5R('starGame.combo') >= 1 && O5R('starGame.maxCombo') >= 1, 'O5: combo tracked');
ok(O5R('catchStarAt(9999,9999)') === false, 'O5: miss no score');
const poke0 = O5R('life.pokes');
O5R('starGame.stars.push({x:200,y:200,vy:0,r:16,tw:0})');
tapAt(O5, 200, 200);
ok(O5R('starGame.score') === sc0 + 2 && O5R('life.pokes') === poke0, 'O5: tap catches not pokes');
O5R('starGame.combo = 3; starGame.stars.push({x:50,y:H+40,vy:0,r:16,tw:0})');
O5.frames(2);
ok(O5R('starGame.combo') === 0, 'O5: missed star resets combo');
O5R('life.energy = 50; starGame.score = 5; starGame.maxCombo = 3; starGame.t = 0.05');
O5.frames(5);
ok(O5R('starGame.active') === false, 'O5: game ends on expiry');
ok(O5R('starPlayedToday()') === true && JSON.parse(O5.storage.get('ember_starday')) === O5R('todayKey'), 'O5: starday stamped');
ok(O5R('life.starPlays') === 1 && O5R('life.starBest') === 5, 'O5: plays/best recorded');
ok(Math.round(O5R('life.energy')) === 64, 'O5: energy +14 (4+5*2)');
ok(O5R('dayStats[todayKey].s') === 1, 'O5: star noted s');
ok(O5R('logArr.some(e=>e.icon==="🌠" && String(e.text).includes("接住"))'), 'O5: result logged');
ok(O5R('startStarGame()') === false, 'O5: cannot replay same day');
ok(String(O5.els['toast'].textContent).includes('已经完成'), 'O5: replay toast');
ok(O5.els['btn-star'].style.opacity === '.5', 'O5: btn dimmed after play');
O5R('life.starBest = 15; checkAchievements()');
ok(O5R('achUnlocked("star15")') === true, 'O5: star15 achievement');
const sdO5 = O5R('buildSaveData()');
ok(sdO5.starday === O5R('todayKey') && sdO5.life.starBest === 15, 'O5: save star state');
const O5b = boot({});
O5b.R('startStarGame()');
kdO(O5b, 'Escape');
ok(O5b.R('starGame.active') === false && O5b.R('starPlayedToday()') === true, 'O5: Esc settles game');
const O5c = boot({});
kdO(O5c, 'x');
ok(O5c.R('starGame.active') === true, 'O5: X key starts');
O5c.R('life.bond = 40; refreshCompBtn()');
kdO(O5c, 'y');
ok(O5c.R('compOn') === false, 'O5: Y key toggles comp');
let o5err = null; try { O5c.frames(60); } catch (e) { o5err = e; }
ok(!o5err, 'O5: HUD renders during game' + (o5err ? ' -> ' + o5err.message : ''));
O5R('applySaveData(' + JSON.stringify({ app:'digital-life', life:{ bond:1, energy:50 }, log:[] }) + ')');
ok(O5R('life.starBest') === 0 && O5R('life.starPlays') === 0, 'O5: restore star defaults');
O5R('applySaveData(' + JSON.stringify({ app:'digital-life', life:{ bond:1, energy:50 }, log:[], starday:'2026-12-25' }) + ')');
ok(O5R('starPlayedToday()') === true, 'O5: restore starday');

/* ---------- O6 集成 ---------- */
O5R('dayStats[todayKey] = {f:0,p:0,c:0,k:0,y:0,v:0,s:3}');
ok(O5R('heatData()[363].n') >= 3, 'O6: heat includes star');
O5R('life.starPlays = 2');
const actsO = O5R('storyStats().acts');
ok(actsO >= 2, 'O6: story acts includes starPlays');
const O6 = boot({ ember_festday: FEST_TODAY, ember_life: JSON.stringify({ v:1, bornAt: FIXED - 3*86400000, lastSeen: FIXED, visits: 3, energy: 80, bond: 40, pokes: 0 }) });
O6.listeners['btn-about:click'][0]();
ok(String(O6.els['aboutstats'].textContent).includes('小星'), 'O6: aboutstats comp suffix');
ok(html.includes('id="btn-star"') && html.includes('id="btn-comp"'), 'O6: toolbar buttons present');
ok(html.includes('id="annivrow"') && html.includes('id="skinpick"'), 'O6: anniv row + skin picker present');
ok(html.includes('X 捕星') && html.includes('Y 小星'), 'O6: kb-help X/Y');
ok(html.includes('捕星') && html.includes('小星'), 'O6: canvas aria-label mentions');
const sdO6 = O6.R('buildSaveData()');
ok('skin' in sdO6 && 'comp' in sdO6 && 'anniv' in sdO6 && 'starday' in sdO6 && 'festday' in sdO6, 'O6: save shape v1.1.0 keys');

/* ================= Phase P：第九轮 v1.2.0 多形态陪伴（玩偶系） ================= */
function kdP(inst, key) { inst.docListeners['keydown'][0]({ key }); }

/* ---------- P1 ①② 玩偶四形态 + 变形仪式 ---------- */
const PF = boot({ ember_festday: FEST_TODAY });
ok(!PF.err, 'P1: boots' + (PF.err ? ' -> ' + PF.err.message : ''));
const PFR = PF.R;
ok(PFR('FORMS.length') === 4, 'P1: 4 forms');
ok(PFR('FORMS.map(f=>f.id).join(",")') === 'jelly,bear,bunny,penguin', 'P1: form ids');
ok(PFR('form') === 'jelly' && PFR('formMix') === 0, 'P1: default jelly');
ok(PFR('formUnlocked("jelly")') === true, 'P1: jelly always unlocked');
ok(PFR('formUnlocked("bear")') === false, 'P1: bear locked at bond 0');
ok(PFR('formUnlocked("bogus")') === false, 'P1: invalid form id');
ok(PFR('setForm("bear")') === false && PFR('form') === 'jelly', 'P1: locked form refused');
ok(PFR('setForm("bogus")') === false, 'P1: invalid form refused');
ok(PFR('cycleForm()') === false && PFR('form') === 'jelly', 'P1: cycle refused when only jelly');
ok(String(PF.els['toast'].textContent).includes('🔒') && String(PF.els['toast'].textContent).includes('熟悉'), 'P1: locked cycle toast');
kdP(PF, 'm');
ok(PFR('form') === 'jelly', 'P1: M key no-op when locked');
ok(PFR('FORM_META.bear.face.r') === .46 && PFR('FORM_META.bear.heart.y') === .3, 'P1: bear face/heart anchors');
ok(PFR('FORM_META.bunny.parts.filter(p=>p.tag==="ear").length') === 2, 'P1: bunny two ear parts');
ok(PFR('FORM_META.penguin.parts.filter(p=>p.tag==="flip").length') === 2, 'P1: penguin two flipper parts');
ok(PFR('FORM_META.jelly.face.r') === 1 && PFR('FORM_META.jelly.heart.y') === -.06, 'P1: jelly anchors unchanged');
PFR('life.bond = 15');
ok(PFR('formUnlocked("bear")') === true, 'P1: bear unlocks at bond 15');
const pfShots0 = PFR('pendingShots.length');
ok(PFR('setForm("bear")') === true && PFR('form') === 'bear', 'P1: set bear');
ok(PFR('life.morphs') === 1, 'P1: morph counter');
ok(JSON.parse(PF.storage.get('ember_form')) === 'bear', 'P1: form persisted');
ok(JSON.parse(PF.storage.get('ember_life')).morphs === 1, 'P1: morphs persisted in life');
ok(PFR('logArr.some(e=>e.icon==="🎭" && String(e.text).includes("玩偶熊"))'), 'P1: morph logged');
ok(String(PF.els['bubble'].textContent).includes('毛绒绒'), 'P1: bear greet bubble');
ok(PFR('glowBoost') > 0, 'P1: morph glow burst');
ok(PFR('pendingShots.length') > pfShots0, 'P1: morph photo queued');
ok(String(PF.els['sr-live'].textContent).includes('玩偶熊'), 'P1: morph announced');
ok(PF.vibStats.includes(12), 'P1: morph buzz 12');
ok(PFR('core.every(p=>p.mT===1)'), 'P1: all particles retargeted');
ok(PFR('core.every(p=>isFinite(p.fx)&&isFinite(p.fy)&&Math.abs(p.fx)<1.2&&Math.abs(p.fy)<1.3)'), 'P1: plush targets in bounds');
ok(PFR('core.some(p=>p.edge)'), 'P1: edge fluff particles exist');
ok(PFR('setForm("bear")') === true && PFR('life.morphs') === 1, 'P1: same-form no-op keeps counter');
ok(PFR('core.every(p=>p.m===0)'), 'P1: morph starts from jelly positions');
PF.frames(120);
ok(PFR('core.every(p=>p.m>.9)'), 'P1: particles reassemble');
ok(PFR('formMix') > .95, 'P1: formMix eases to plush');
ok(PFR('spinAng') === 0, 'P1: plush does not spin');
PFR('formMix = 1');
ok(PFR('formMotion(1).dx') === Math.sin(1.1) * .035, 'P1: bear sway dx');
ok(PFR('formMotion(1).tilt') === Math.sin(1.1) * .04, 'P1: bear sway tilt');
PFR('life.bestStreak = 7');
ok(PFR('formUnlocked("bunny")') === true, 'P1: bunny unlocks at bestStreak 7');
ok(PFR('setForm("bunny")') === true, 'P1: set bunny');
PFR('formMix = 1; hopT = .3');
ok(PFR('formMotion(2).dy') < 0, 'P1: bunny hop lifts');
ok(PFR('formMotion(2).ear') === Math.sin(2 * .9) * .1 + .25, 'P1: bunny ear droop on hop');
PFR('hopT = 0');
ok(PFR('formMotion(2).dy') === 0, 'P1: bunny grounded between hops');
let pfBerr = null; try { PF.frames(60); } catch (e) { pfBerr = e; }
ok(!pfBerr, 'P1: bunny renders' + (pfBerr ? ' -> ' + pfBerr.message : ''));
PFR('life.bornAt = now() - 30*86400000');
ok(PFR('formUnlocked("penguin")') === true, 'P1: penguin unlocks at 30d');
ok(PFR('setForm("penguin")') === true, 'P1: set penguin');
PFR('formMix = 1');
ok(PFR('formMotion(1).dx') === Math.sin(2.3) * .05, 'P1: penguin waddle dx');
ok(PFR('formMotion(1).tilt') === Math.sin(2.3) * .07, 'P1: penguin waddle tilt');
let pfPerr = null; try { PF.frames(60); } catch (e) { pfPerr = e; }
ok(!pfPerr, 'P1: penguin renders' + (pfPerr ? ' -> ' + pfPerr.message : ''));
ok(PFR('cycleForm()') === true && PFR('form') === 'jelly', 'P1: cycle wraps penguin->jelly');
ok(PFR('life.morphs') === 4, 'P1: cycle counted');
kdP(PF, 'm');
ok(PFR('form') === 'bear', 'P1: M key cycles jelly->bear');
PFR('life.morphs = 10; checkAchievements()');
ok(PFR('achUnlocked("morph10")') === true, 'P1: morph10 achievement');
ok(PFR('achUnlocked("formall")') === true, 'P1: formall achievement');
ok(PFR('setForm("jelly")') === true && PFR('core.every(p=>p.mT===0)'), 'P1: back to jelly retargets home');
PF.frames(300);
ok(PFR('formMix') < .05 && PFR('core.every(p=>p.m<.1)'), 'P1: disperse back to jelly');
const pfSpin0 = PFR('spinAng');
PF.frames(30);
ok(PFR('spinAng') > pfSpin0, 'P1: jelly spin resumes');
PFR('setForm("bear"); formMix = 1; petting = true; pointerHeld = true');
PF.frames(30);
ok(PFR('squash') > .8, 'P1: plush squashes under petting');
PFR('petting = false; pointerHeld = false');
PF.frames(60);
ok(PFR('squash') < .05, 'P1: squash relaxes');
ok(PFR('FORM_THOUGHTS.bear.length') === 4 && PFR('FORM_THOUGHTS.bunny.length') === 4 && PFR('FORM_THOUGHTS.penguin.length') === 4, 'P1: form thoughts 4 each');
ok(PFR('Object.keys(FORM_GREET).length') === 4, 'P1: form greets 4');
const PFr = boot({ ember_festday: FEST_TODAY }, { reduced: true });
PFr.R('life.bond = 15; setForm("bear"); formMix = 1');
ok(PFr.R('formMotion(1).dx') === 0 && PFr.R('formMotion(1).ear') === 0, 'P1: REDUCED no form motion');
const PFb = boot({ ember_festday: FEST_TODAY, ember_form: '"bear"', ember_life: JSON.stringify({ v:1, bornAt: FIXED - 3*86400000, lastSeen: FIXED, visits: 3, energy: 80, bond: 15, pokes: 0 }) });
ok(PFb.R('form') === 'bear' && PFb.R('formMix') === 1, 'P1: persisted form restored');
ok(PFb.R('core.every(p=>p.m===1)'), 'P1: boot instant morph');
const PFc = boot({ ember_festday: FEST_TODAY, ember_form: '"bear"', ember_life: JSON.stringify({ v:1, bornAt: FIXED - 3*86400000, lastSeen: FIXED, visits: 3, energy: 80, bond: 0, pokes: 0 }) });
ok(PFc.R('form') === 'jelly' && PFc.R('formMix') === 0, 'P1: locked persisted form falls back jelly');
PFc.listeners['btn-about:click'][0]();
ok(PFc.els['formpick'].children.length === 4, 'P1: form picker 4 chips');
ok(PFc.els['formpick'].children.filter(c => c.className.includes('lock')).length === 3, 'P1: 3 locked chips at bond 0');
ok(PFc.els['formpick'].children[1].getAttribute('aria-disabled') === 'true', 'P1: locked chip aria-disabled');
ok(PFc.els['formpick'].children[0].className.includes('on'), 'P1: current form chip on');
PF.listeners['btn-about:click'][0]();
ok(PF.els['formpick'].children.every(c => !c.className.includes('lock')), 'P1: all unlocked no lock');
ok(PF.els['formpick'].children[1].className.includes('on'), 'P1: bear chip on after cycle');

/* ---------- P2 ③④ 伙伴扩编 + 互动深化 ---------- */
const PC = boot({ ember_festday: FEST_TODAY, ember_ach: JSON.stringify({ born: FIXED - 86400000 }), ember_life: JSON.stringify({ v:1, bornAt: FIXED - 13*86400000, lastSeen: FIXED, visits: 10, energy: 80, bond: 40, pokes: 0, feeds: 79 }) });
ok(!PC.err, 'P2: boots' + (PC.err ? ' -> ' + PC.err.message : ''));
const PCR = PC.R;
ok(PCR('FIRE_UNLOCK_FEEDS') === 80 && PCR('BABY_UNLOCK_DAYS') === 14, 'P2: unlock thresholds');
ok(PCR('fireUnlocked()') === false && PCR('babyUnlocked()') === false, 'P2: both locked below thresholds');
ok(PCR('comps.fire') === true && PCR('comps.baby') === true, 'P2: roster defaults on');
ok(PCR('toggleFire()') === false, 'P2: fire toggle refused when locked');
ok(String(PC.els['toast'].textContent).includes('80'), 'P2: fire locked toast');
ok(PCR('toggleBaby()') === false, 'P2: baby toggle refused when locked');
ok(String(PC.els['toast'].textContent).includes('14'), 'P2: baby locked toast');
const pcShots0 = PCR('pendingShots.length');
PCR('life.feeds = 80; checkAchievements()');
ok(PCR('fireUnlocked()') === true && PCR('fireWasLocked') === false, 'P2: fire arrival crosses once');
ok(PCR('logArr.some(e=>e.icon==="🪰" && String(e.text).includes("小萤"))'), 'P2: fire arrival logged');
ok(String(PC.els['bubble'].textContent).includes('小萤'), 'P2: fire greet bubble');
ok(PCR('pendingShots.length') > pcShots0, 'P2: fire arrival photo queued');
PCR('life.bornAt = now() - 14*86400000; checkAchievements()');
ok(PCR('babyUnlocked()') === true && PCR('achUnlocked("baby")') === true, 'P2: baby arrival + achievement');
ok(PCR('logArr.some(e=>e.icon==="🫧" && String(e.text).includes("暖宝"))'), 'P2: baby arrival logged');
ok(String(PC.els['bubble'].textContent).includes('暖宝'), 'P2: baby greet bubble');
ok(PCR('achUnlocked("compall")') === true, 'P2: compall achievement');
const pcBond0 = PCR('life.bond');
ok(PCR('fireTrick()') === true && PCR('life.bond') === pcBond0 + 1, 'P2: fire trick +1 bond');
ok(PCR('fire.trickCd') === 30 && PCR('fire.trick') > 0, 'P2: fire trick cooldown 30s');
ok(PCR('dayStats[todayKey].y') >= 1, 'P2: fire trick noted y');
ok(PCR('fireTrick()') === false, 'P2: fire trick refused in cooldown');
ok(String(PC.els['bubble'].textContent).includes('攒'), 'P2: fire cooldown bubble');
PCR('fire.trickCd = 0');
tapAt(PC, PCR('fire.x'), PCR('fire.y'));
ok(PCR('life.bond') === pcBond0 + 2, 'P2: tap fire triggers trick');
ok(PCR('babyTrick()') === true && PCR('life.bond') === pcBond0 + 3, 'P2: baby trick +1 bond');
ok(PCR('baby.trickCd') === 30 && PCR('baby.trick') > 0, 'P2: baby trick cooldown');
ok(PCR('bubbles.filter(b=>b.ttl!==undefined).length') === 3, 'P2: baby trick 3 ttl bubbles');
ok(PCR('babyTrick()') === false, 'P2: baby trick refused in cooldown');
tapAt(PC, PCR('baby.x'), PCR('baby.y'));
ok(PCR('baby.trickCd') === 30, 'P2: tap baby in cooldown no reset');
PC.frames(300);
ok(PCR('bubbles.filter(b=>b.ttl!==undefined).length') === 0, 'P2: trick bubbles expire');
ok(PCR('bubbles.length') === 18, 'P2: ambient bubbles intact');
const PCr = boot({ ember_festday: FEST_TODAY, ember_life: JSON.stringify({ v:1, bornAt: FIXED - 20*86400000, lastSeen: FIXED, visits: 10, energy: 80, bond: 40, pokes: 0, feeds: 90 }) }, { reduced: true });
ok(PCr.R('babyTrick()') === true && PCr.R('bubbles.length') === 0, 'P2: REDUCED baby trick no bubbles');
/* 互绕打招呼 */
PCR('comp.x=200; comp.y=200; fire.x=220; fire.y=210; comp.greet=0; fire.greet=0; baby.greet=0; greetCd=0');
PCR('stepGreet(.016)');
ok(PCR('comp.greet') === 1.3 && PCR('fire.greet') === 1.3, 'P2: near pair greets');
ok(PCR('greetCd') === 24, 'P2: greet cooldown 24s');
ok(PCR('!!comp.gm && !!fire.gm'), 'P2: greet midpoints set');
ok(Math.abs(PCR('fire.gm.ang - comp.gm.ang') - Math.PI) < 1e-9, 'P2: opposite orbit angles');
ok(PCR('logArr.some(e=>e.icon==="💫")'), 'P2: greet logged');
const pcGreetLogs = PCR('logArr.filter(e=>e.icon==="💫").length');
PCR('stepGreet(.016)');
ok(PCR('logArr.filter(e=>e.icon==="💫").length') === pcGreetLogs, 'P2: greet cooldown blocks re-greet');
ok(PCR('greetMove(comp, .1)') === true, 'P2: greetMove takes over motion');
ok(Math.abs(PCR('Math.hypot(comp.x-comp.gm.x, comp.y-comp.gm.y)') - 26) < 1e-6, 'P2: orbit radius 26');
PCR('comp.greet = .01');
PCR('greetMove(comp, .02)');
ok(PCR('greetMove(comp, .02)') === false, 'P2: greet expires back to normal motion');
/* 小萤停肩 + 全员抢糖 */
PCR('fire.greet=0; fire.gm=null; fire.perch=2; fire.nibble=0; fire.x=creature.x; fire.y=creature.y');
PCR('stepFire(.5, 1)');
ok(PCR('fire.y') < PCR('creature.y'), 'P2: fire perches on shoulder');
PCR('foods.push({x:300,y:300}); fire.perch=0; fire.nibble=1.1; fire.x=0; fire.y=0');
PCR('stepFire(.016, 1)');
ok(PCR('fire.x') > 0 && PCR('fire.perch') === 0, 'P2: fire nibbles candy, leaves perch');
PCR('baby.nibble=1.1; baby.x=0; baby.y=0');
PCR('stepBaby(.016, 1)');
ok(PCR('baby.y') > 0, 'P2: baby nibbles candy below');
PCR('foods.length = 0; baby.nibble = 0; fire.nibble = 0');
PCR('baby.x = 0; baby.y = 0');
PC.frames(240);
ok(PCR('baby.x') > 35 && PCR('baby.y') > 55, 'P2: baby follows within clamp');
ok(PCR('isFinite(baby.x) && isFinite(baby.y)'), 'P2: baby position finite');
/* 名册开关 + 持久化 */
PCR('toggleFire()');
ok(PCR('comps.fire') === false && JSON.parse(PC.storage.get('ember_comps')).fire === false, 'P2: fire toggle off persisted');
PCR('toggleBaby()');
ok(PCR('comps.baby') === false && JSON.parse(PC.storage.get('ember_comps')).baby === false, 'P2: baby toggle off persisted');
PCR('greetCd = 0; comp.x=200; comp.y=200; fire.x=210; fire.y=205');
const pcGreetLogs2 = PCR('logArr.filter(e=>e.icon==="💫").length');
PCR('stepGreet(.016)');
ok(PCR('logArr.filter(e=>e.icon==="💫").length') === pcGreetLogs2, 'P2: hidden companions do not greet');
PCR('toggleFire(); toggleBaby()');
ok(PCR('comps.fire') === true && PCR('comps.baby') === true, 'P2: toggles back on');
PC.listeners['btn-about:click'][0]();
ok(PC.els['comproster'].children.length === 3, 'P2: roster 3 rows');
ok(PC.els['comproster'].children.every(c => !c.className.includes('lock')), 'P2: roster all unlocked');
ok(String(PC.els['comproster'].children[1].textContent).includes('小萤') && String(PC.els['comproster'].children[1].textContent).includes('在身边'), 'P2: roster fire present');
PCR('toggleFire()');
PC.listeners['btn-about:click'][0]();
ok(String(PC.els['comproster'].children[1].textContent).includes('休息中'), 'P2: roster fire resting');
ok(PC.els['comproster'].children[1].getAttribute('aria-pressed') === 'false', 'P2: roster aria-pressed off');
PCR('toggleFire()');
ok(String(PC.els['aboutstats'].textContent).includes('小萤') && String(PC.els['aboutstats'].textContent).includes('暖宝'), 'P2: aboutstats companions');
const PCb = boot({ ember_festday: FEST_TODAY });
PCb.listeners['btn-about:click'][0]();
ok(PCb.els['comproster'].children.length === 3, 'P2: locked roster 3 rows');
ok(PCb.els['comproster'].children.every(c => c.className.includes('lock')), 'P2: locked roster all lock');
ok(PCb.els['comproster'].children[2].getAttribute('aria-disabled') === 'true', 'P2: locked roster aria-disabled');
const PCc = boot({ ember_festday: FEST_TODAY, ember_comps: '{"fire":"yes","baby":false}', ember_life: JSON.stringify({ v:1, bornAt: FIXED - 20*86400000, lastSeen: FIXED, visits: 10, energy: 80, bond: 40, pokes: 0, feeds: 90 }) });
ok(PCc.R('comps.fire') === true && PCc.R('comps.baby') === false, 'P2: stored comps sanitized + restored');

/* ---------- P3 ⑤ 存档旅行 + 分享卡 + 集成 ---------- */
const PS = boot({ ember_festday: FEST_TODAY, ember_life: JSON.stringify({ v:1, bornAt: FIXED - 40*86400000, lastSeen: FIXED, visits: 20, energy: 80, bond: 60, pokes: 0, feeds: 90, bestStreak: 9 }) });
ok(!PS.err, 'P3: boots' + (PS.err ? ' -> ' + PS.err.message : ''));
const PSR = PS.R;
PSR('setForm("penguin")');
const sdP = PSR('buildSaveData()');
ok('form' in sdP && 'comps' in sdP, 'P3: save shape v1.2.0 keys');
ok(sdP.form === 'penguin' && sdP.comps.fire === true && sdP.comps.baby === true, 'P3: save form + comps');
PSR('applySaveData(' + JSON.stringify({ app:'digital-life', life:{ bond:0, energy:50, bornAt: FIXED - 2*86400000 }, log:[], form:'penguin', comps:{ fire:false, baby:false } }) + ')');
ok(PSR('form') === 'jelly' && PSR('formMix') === 0, 'P3: restore revalidates locked form');
ok(PSR('core.every(p=>p.m===0)'), 'P3: restore jelly particles home');
ok(PSR('comps.fire') === false && PSR('comps.baby') === false, 'P3: restore comps toggles');
ok(JSON.parse(PS.storage.get('ember_comps')).fire === false, 'P3: restore comps persisted');
ok(PSR('fireWasLocked') === true && PSR('babyWasLocked') === true, 'P3: restore rearms arrival gates');
ok(PSR('life.morphs') === 0, 'P3: restore morphs default');
PSR('applySaveData(' + JSON.stringify({ app:'digital-life', life:{ bond:60, energy:50, bornAt: FIXED - 40*86400000, feeds:90 }, log:[], form:'penguin', comps:{ fire:true, baby:'yes' } }) + ')');
ok(PSR('form') === 'penguin' && PSR('formMix') === 1, 'P3: restore penguin when age>=30d');
ok(PSR('core.every(p=>p.m===1)'), 'P3: restore instant morph');
ok(PSR('comps.fire') === true && PSR('comps.baby') === false, 'P3: invalid comps type ignored');
PSR('applySaveData(' + JSON.stringify({ app:'digital-life', life:{ bond:60, energy:50, bornAt: FIXED - 40*86400000, feeds:90 }, log:[], form:'dragon' }) + ')');
ok(PSR('form') === 'penguin', 'P3: invalid form string ignored');
PSR('life.bond = 60; setSkin("sakura"); setForm("bear")');
let psErr = null; try { PS.frames(60); } catch (e) { psErr = e; }
ok(!psErr, 'P3: skin applies to plush render' + (psErr ? ' -> ' + psErr.message : ''));
ok(PSR('PAL.core[0]') === '#ffb7c9' && PSR('form') === 'bear', 'P3: sakura plush combo');
PSR('setTheme("light")');
let psLErr = null; try { PS.frames(30); } catch (e) { psLErr = e; }
ok(!psLErr, 'P3: light theme plush render' + (psLErr ? ' -> ' + psLErr.message : ''));
PSR('setTheme("dark"); setSkin("ember")');
ok(PSR('shareCardPNG()') === false, 'P3: share card headless graceful with form');
ok(PSR('yearCardPNG()') === false, 'P3: year card headless graceful with form');
PS.listeners['btn-about:click'][0]();
ok(String(PS.els['aboutstats'].textContent).includes('玩偶熊形态（变形'), 'P3: aboutstats form suffix');
ok(PSR('ACHIEVEMENTS.slice(-4).map(a=>a.id).join(",")') === 'formall,compall,morph10,baby', 'P3: 4 new achievement ids');
ok(html.includes('M 变身') && html.includes('id="formpick"') && html.includes('id="comproster"'), 'P3: kb-help + pickers present');
ok(html.includes('玩偶形态') && html.includes('伙伴名册'), 'P3: philosophy page sections');
ok(html.includes('fmeta.icon') && html.includes('form: form') && html.includes('comps: Object.assign'), 'P3: share card + save source markers');
ok(html.includes("const VERSION = '1.2.0'"), 'P3: version marker 1.2.0');

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);