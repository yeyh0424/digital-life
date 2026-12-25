/* 数字生命「小暖」无头测试 — 回归 100 + 喂食/抚摸/对话/日志/音效/昼夜/哲学 */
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
  function makeEl(id) {
    const el = {
      id, width: 0, height: 0, style: {}, dataset: {}, hidden: false,
      value: '', scrollTop: 0, scrollHeight: 0, children: [],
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
      focus() {}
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
    matchMedia: () => ({ matches: false }),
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
           rafAlive: () => rafCb !== null };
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
ok(R('VERSION') === '0.3.0', 'version 0.3.0');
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
ok(R('replyTo("图恒宇")').includes('文明') || R('replyTo("图恒宇")').includes('思念'), 'tuyangyu easter egg');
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
ok(A.els['loglist'].children.length === R('logArr.length'), 'log rows rendered');
A.listeners['logclose:click'][0]();
ok(A.els['logov'].hidden === true, 'log closes');
R('for(let i=0;i<70;i++) addLog("✨","测试"+i)');
ok(R('logArr.length') === 60, 'log cap 60');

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

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);