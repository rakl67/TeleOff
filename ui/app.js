'use strict';

const I = {
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 10.5 12 3.5l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/></svg>',
  pulse: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12h4l2.5-6 4 12 2.5-6h6"/></svg>',
  megaphone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l10 5V5L7 10H4Z"/><path d="M20 9.5v5"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
  globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 3.2 3 13.8 0 17M12 3.5c-3 3.2-3 13.8 0 17"/></svg>',
  undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9h9.5a5.5 5.5 0 1 1 0 11H8"/><path d="m8 4.5-4 4.5 4 4"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.6 4.6 5.7v5.5c0 4.6 3.1 8.6 7.4 10.2 4.3-1.6 7.4-5.6 7.4-10.2V5.7L12 2.6Z"/><path d="m8.6 11.9 2.4 2.4 4.5-4.6"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/></svg>',
  power: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 3v8"/><path d="M6.6 7a8 8 0 1 0 10.8 0"/></svg>',
  chevron: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3.5 7.5h6l2 2h9v9.5h-17z"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5.2l3.2 2"/></svg>',
  restart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.4-5.7"/><path d="M20 4v5h-5"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5 2.8 19.5h18.4L12 3.5Z"/><path d="M12 10v4.5"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
  box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4 7v10l8 4 8-4V7l-8-4Z"/><path d="m4 7 8 4 8-4M12 11v10"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2.5 4.5 13.5H11L10 21.5l8.5-11H12l1-8Z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M9 7V4.5h6V7"/><path d="M6.5 7l1 13h9l1-13"/><path d="M10 11v6M14 11v6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/></svg>',
  drive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="6" width="17" height="12" rx="2.5"/><path d="M6.5 15h4"/><circle cx="17" cy="15" r=".9" fill="currentColor"/></svg>',
  diagnostic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="4.5" width="14" height="17" rx="2.5"/><path d="M9 4.5V3.8A1.8 1.8 0 0 1 10.8 2h2.4A1.8 1.8 0 0 1 15 3.8v.7M7.5 13h2.2l1.5-2.7 2.2 5.4 1.5-2.7h1.6"/></svg>',
  rocket: '<svg viewBox="0 0 48 48" fill="none"><defs><linearGradient id="rkGrad" x1="14" y1="6" x2="36" y2="40" gradientUnits="userSpaceOnUse"><stop stop-color="#f0e8ff"/><stop offset=".5" stop-color="#a78bfa"/><stop offset="1" stop-color="#6a4af6"/></linearGradient></defs><path d="M24 4c7.2 4.4 11 11.2 11 19.6 0 5.3-2.1 9.9-5.2 13.2L24 42l-5.8-5.2C15.1 33.5 13 28.9 13 23.6 13 15.2 16.8 8.4 24 4Z" fill="url(#rkGrad)" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/><circle cx="24" cy="20.5" r="4.4" fill="#191037" stroke="#e9ddff" stroke-width="1.7"/><path d="M18.8 33.6 13 39.5l1.4-8.1M29.2 33.6 35 39.5l-1.4-8.1" fill="#7c5cff" stroke="#e9ddff" stroke-opacity=".7" stroke-width="1"/><path d="M24 42.5c-2.4 0-4.3-1.6-4.3-3.6h8.6c0 2-1.9 3.6-4.3 3.6Z" fill="#ffcf8a"/></svg>',
  chip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="6.5" width="11" height="11" rx="2"/><path d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3"/></svg>',
  launch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4.5v15l12-7.5L7 4.5Z"/></svg>',
};
const SEC_ICON = { telemetry: I.pulse, ads: I.megaphone, privacy: I.eye, network: I.globe, memory: I.drive, apps: I.box, builtin: I.trash, optimize: I.bolt, home: I.home, rollback: I.undo, diag: I.diagnostic };

const S = {
  admin: false,
  sections: [],
  items: [],
  byId: new Map(),
  status: {},
  backups: [],
  backupDir: '',
  open: new Set(),
  view: { name: 'home' },
  restore: { created: false, skipped: false, point: null, checked: false },
  points: [],
  pointsLoaded: false,
  running: false,
  silent: false,
  stage: 'Готов к работе',
  stateText: 'ОЖИДАНИЕ',
  log: [],
  startedAt: 0,
  endedAt: 0,
  phaseDone: 0,
  phaseTotal: 1,
  phaseBase: 0,
  phaseWeight: 1,
  firstScanDone: false,
  reverted: [],
  gate: null,
  animKey: '',
  compare: null,
  split: false,
  gpu: { vendor: 'unknown', names: [] },
  bootTime: 0,
  backupAt: new Map(),
  pending: new Map(),
  inlineRun: false,
  update: null,
  updateDismissed: '',
  updating: false,
};

const G = { target: 0, shown: 0, angle: -90, activity: 0, running: false };
const J = { loaded: false, loading: false, cleaning: false, status: 'idle', cats: [], total: 0, freed: 0, progress: 0, doneCount: 0, count: 0, activeId: null };
const JK = { shown: 0, pct: 0, lvl: 0, last: 0 };

const $ = (sel, root = document) => root.querySelector(sel);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad2 = (n) => String(n).padStart(2, '0');
const clock = (d) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
const fmtDate = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; };
const fmtSize = (b) => { b = Number(b) || 0; if (b >= 1073741824) return (b / 1073741824).toFixed(2).replace('.', ',') + ' ГБ'; if (b >= 1048576) return (b / 1048576).toFixed(1).replace('.', ',') + ' МБ'; if (b >= 1024) return Math.round(b / 1024) + ' КБ'; return Math.round(Math.max(0, b)) + ' Б'; };
const fmtSizeShort = (b) => { b = Number(b) || 0; if (b >= 1073741824) return (b / 1073741824).toFixed(1).replace('.', ',') + ' ГБ'; if (b >= 1048576) return Math.round(b / 1048576) + ' МБ'; if (b >= 1024) return Math.round(b / 1024) + ' КБ'; return Math.round(Math.max(0, b)) + ' Б'; };

let engineHandler = () => {};
let lastTilt = null;

window.addEventListener('DOMContentLoaded', init);

async function init() {
  const st = await window.teleoff.init();
  S.admin = st.admin;
  S.sections = st.catalog.sections;
  S.items = st.catalog.items;
  S.byId = new Map(S.items.map((i) => [i.id, i]));
  S.backups = st.backups || [];
  S.backupDir = st.backupDir || '';
  S.gpu = st.gpu || { vendor: 'unknown', names: [] };
  S.bootTime = Date.parse(st.bootTime || '') || 0;
  S.backupAt = new Map(S.backups.map((b) => [b.id, Date.parse(b.appliedAt) || 0]));

  window.teleoff.onEvent((ev) => { try { engineHandler(ev); } catch (e) { console.error(e); } });

  bindGlobalEvents();
  render();
  requestAnimationFrame(gaugeLoop);
  checkForUpdate();
  S.scanPromise = silentScan(snapshotIds()).then(() => { refreshReverted(); ensureInitialBackup(); if (S.view.name === 'home') render(); }).catch(() => {});
}

const STATE_LABEL = { on: 'включено', off: 'уже выключено', absent: 'не найдено в системе' };
const STAGE_SHORT = { telemetry: 'Телеметрия', ads: 'Реклама', privacy: 'Приватность', network: 'Сеть', memory: 'Память и диск', apps: 'Программы', builtin: 'Встроенные программы', optimize: 'Оптимизация' };
const OPT_SEC = 'optimize';
const MEM_SEC = 'memory';
const isTune = (it) => it.section === OPT_SEC || it.section === MEM_SEC;
const mainItems = () => S.items.filter((i) => i.section !== OPT_SEC && i.section !== MEM_SEC);
const optItems = () => S.items.filter(isTune);
const stateLabel = (it, state) => (it && isTune(it)
  ? (state === 'on' ? 'можно улучшить' : (state === 'off' ? 'уже оптимизировано' : STATE_LABEL[state] || state))
  : (STATE_LABEL[state] || state));

function counts(ids) {
  const c = { on: 0, off: 0, absent: 0, unknown: 0, backedUp: 0 };
  const list = ids ? ids.map((id) => S.byId.get(id)).filter(Boolean) : mainItems();
  for (const it of list) {
    const s = S.status[it.id];
    if (!s) { c.unknown++; continue; }
    c[s.state] = (c[s.state] || 0) + 1;
    if (s.backedUp) c.backedUp++;
  }
  return c;
}
const itemsOf = (secId) => S.items.filter((i) => i.section === secId);
const onIds = (list) => list.filter((i) => (S.status[i.id] || {}).state === 'on').map((i) => i.id);
const backedUpIds = (list) => list.filter((i) => (S.status[i.id] || {}).backedUp).map((i) => i.id);

function render() {
  renderAdminPill();
  renderSidebar();
  const v = S.view;
  const key = v.name + ':' + (v.id || '');
  const anim = key !== S.animKey;
  S.animKey = key;
  if (v.name === 'home') renderHome(anim);
  else if (v.name === 'section') renderSection(v.id, anim);
  else if (v.name === 'junk') renderJunk(anim);
  else if (v.name === 'ping') renderPing(anim);
  else if (v.name === 'diag') renderDiag(anim);
  else if (v.name === 'startup') renderStartup(anim);
  else if (v.name === 'hardware') renderHw(anim);
  else renderRollback(anim);
  renderSaveBar();
}

function renderSaveBar() {
  const bar = document.getElementById('saveBar');
  if (!bar) return;
  const n = S.pending ? S.pending.size : 0;
  if (!n) { bar.hidden = true; bar.innerHTML = ''; return; }
  bar.hidden = false;
  bar.innerHTML = `<div class="save-bar-in">
    <div class="save-bar-t"><b>Несохранённые изменения: ${n}</b><span>Пока не нажмёте «Сохранить», Windows ничего не изменит. Закроете TeleOff — настройки не применятся.</span></div>
    <div class="save-bar-btns">
      <button class="btn btn-ghost" data-act="save-cancel" ${S.running ? 'disabled' : ''}>Отменить</button>
      <button class="btn btn-primary save-btn" data-act="save-pending" ${S.running ? 'disabled' : ''}>${I.check}Сохранить</button>
    </div>
  </div>`;
}

function renderAdminPill() {
  const p = $('#adminPill');
  p.className = 'pill pill-admin ' + (S.admin ? 'is-admin' : 'is-user');
  p.textContent = S.admin ? 'права администратора' : 'обычный запуск · нужны права администратора';
}

function renderSidebar() {
  const c = counts();
  let html = '<div class="nav-label">Обзор</div>';
  html += `<button class="nav-item ${S.view.name === 'home' ? 'active' : ''}" data-nav="home"><span class="ico">${I.home}</span>Главная</button>`;
  html += `<button class="nav-item nav-junk ${S.view.name === 'junk' ? 'active' : ''}" data-nav="junk"><span class="ico">${I.trash}</span>Чистка мусора${J.total > 0 ? `<span class="cnt warn">${esc(fmtSizeShort(J.total))}</span>` : ''}</button>`;
  html += `<button class="nav-item ${S.view.name === 'ping' ? 'active' : ''}" data-nav="ping"><span class="ico">${I.pulse}</span>Проверка задержки</button>`;
  html += `<button class="nav-item ${S.view.name === 'diag' ? 'active' : ''}" data-nav="diag"><span class="ico">${I.diagnostic}</span>Диагностика</button>`;
  html += `<button class="nav-item ${S.view.name === 'startup' ? 'active' : ''}" data-nav="startup"><span class="ico">${I.launch}</span>Автозагрузка</button>`;
  html += `<button class="nav-item ${S.view.name === 'hardware' ? 'active' : ''}" data-nav="hardware"><span class="ico">${I.chip}</span>Железо</button>`;
  html += '<div class="nav-label">Разделы</div>';
  for (const sec of S.sections) {
    const k = counts(itemsOf(sec.id).map((i) => i.id));
    const badge = k.on > 0 ? `<span class="cnt">${k.on}</span>` : (k.unknown === itemsOf(sec.id).length ? '' : '<span class="cnt zero">0</span>');
    html += `<button class="nav-item ${S.view.name === 'section' && S.view.id === sec.id ? 'active' : ''}" data-nav="sec:${sec.id}"><span class="ico">${SEC_ICON[sec.id] || I.pulse}</span>${esc(sec.title)}${badge}</button>`;
  }
  html += '<div class="nav-label">Система</div>';
  html += `<button class="nav-item ${S.view.name === 'rollback' ? 'active' : ''}" data-nav="rollback"><span class="ico">${I.undo}</span>Бэкапы и точки${BAK.list.length ? `<span class="cnt warn">${BAK.list.length}</span>` : ''}</button>`;
  html += '<div class="sidebar-spacer"></div>';

  let rc, rt;
  if (S.restore.created) { rc = 'ok'; rt = `<b>Точка восстановления</b><span class="dot"></span>создана${S.restore.point ? ' · ' + esc(S.restore.point.time) : ''}`; }
  else if (S.restore.skipped) { rc = 'warn'; rt = '<b>Точка восстановления</b><span class="dot"></span>продолжаем без неё'; }
  else { rc = ''; rt = '<b>Точка восстановления</b><span class="dot"></span>создастся перед первым изменением'; }
  html += `<div class="side-restore ${rc}">${rt}</div>`;
  $('#sidebar').innerHTML = html;
}

function gaugeSVG() {
  const cx = 240, cy = 250, R = 185;
  let ticks = '', nums = '';
  for (let i = 0; i <= 40; i++) {
    const p = i / 40;
    const a = (-90 + p * 180) * Math.PI / 180;
    const major = i % 4 === 0;
    const r1 = major ? 197 : 201, r2 = 208;
    ticks += `<line class="g-tick${major ? ' major' : ''}" x1="${(cx + r1 * Math.sin(a)).toFixed(1)}" y1="${(cy - r1 * Math.cos(a)).toFixed(1)}" x2="${(cx + r2 * Math.sin(a)).toFixed(1)}" y2="${(cy - r2 * Math.cos(a)).toFixed(1)}"/>`;
    if (major) {
      const rn = 227;
      nums += `<text class="g-num" x="${(cx + rn * Math.sin(a)).toFixed(1)}" y="${(cy - rn * Math.cos(a) + 3.6).toFixed(1)}">${Math.round(p * 100)}</text>`;
    }
  }
  return `<svg class="gauge-svg" viewBox="0 0 480 296" aria-hidden="true">
    <g id="gTicks">${ticks}</g>${nums}
    <path id="gGlow" pathLength="100" stroke-dasharray="0 100" d="M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}"/>
    <path id="gTrack" d="M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}"/>
    <path id="gFill" pathLength="100" stroke-dasharray="0 100" d="M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}"/>
    <g id="gNeedle" transform="rotate(-90 ${cx} ${cy})">
      <path class="needle-body" d="M ${cx - 5} ${cy} L ${cx - 1.7} ${cy - 148} L ${cx} ${cy - 158} L ${cx + 1.7} ${cy - 148} L ${cx + 5} ${cy} Z"/>
      <rect class="needle-core" x="${cx - 0.7}" y="${cy - 142}" width="1.4" height="136" rx=".7" opacity=".5"/>
      <circle class="needle-tip" cx="${cx}" cy="${cy - 152}" r="6"/>
    </g>
    <circle id="hubPulse" class="hub-pulse" cx="${cx}" cy="${cy}" r="13"/>
    <circle class="hub-outer" cx="${cx}" cy="${cy}" r="13"/>
    <circle class="hub-inner" cx="${cx}" cy="${cy}" r="5.5"/>
  </svg>`;
}

function splitCta() {
  if (S.running) {
    return `<div class="go-split running"><button class="btn btn-primary go-init" disabled><span class="spinner"></span>Работаю…</button></div>`;
  }
  const opt = optItems().map((i) => S.status[i.id]).filter(Boolean);
  const full = opt.length === optItems().length && opt.length > 0;
  const left = opt.filter((s) => s.state === 'on').length;
  let optLabel = 'Оптимизация';
  let optAct = 'optimize';
  if (full) {
    if (left > 0) { optLabel = `Начать оптимизацию (${left})`; optAct = 'opt-apply'; }
    else optLabel = 'Всё оптимизировано';
  }
  return `<div class="go-split${S.split ? ' open' : ''}" id="goSplit">
    <button class="btn btn-primary go-init" data-act="split-go" ${S.split ? 'tabindex="-1"' : ''}>Начать<i class="go-arrow">${I.chevron}</i></button>
    <div class="go-pair">
      <button class="btn btn-primary go-half" data-act="scan" ${S.split ? '' : 'tabindex="-1"'}>${I.search}Сканирование</button>
      <button class="btn btn-primary go-half alt" data-act="${optAct}" ${S.split ? '' : 'tabindex="-1"'}>${I.bolt}${esc(optLabel)}</button>
    </div>
  </div>`;
}

function refreshReverted() {
  const ids = (S.backups || []).map((b) => b.id);
  S.reverted = ids.filter((id) => (S.status[id] || {}).state === 'on');
}

function renderHome(anim) {
  const c = counts();
  const total = mainItems().length;
  const scanned = c.unknown < total;

  let statNote = 'скан не запускался';
  if (scanned) statNote = `${total} ${plural(total, 'пункт', 'пункта', 'пунктов')} проверено`;

  const actions = S.running
    ? `<button class="btn btn-primary btn-block" disabled><span class="spinner"></span>Работаю…</button>`
    : `<button class="btn btn-primary btn-block" data-act="disable" ${c.on === 0 && scanned ? 'disabled' : ''}>${I.power}Выключить найденное${c.on ? ` (${c.on})` : ''}</button>
       <button class="btn btn-ghost btn-block" data-nav="rollback">${I.undo}Бэкапы и точки${BAK.list.length ? ` (${BAK.list.length})` : ''}</button>`;

  let gateCls = '', gateIco = I.shield, gateTitle = 'Точка восстановления ещё не создана', gateSub = 'TeleOff попросит создать её перед первым изменением. Откатить можно будет и через сохранённые значения.';
  if (S.restore.created) {
    gateCls = 'ok';
    gateTitle = 'Точка восстановления создана';
    gateSub = S.restore.point ? `${esc(S.restore.point.desc)} · ${esc(S.restore.point.time)}` : 'Систему можно вернуть через «Восстановление системы».';
  } else if (S.restore.skipped) {
    gateCls = 'warn'; gateIco = I.warn;
    gateTitle = 'Продолжаем без точки восстановления';
    gateSub = 'Откат возможен только через сохранённые TeleOff значения.';
  }

  $('#main').innerHTML = `<div class="view${anim ? ' anim' : ''}">
    <div class="page-head">
      <div>
        <div class="page-title">Телеметрия под контролем</div>
        <div class="page-sub">Найду, что Windows собирает о вас, покажу по пунктам и выключу. Перед изменениями — точка восстановления, каждое значение сохраняется для отката.</div>
      </div>
    </div>

    ${S.update && S.update.hasUpdate && S.updateDismissed !== S.update.latest ? updateBannerHtml() : ''}

    ${S.reverted && S.reverted.length ? `<div class="revert-alert glass glass--lite">
      <div class="ra-ico">${I.warn}</div>
      <div class="ra-text"><b>Windows вернула настройки: ${S.reverted.length}</b><span>После обновления Windows снова включила то, что выключал TeleOff.</span></div>
      <button class="btn btn-primary btn-sm" data-act="reapply-reverted" ${S.running ? 'disabled' : ''}>${I.power}Выключить снова</button>
    </div>` : ''}

    <div class="gate-card glass glass--lite ${gateCls}">
      <div class="gate-ico">${gateIco}</div>
      <div class="gate-text"><b>${gateTitle}</b><span>${gateSub}</span></div>
      ${S.restore.created || S.restore.skipped ? '' : `<button class="btn btn-ghost btn-sm" data-act="gate">Создать</button>`}
    </div>

    <div class="home-grid">
      <div class="gauge-card glass tilt">
        <div class="gauge-top">
          <span class="eyebrow">${S.running ? 'Идёт работа' : (S.firstScanDone ? 'Проверка завершена' : 'Поиск и отключение')}</span>
          <span class="timer" id="gTimer">00:00.0</span>
        </div>
        <div class="gauge-wrap">${gaugeSVG()}<canvas id="gSpark" class="g-spark" aria-hidden="true"></canvas></div>
        <div class="readout">
          <div class="pct"><span id="gPctVal">0</span><small>%</small></div>
          <div class="pct-side">
            <div class="state-chip ${S.running ? '' : 'idle'}" id="gChip">${esc(S.stateText)}</div>
            <div class="stage" id="gStage">${esc(S.stage)}</div>
          </div>
        </div>
        <div class="scan-steps">
          <div class="s-head">
            <div class="s-stages" id="gStages">${S.sections.map((sc) => `<span class="s-pill" data-sec="${sc.id}">${esc(STAGE_SHORT[sc.id] || sc.title)}</span>`).join('')}</div>
            <span class="s-count"><b id="gDone">0</b> из <span id="gTot">${total}</span></span>
          </div>
          <div class="s-dots" id="gDots"></div>
        </div>
        <div class="gauge-foot">
          <div class="mini-progress"><i id="gMini"></i></div>
          <span class="foot-note" id="gFoot">${c.on > 0 ? `включено ${c.on}, уже выключено ${c.off}` : (scanned ? 'включённой телеметрии не найдено' : 'нажмите «Начать»')}</span>
        </div>
        ${splitCta()}
      </div>

      <div class="side-col">
        <div class="panel glass tilt">
          <div class="panel-title">Что найдено <span id="scanNote">${esc(statNote)}</span></div>
          <div class="stats">
            <div class="stat hot"><b id="stOn">${scanned ? c.on : '—'}</b><span>включено</span></div>
            <div class="stat good"><b id="stOff">${scanned ? c.off : '—'}</b><span>уже выключено</span></div>
            <div class="stat dim"><b id="stAbs">${scanned ? c.absent : '—'}</b><span>нет в системе</span></div>
            <div class="stat"><b>${S.backups.length}</b><span>изменено TeleOff</span></div>
          </div>
          <div class="action-col">${actions}</div>
        </div>
      </div>
    </div>

    <div class="log-card glass glass--lite">
      <div class="log-head">
        <span class="eyebrow">Журнал</span>
        <span class="eyebrow" id="logCount">${S.log.length ? S.log.length + ' записей' : 'пусто'}</span>
      </div>
      <div class="log-list" id="logList"></div>
    </div>
  </div>`;
  S.tickEls = Array.from(document.querySelectorAll('#gTicks .g-tick'));
  S.lastLit = -1;
  renderLog();
}

function renderSection(secId, anim) {
  const sec = S.sections.find((s) => s.id === secId);
  if (!sec) { S.view = { name: 'home' }; renderHome(true); return; }
  const opt = secId === OPT_SEC || secId === MEM_SEC;
  const builtin = secId === 'builtin';
  const list = itemsOf(secId);
  const c = counts(list.map((i) => i.id));

  const cards = list.map((it) => {
    const st = S.status[it.id];
    const known = !!st;
    const curOn = !!(st && st.state === 'on');
    const pend = builtin ? undefined : S.pending.get(it.id);
    const on = pend !== undefined ? pend : curOn;
    const pending = pend !== undefined && pend !== curOn;
    const backed = !!(st && st.backedUp);
    const verTag = known && st.verified === true ? '<span class="tag verified">подтверждено</span>' : (known && st.verified === false ? '<span class="tag vfail">не подтвердилось</span>' : '');
    const reboot = needsReboot(it, st);
    const open = S.open.has(it.id);
    const canToggle = known && !S.running && !builtin && (curOn || st.state === 'off');
    const titleAttr = !known ? 'Сначала запустите сканирование на главной' : (on ? (opt ? 'Оптимизировать' : 'Выключить') : (backed ? 'Вернуть как было' : 'Включить обратно'));

    let tag = '<span class="tag">не проверено</span>';
    if (known) {
      if (pending) tag = `<span class="tag changed pending">${pend ? (opt ? 'Будет возвращено' : 'Будет включено') : (opt ? 'Будет оптимизировано' : 'Будет выключено')}</span>`;
      else if (curOn) tag = `<span class="tag on">${opt ? 'Можно улучшить' : (builtin ? 'Установлено' : 'Включено')}</span>`;
      else if (backed) tag = `<span class="tag changed">${opt ? 'Оптимизировано TeleOff' : 'Выключено TeleOff'}</span>`;
      else if (st.state === 'off') tag = `<span class="tag off">${opt ? 'Уже оптимизировано' : (builtin ? 'Уже удалено' : 'Уже выключено')}</span>`;
      else tag = '<span class="tag absent">Нет в системе</span>';
    }
    const risk = it.risk === 'caution' ? '<span class="tag caution">может убрать функцию</span>' : '';

    const checks = open && st && st.checks
      ? `<div class="item-details">
           <div class="checks">${st.checks.map((ch) => `<div class="check ${ch.state}"><span class="cd"></span><span class="cl">${esc(ch.label)}</span></div>`).join('')}</div>
         </div>`
      : '';

    return `<div class="item glass glass--lite ${on ? 'is-on' : ''}${pending ? ' is-pending' : ''}">
      <div class="item-row">
        ${builtin ? `<span class="item-appico">${I.trash}</span>` : `<label class="switch" title="${titleAttr}">
          <input type="checkbox" data-toggle="${it.id}" ${on ? 'checked' : ''} ${canToggle ? '' : 'disabled'}>
          <span class="tr"></span>
        </label>`}
        <div class="item-body">
          <div class="item-title">${esc(it.title)}</div>
          <div class="item-what">${esc(it.what)}</div>
          ${it.stops ? `<div class="item-stops"><span>Что изменится:</span>${esc(it.stops)}</div>` : ''}
        </div>
        <div class="item-tags">${risk}${tag}${reboot ? '<span class="tag reboot" title="Изменение заработает после перезагрузки Windows">нужна перезагрузка</span>' : ''}${verTag}</div>
        ${builtin ? `<button class="btn btn-ghost btn-sm del-app" data-del-app="${it.id}" ${(!on || S.running) ? 'disabled' : ''} title="${on ? 'Удалить приложение с компьютера насовсем' : (known ? 'Приложение уже удалено' : 'Сначала запустите сканирование')}">${I.trash}${on ? 'Удалить' : (known ? 'Удалено' : 'Удалить')}</button>` : ''}
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:${open ? '0' : '8px'}">
        <button class="toggle-more ${open ? 'open' : ''}" data-more="${it.id}">${open ? 'Скрыть' : 'Что проверяется'} (${it.checks}) ${I.chevron}</button>
      </div>
      ${checks}
    </div>`;
  }).join('');

  const gpuNames = (S.gpu && S.gpu.names) || [];
  let gpuTag = '';
  if (opt && gpuNames.length) {
    const full = gpuNames.join(', ');
    const short = full.length > 38 ? full.slice(0, 37) + '…' : full;
    gpuTag = `<span class="tag gpu" title="Видеокарта: ${esc(full)}">Видеокарта: ${esc(short)}</span>`;
  }

  $('#main').innerHTML = `<div class="view${anim ? ' anim' : ''}">
    <div class="page-head">
      <div>
        <div class="page-title">${esc(sec.title)}</div>
        <div class="page-sub">${esc(sec.hint)}</div>
        <div class="section-meta">
          <span class="tag on">${opt ? 'можно улучшить' : (builtin ? 'установлено' : 'включено')} ${c.on}</span>
          <span class="tag off">${opt ? 'уже оптимизировано' : (builtin ? 'уже удалено' : 'уже выключено')} ${c.off}</span>
          <span class="tag absent">нет в системе ${c.absent}</span>
          ${c.unknown ? `<span class="tag">не проверено ${c.unknown}</span>` : ''}
          ${gpuTag}
        </div>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary btn-sm" data-act="sec-disable" data-sec="${sec.id}" ${(!c.on || S.running) ? 'disabled' : ''}>${opt ? I.bolt : I.power}${opt ? 'Оптимизировать в разделе' : (builtin ? 'Удалить в разделе' : 'Выключить в разделе')}</button>
        ${builtin ? '' : `<button class="btn btn-ghost btn-sm" data-act="sec-revert" data-sec="${sec.id}" ${(!c.backedUp || S.running) ? 'disabled' : ''}>${I.undo}Вернуть в разделе</button>`}
      </div>
    </div>
    ${secId === MEM_SEC ? memoryPanelHtml() : ''}
    ${secId === OPT_SEC ? powerPanelHtml() : ''}
    ${secId === 'network' ? dnsPanelHtml() : ''}
    <div class="items${anim ? ' anim' : ''}">${cards}</div>
  </div>`;
  if (secId === MEM_SEC) ensureMem();
  if (secId === OPT_SEC) ensurePower();
  if (secId === 'network') ensureDnsPanel();
}

const BAK = { loaded: false, loading: false, list: [], error: '', busy: '' };

function snapshotIds() {
  return S.items.filter((it) => it.section !== 'builtin' && it.id !== 'winsxs_cleanup').map((it) => it.id);
}

function snapshotStates() {
  const states = {};
  for (const id of snapshotIds()) {
    const it = S.byId.get(id);
    if (!it || it.section === 'builtin' || id === 'winsxs_cleanup') continue;
    const st = S.status[id];
    if (!st) continue;
    if (st.state === 'on' || st.state === 'off') states[id] = st.state;
  }
  return states;
}

function sameStates(a, b) {
  const ka = Object.keys(a || {});
  const kb = Object.keys(b || {});
  if (ka.length !== kb.length) return false;
  for (const k of ka) if (a[k] !== b[k]) return false;
  return true;
}

async function loadSnapshots() {
  if (BAK.loading) return;
  BAK.loading = true;
  let res = null;
  try { res = await window.teleoff.listSnapshots(); } catch (e) { res = null; }
  BAK.loading = false;
  BAK.loaded = true;
  if (Array.isArray(res)) { BAK.list = res; BAK.error = ''; }
  else { BAK.error = 'Не удалось загрузить список бэкапов'; }
  if (S.view.name === 'rollback') renderRollback(false);
  renderSidebar();
}

async function ensureInitialBackup() {
  let list = null;
  try { list = await window.teleoff.listSnapshots(); } catch (e) { return; }
  if (!Array.isArray(list)) return;
  BAK.list = list;
  BAK.loaded = true;
  if (list.length) { renderSidebar(); return; }
  const states = snapshotStates();
  if (!Object.keys(states).length) return;
  try {
    const r = await window.teleoff.createSnapshot('До оптимизации', states, true);
    if (r && r.ok) {
      BAK.list = await window.teleoff.listSnapshots();
      renderSidebar();
      if (S.view.name === 'rollback') renderRollback(false);
    }
  } catch (e) { }
}

async function autoSnapshot(name) {
  if (S.scanPromise) { try { await S.scanPromise; } catch (e) { } }
  const states = snapshotStates();
  if (!Object.keys(states).length) return;
  try {
    let list = BAK.loaded ? BAK.list : await window.teleoff.listSnapshots();
    if (!Array.isArray(list)) list = [];
    if (list.length && sameStates(list[0].states || {}, states)) return;
    const r = await window.teleoff.createSnapshot(name, states, true);
    if (r && r.ok && BAK.loaded) await loadSnapshots();
  } catch (e) { }
}

async function createBackupManual() {
  if (S.running || BAK.busy) return;
  if (!(await requireAdmin())) return;
  const states = snapshotStates();
  if (!Object.keys(states).length) { toast('Сначала просканируйте систему'); return; }
  const name = 'Бэкап · ' + fmtDate(new Date().toISOString());
  let r = null;
  try { r = await window.teleoff.createSnapshot(name, states, false); } catch (e) { r = null; }
  if (r && r.ok) { BAK.loaded = true; await loadSnapshots(); toast('Бэкап создан'); }
  else toast('Не удалось создать бэкап');
}

async function exportBackup(id) {
  if (S.running || BAK.busy) return;
  let r = null;
  try { r = await window.teleoff.exportSnapshot(id); } catch (e) { r = { ok: false, error: String(e) }; }
  if (r && r.ok) toast('Бэкап сохранён в файл');
  else if (r && !r.canceled) toast((r && r.error) || 'Не удалось сохранить бэкап');
}

async function importBackup() {
  if (S.running || BAK.busy) return;
  let r = null;
  try { r = await window.teleoff.importSnapshot(); } catch (e) { r = { ok: false, error: String(e) }; }
  if (r && r.ok) { BAK.loaded = true; await loadSnapshots(); toast('Бэкап загружен — нажмите «Применить»'); }
  else if (r && !r.canceled) toast((r && r.error) || 'Не удалось загрузить бэкап');
}

async function deleteBackup(id) {
  if (S.running || BAK.busy) return;
  const snap = (BAK.list || []).find((b) => b.id === id);
  const name = snap ? (snap.name || 'Бэкап') : 'Бэкап';
  const ok = await new Promise((resolve) => {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${I.trash}</div>
      <h2>Удалить бэкап?</h2>
      <p>«${esc(name)}» исчезнет из списка. Настройки компьютера при этом не изменятся.</p>
      <div class="dialog-actions"><button class="btn btn-ghost" data-c="cancel">Отмена</button><button class="btn btn-danger" data-c="ok">Удалить</button></div>
    </div>`, (act) => { resolve(act === 'ok'); return true; });
  });
  if (!ok) return;
  let r = null;
  try { r = await window.teleoff.deleteSnapshot(id); } catch (e) { r = { ok: false }; }
  if (r && r.ok) { await loadSnapshots(); toast('Бэкап удалён'); }
  else toast('Не удалось удалить бэкап');
}

function showRebootPrompt(list) {
  if (!list.length) return;
  openModal(`<div class="dialog glass">
    <div class="dialog-ico">${I.restart}</div>
    <h2>Нужна перезагрузка</h2>
    <p>Часть настроек заработает после перезагрузки Windows: ${list.length} ${plural(list.length, 'пункт', 'пункта', 'пунктов')}. Можно перезагрузить компьютер сейчас или нажать «Позже».</p>
    <div class="dialog-actions"><button class="btn btn-ghost" data-c="later">Позже</button><button class="btn btn-primary" data-c="reboot">${I.restart}Перезагрузить сейчас</button></div>
  </div>`, (act) => {
    if (act === 'reboot') { rebootNow(); return true; }
    if (act === 'later') { toast('Перезагрузите компьютер позже — изменения заработают после перезагрузки'); return true; }
    return true;
  });
}

async function applyBackup(id) {
  if (S.running || BAK.busy) return;
  const snap = (BAK.list || []).find((b) => b.id === id);
  if (!snap) return;
  if (!(await requireAdmin())) return;
  const states = snap.states || {};
  const ids = Object.keys(states).filter((x) => S.byId.has(x) && S.byId.get(x).section !== 'builtin' && x !== 'winsxs_cleanup');
  if (!ids.length) { toast('В бэкапе нет настроек'); return; }
  BAK.busy = id;
  renderRollback(false);
  if (S.scanPromise) { try { await S.scanPromise; } catch (e) { } }
  const applyIds = [], revertIds = [];
  for (const id2 of ids) {
    const it = S.byId.get(id2);
    if (!it || it.section === 'builtin') continue;
    const st = S.status[id2];
    if (!st || st.state === 'absent') continue;
    const curOn = st.state === 'on';
    const wantOn = states[id2] === 'on';
    if (wantOn === curOn) continue;
    if (wantOn) revertIds.push(id2); else applyIds.push(id2);
  }
  if (!applyIds.length && !revertIds.length) {
    BAK.busy = '';
    if (S.view.name === 'rollback') renderRollback(false);
    toast('Настройки уже совпадают с бэкапом');
    return;
  }
  await autoSnapshot('Перед применением бэкапа · ' + fmtDate(new Date().toISOString()));
  const steps = [];
  if (applyIds.length) steps.push({ action: 'apply', ids: applyIds });
  if (revertIds.length) steps.push({ action: 'revert', ids: revertIds });
  await runSequence(steps, { returnView: S.view, toast: (ok) => ok ? 'Бэкап применён' : 'Завершено с ошибками' });
  BAK.busy = '';
  await loadSnapshots();
  render();
  const rebootList = S.items.filter((it) => needsReboot(it, S.status[it.id]));
  if (rebootList.length) showRebootPrompt(rebootList);
}

function renderRollback(anim) {
  if (!BAK.loaded && !BAK.loading) loadSnapshots();
  if (!S.pointsLoaded && !S.pointsLoading) loadPoints();
  const snaps = BAK.list || [];
  const pts = S.points;
  const busy = S.running || !!BAK.busy;
  const bakHtml = snaps.length
    ? snaps.map((b) => {
      const st = b.states || {};
      const total = Object.keys(st).length;
      const offN = Object.keys(st).filter((k) => st[k] === 'off').length;
      const nm = b.name || 'Бэкап';
      const isBusy = BAK.busy === b.id;
      return `<div class="rb-row bk-row">
        <span class="rb-ic">${I.shield}</span>
        <div class="rb-t"><b title="${esc(nm)}">${esc(nm)}</b><span>${esc(fmtDate(b.createdAt))} · выключено: ${offN} из ${total}</span></div>
        ${b.auto ? '<span class="tag">авто</span>' : ''}
        <div class="bk-btns">
          <button class="btn btn-primary btn-sm" data-bk-apply="${esc(b.id)}" ${busy ? 'disabled' : ''}>${isBusy ? '<span class="spinner"></span>Применяю…' : 'Применить'}</button>
          <button class="btn btn-ghost btn-sm" data-bk-export="${esc(b.id)}" ${busy ? 'disabled' : ''} title="Сохранить бэкап в файл, чтобы передать другу">В файл</button>
          <button class="btn btn-ghost btn-sm" data-bk-del="${esc(b.id)}" ${busy ? 'disabled' : ''}>Удалить</button>
        </div>
      </div>`;
    }).join('')
    : `<div class="rb-empty">${I.shield}<span>${BAK.error ? esc(BAK.error) : (BAK.loaded ? 'Бэкапов пока нет. Первый бэкап «До оптимизации» создаётся сам при запуске. Нажмите «Создать бэкап», чтобы сохранить текущие настройки.' : 'Загружаю список…')}</span></div>`;

  const ptsHtml = pts.length
    ? pts.map((p) => {
      const mine = /teleoff/i.test(p.desc || '');
      const title = mine ? 'Перед отключением телеметрии' : (p.desc || 'Точка восстановления');
      return `<div class="rb-pt${mine ? ' mine' : ''}"><span class="rb-dot"></span><div class="rb-t"><b title="${esc(p.desc || '')}">${esc(title)}</b><span>${esc(p.time)}${p.protected ? ' · защищена' : ''}</span></div>${mine ? '<span class="tag changed">TeleOff</span>' : ''}<button class="btn btn-ghost btn-sm" data-delete-point="${p.seq}" ${S.running ? 'disabled' : ''}>Удалить</button></div>`;
    }).join('')
    : `<div class="rb-empty">${I.clock}<span>${S.pointsLoaded ? 'Точек восстановления нет. Их создаёт сама Windows или TeleOff перед изменениями.' : 'Загружаю список…'}</span></div>`;

  $('#main').innerHTML = `<div class="view${anim ? ' anim' : ''}">
    <div class="page-head">
      <div>
        <div class="page-title">Бэкапы и точки</div>
        <div class="page-sub">Бэкап — это снимок настроек TeleOff. Его можно применить в один клик, сохранить в файл и передать другу. Справа — точки восстановления Windows.</div>
      </div>
    </div>
    <div class="rb-grid">
      <section class="panel glass glass--lite rb-card">
        <div class="rb-head">
          <span class="rb-num">1</span>
          <div class="rb-ttl"><b>Бэкапы настроек</b><span>«Применить» включит и выключит пункты так, как записано в бэкапе. «В файл» сохранит бэкап для друга, «Из файла» загрузит чужой бэкап.</span></div>
          <button class="btn btn-ghost btn-sm rb-refresh" data-act="bk-refresh" title="Обновить список бэкапов">${I.restart}Обновить</button>
        </div>
        <div class="rb-list">${bakHtml}</div>
        <div class="rb-foot">
          <button class="btn btn-primary btn-sm" data-act="bk-create" ${busy ? 'disabled' : ''}>${I.shield}Создать бэкап</button>
          <button class="btn btn-ghost btn-sm" data-act="bk-import" ${busy ? 'disabled' : ''}>${I.window}Из файла</button>
        </div>
      </section>
      <section class="panel glass glass--lite rb-card">
        <div class="rb-head">
          <span class="rb-num alt">2</span>
          <div class="rb-ttl"><b>Точки восстановления</b><span>Полный откат Windows на дату точки — даже то, что менял не только TeleOff. Может понадобиться перезагрузка.</span></div>
          <button class="btn btn-ghost btn-sm rb-refresh" data-act="refresh-points" title="Обновить список точек">${I.restart}Обновить</button>
        </div>
        <div class="rb-list">${ptsHtml}</div>
        <div class="rb-foot">
          <button class="btn btn-ghost btn-sm" data-act="create-point">${I.shield}Создать точку</button>
          <button class="btn btn-ghost btn-sm" data-act="open-restore">${I.window}Восстановление системы</button>
        </div>
      </section>
    </div>
    <div class="rb-note">${I.shield}<span>Windows может сама вернуть отключённые настройки после обновлений. Если это случится — откройте TeleOff, просканируйте и выключите нужные пункты снова или примените подходящий бэкап.</span></div>
  </div>`;
}

I.window = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M3.5 9h17"/></svg>';

function updateBannerHtml() {
  const u = S.update;
  return `<div class="revert-alert update-alert glass glass--lite">
    <div class="ra-ico">${I.restart}</div>
    <div class="ra-text"><b>Доступна новая версия TeleOff ${esc(u.latest)}</b><span>Сейчас установлена ${esc(u.current)}. Скачайте обновление — настройки и бэкапы сохранятся.</span></div>
    <button class="btn btn-ghost btn-sm" data-u="later">Позже</button>
    <button class="btn btn-primary btn-sm" data-u="download">${I.restart}Скачать</button>
  </div>`;
}

function updateNotesShort(s) {
  const lines = String(s || '').replace(/\r/g, '').split('\n').map((x) => x.replace(/^[#*\-\s]+/, '').trim()).filter((x) => x && !/^sha-?256/i.test(x));
  const t = lines.slice(0, 3).join(' · ');
  return t.length > 240 ? t.slice(0, 239) + '…' : (t || 'Улучшения и исправления.');
}

function showUpdateModal() {
  const u = S.update;
  if (!u) return;
  openModal(`<div class="dialog glass">
    <div class="dialog-ico">${I.restart}</div>
    <h2>Вышла новая версия TeleOff ${esc(u.latest)}</h2>
    <p>У вас версия ${esc(u.current)}. Новое обновление заменит старый файл, а настройки и точки отката сохранятся.</p>
    <div class="dialog-box">
      <div class="ci"><b>Что нового</b><span>${esc(updateNotesShort(u.notes))}</span></div>
      <div class="ci"><b>Скачать</b><span>TeleOff загрузит новый файл с GitHub и перезапустится сам.</span></div>
    </div>
    <div class="dialog-actions">
      <button class="btn btn-ghost" data-u="later">Позже</button>
      <button class="btn btn-primary" data-u="download">${I.restart}Скачать</button>
    </div>
  </div>`, () => true, { strict: true });
}

function dismissUpdate() {
  const u = S.update;
  if (u) {
    try { localStorage.setItem('teleoff_update_skip', u.latest); } catch (e) { }
    S.updateDismissed = u.latest;
  }
  closeModal();
  if (S.view.name === 'home') render();
}

async function checkForUpdate() {
  let r = null;
  try { r = await window.teleoff.checkUpdate(); } catch (e) { return; }
  if (!r || !r.ok || !r.hasUpdate || !r.downloadUrl) return;
  S.update = r;
  try { S.updateDismissed = localStorage.getItem('teleoff_update_skip') || ''; } catch (e) { S.updateDismissed = ''; }
  if (S.updateDismissed !== r.latest) showUpdateModal();
  if (S.view.name === 'home') render();
}

async function startUpdate() {
  const u = S.update;
  if (!u || !u.downloadUrl || S.updating) return;
  S.updating = true;
  openModal(`<div class="dialog glass">
    <div class="dialog-ico">${I.restart}</div>
    <h2>Скачиваю обновление ${esc(u.latest)}</h2>
    <p>Файл скачается и заменит текущую версию. TeleOff перезапустится сам. Настройки и откаты останутся на месте.</p>
    <div class="dialog-actions"><button class="btn btn-primary" disabled><span class="spinner"></span>Скачиваю…</button></div>
  </div>`, () => true, { strict: true });
  let r = null;
  try { r = await window.teleoff.installUpdate(u.downloadUrl); } catch (e) { r = { ok: false, error: String(e) }; }
  S.updating = false;
  if (r && r.ok) {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${I.check}</div>
      <h2>Обновление скачано</h2>
      <p>TeleOff сейчас закроется и откроется уже новой версии ${esc(u.latest)}. Настройки и откаты сохранены.</p>
    </div>`, () => true, { strict: true });
  } else {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico warn">${I.warn}</div>
      <h2>Не получилось обновить</h2>
      <p>${esc((r && r.error) || 'Не удалось скачать обновление')}</p>
      <p>Можно скачать новую версию вручную со страницы релиза на GitHub.</p>
      <div class="dialog-actions"><button class="btn btn-ghost" data-c="cancel">Закрыть</button></div>
    </div>`, () => true, { strict: true });
  }
}

function junkHeroText() {
  if (J.status === 'scanning') return { cap: 'считаю мусор', eyebrow: 'Идёт поиск мусора' };
  if (J.status === 'cleaning') return { cap: 'уже очищено', eyebrow: 'Идёт очистка' };
  if (J.status === 'done') return { cap: 'освобождено', eyebrow: 'Очистка завершена' };
  return { cap: J.total > 0 ? 'мусора' : 'мусора нет', eyebrow: 'Найдено мусора' };
}

function junkTargetBytes() {
  if (J.status === 'scanning') return J.total;
  if (J.status === 'cleaning' || J.status === 'done') return J.freed;
  return J.total;
}

function junkFillTarget() {
  if (J.status === 'scanning') return Math.max(0, Math.min(1, J.progress || 0));
  if (J.status === 'cleaning') return Math.max(0, Math.min(1, 1 - (J.progress || 0)));
  if (J.status === 'done') return 0;
  return J.total > 0 ? 1 : 0;
}

function paintJunkLiquid() {
  const rect = document.getElementById('junkLiquidRect');
  if (!rect) return;
  const topY = 86, botY = 245;
  const lvl = Math.max(0, Math.min(1, JK.lvl || 0));
  const y = botY - lvl * (botY - topY);
  const h = Math.max(0, botY - y);
  rect.setAttribute('y', y.toFixed(1));
  rect.setAttribute('height', h.toFixed(1));
  const clip = document.getElementById('junkLiquidClipRect');
  if (clip) { clip.setAttribute('y', y.toFixed(1)); clip.setAttribute('height', h.toFixed(1)); }
  const waves = document.getElementById('junkLiquidWaves');
  if (waves) waves.setAttribute('transform', `translate(0 ${y.toFixed(1)})`);
}

function junkTick(now) {
  if (S.view.name !== 'junk') { JK.last = 0; return; }
  const dt = Math.min(0.05, Math.max(0.001, (now - (JK.last || now)) / 1000));
  JK.last = now;
  const target = Math.max(0, Number(junkTargetBytes()) || 0);
  const diff = target - JK.shown;
  if (Math.abs(diff) < Math.max(1, Math.abs(target) * 0.0008)) JK.shown = target;
  else JK.shown += diff * Math.min(1, dt * 5.5);
  const lt = junkFillTarget();
  JK.lvl += (lt - JK.lvl) * Math.min(1, dt * 4.2);
  if (Math.abs(lt - JK.lvl) < 0.001) JK.lvl = lt;
  paintJunkLiquid();
  const pt = Math.max(0, Math.min(1, J.progress || 0));
  JK.pct += (pt - JK.pct) * Math.min(1, dt * 6.5);
  const num = document.getElementById('junkNum'); if (num) num.textContent = fmtSize(JK.shown);
  const pct = document.getElementById('junkPct'); if (pct) pct.textContent = Math.round(Math.max(0, Math.min(1, JK.pct)) * 100) + '%';
}

function junkStageText() {
  if (J.status === 'scanning') return J.count ? `Ищу мусор… этап ${Math.min(J.count, J.cats.length)} из ${J.count}` : 'Ищу мусор…';
  if (J.status === 'cleaning') {
    const c = J.cats.find((x) => x.id === J.activeId);
    return c ? `Чищу: ${c.title}` : 'Готовлюсь к очистке…';
  }
  if (J.status === 'done') return J.freed > 0 ? 'Готово! Мусор убран.' : 'Готово! Мусора не найдено.';
  return J.total > 0 ? 'Нажмите «Очистить мусор» — этапы ниже' : (J.loaded ? 'Мусора не найдено' : 'Нажмите «Сканировать»');
}

function junkOpenNames(c) {
  const open = Array.isArray(c.open) ? c.open : [];
  if (!open.length) return '';
  return open.length > 1 ? `${open[0]} и ещё ${open.length - 1}` : open[0];
}

function junkRowParts(c, idx) {
  const state = c.state || 'idle';
  const bytes = Number(c.bytes) || 0;
  const freed = Number(c.freed) || 0;
  const open = junkOpenNames(c);
  let marker = `<span class="junk-num">${idx}</span>`;
  let size = `<b>${bytes > 0 ? fmtSize(bytes) : '0 Б'}</b><span>${bytes > 0 ? 'найдено' : 'пусто'}</span>`;
  if (state === 'active') {
    marker = '<span class="junk-spin"></span>';
    size = `<b>${fmtSize(bytes)}</b><span>чищу…</span>`;
  } else if (state === 'done') {
    marker = `<span class="junk-check">${I.check}</span>`;
    size = freed > 0 ? `<b class="junk-freed">−${fmtSize(freed)}</b><span>освобождено</span>` : (bytes > 0 ? '<b>0 Б</b><span>занято программами</span>' : '<b>0 Б</b><span>уже пусто</span>');
  } else if (open) {
    marker = `<span class="junk-check dim">${I.lock}</span>`;
    size = state === 'skip' ? `<b>пропущено</b><span>открыто: ${esc(open)}</span>` : `<b>${bytes > 0 ? fmtSize(bytes) : '0 Б'}</b><span>открыто: ${esc(open)}</span>`;
  } else if (state === 'skip') {
    marker = `<span class="junk-check dim">${I.check}</span>`;
    size = '<b>0 Б</b><span>нечего чистить</span>';
  }
  return { marker, size };
}

function junkRowClass(c) {
  const state = c.state || 'idle';
  const open = Array.isArray(c.open) && c.open.length && state !== 'done' && state !== 'active';
  return `junk-row ${state}${open ? ' is-open' : ''}`;
}

function junkRowHtml(c, idx) {
  const p = junkRowParts(c, idx);
  return `<div class="${junkRowClass(c)}" data-junk-id="${esc(c.id)}">
    <span class="junk-marker">${p.marker}</span>
    <div class="junk-info"><b class="junk-t">${esc(c.title)}</b><span class="junk-h">${esc(c.hint || '')}</span></div>
    <div class="junk-size">${p.size}</div>
  </div>`;
}

function setJunkUi() {
  const hero = document.getElementById('junkHero');
  const btn = document.getElementById('junkBtn');
  const re = document.getElementById('junkRescan');
  const scanning = J.status === 'scanning';
  const cleaning = J.status === 'cleaning';
  const lvl = junkFillTarget();
  if (hero) {
    hero.classList.toggle('flying', scanning || cleaning);
    hero.classList.toggle('searching', scanning);
    hero.classList.toggle('cleaning', cleaning);
    hero.classList.toggle('done', J.status === 'done');
    hero.classList.toggle('empty', lvl < 0.005);
  }
  const h = junkHeroText();
  const eb = document.getElementById('junkEyebrow'); if (eb) eb.textContent = h.eyebrow;
  const cap = document.getElementById('junkCap'); if (cap) cap.textContent = h.cap;
  const stage = document.getElementById('junkStage'); if (stage) stage.textContent = junkStageText();
  const cnt = document.getElementById('junkCount'); if (cnt) cnt.textContent = J.count ? `${J.doneCount || 0} из ${J.count}` : 'проверка…';
  if (re) re.disabled = scanning || cleaning;
  if (btn) {
    if (scanning) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>Сканирую…'; }
    else if (cleaning) { btn.disabled = true; btn.innerHTML = '<span class="spinner"></span>Чищу…'; }
    else if (J.status === 'done') { btn.disabled = false; btn.innerHTML = `${I.restart}Сканировать заново`; }
    else if (J.total > 0) { btn.disabled = false; btn.innerHTML = `${I.trash}Очистить мусор (${fmtSize(J.total)})`; }
    else { btn.disabled = true; btn.innerHTML = `${I.trash}Мусора нет`; }
  }
}

function renderJunk(anim) {
  const h = junkHeroText();
  const binY = 245 - Math.max(0, Math.min(1, JK.lvl || 0)) * (245 - 86);
  const rows = J.cats.length
    ? J.cats.map((c, i) => junkRowHtml(c, c.index || i + 1)).join('')
    : `<div class="junk-empty">${J.status === 'scanning' ? '<span class="spinner"></span>Ищу мусор…' : 'Нажмите «Сканировать», чтобы найти мусор.'}</div>`;
  $('#main').innerHTML = `<div class="view${anim ? ' anim' : ''}">
    <div class="page-head">
      <div>
        <div class="page-title">Чистка мусора</div>
        <div class="page-sub">Убираю только мусор: корзину, кэш, временные файлы, журналы лаунчеров и восстанавливаемые кэши программ. Аккаунты, сохранения, документы и загрузки не трогаю. Свежие файлы (моложе суток, а в TEMP — 10 минут) и кэш открытых программ не трогаю: закройте приложение и просканируйте снова.</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" data-act="junk-scan" id="junkRescan">${I.restart}Сканировать</button>
        <button class="btn btn-primary btn-sm" data-act="junk-go" id="junkBtn">${I.trash}Очистить мусор</button>
      </div>
    </div>
    <div class="junk-hero glass${J.status === 'scanning' || J.status === 'cleaning' ? ' flying' : ''}${J.status === 'scanning' ? ' searching' : ''}${J.status === 'cleaning' ? ' cleaning' : ''}${J.status === 'done' ? ' done' : ''}${junkFillTarget() < 0.005 ? ' empty' : ''}" id="junkHero">
      <div class="junk-hero-top">
        <span class="eyebrow" id="junkEyebrow">${esc(h.eyebrow)}</span>
        <div class="junk-pct" id="junkPct">${Math.round(Math.max(0, Math.min(1, JK.pct)) * 100)}%</div>
      </div>
      <div class="junk-bin-wrap">
        <svg class="junk-bin-svg" viewBox="0 0 260 280" aria-hidden="true">
          <defs>
            <clipPath id="junkBinClip"><path d="M70 82 L190 82 L179 229 C177 239 170 245 160 245 L100 245 C90 245 83 239 81 229 Z"/></clipPath>
            <clipPath id="junkLiquidClip"><rect id="junkLiquidClipRect" x="56" y="${binY.toFixed(1)}" width="148" height="${Math.max(0, 245 - binY).toFixed(1)}"/></clipPath>
            <linearGradient id="junkLiquidGrad" x1="0" y1="82" x2="0" y2="248" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#e1d3ff" stop-opacity=".96"/>
              <stop offset=".22" stop-color="#a78bfa"/>
              <stop offset=".62" stop-color="#6a4af6"/>
              <stop offset="1" stop-color="#3b22b8"/>
            </linearGradient>
            <linearGradient id="junkGlassGrad" x1="70" y1="80" x2="190" y2="250" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#ffffff" stop-opacity=".14"/>
              <stop offset=".45" stop-color="#ffffff" stop-opacity=".04"/>
              <stop offset="1" stop-color="#b9a4ff" stop-opacity=".10"/>
            </linearGradient>
            <linearGradient id="junkLidGrad" x1="0" y1="50" x2="0" y2="80" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#efe8ff" stop-opacity=".44"/>
              <stop offset=".5" stop-color="#b9a4ff" stop-opacity=".22"/>
              <stop offset="1" stop-color="#6a4af6" stop-opacity=".28"/>
            </linearGradient>
            <linearGradient id="junkBinStroke" x1="60" y1="48" x2="200" y2="250" gradientUnits="userSpaceOnUse">
              <stop offset="0" stop-color="#ffffff" stop-opacity=".88"/>
              <stop offset=".42" stop-color="#c7b5ff" stop-opacity=".58"/>
              <stop offset="1" stop-color="#7c5cff" stop-opacity=".58"/>
            </linearGradient>
          </defs>
          <ellipse class="junk-bin-shadow" cx="130" cy="258" rx="62" ry="8"/>
          <path class="junk-bin-bodyfill" d="M70 82 L190 82 L179 229 C177 239 170 245 160 245 L100 245 C90 245 83 239 81 229 Z" fill="url(#junkGlassGrad)"/>
          <g clip-path="url(#junkBinClip)">
            <rect id="junkLiquidRect" x="56" y="${binY.toFixed(1)}" width="148" height="${Math.max(0, 245 - binY).toFixed(1)}" fill="url(#junkLiquidGrad)" class="junk-bin-liquid"/>
            <g id="junkLiquidWaves" transform="translate(0 ${binY.toFixed(1)})" class="junk-bin-waves">
              <ellipse class="jw1" cx="130" cy="0" rx="88" ry="10" fill="#c4adff" opacity=".8"/>
              <ellipse class="jw2" cx="130" cy="1" rx="88" ry="9" fill="#7c5cff" opacity=".55"/>
            </g>
            <g clip-path="url(#junkLiquidClip)">
              <g class="junk-bin-bubbles">
                <circle class="jb jb1" cx="104" cy="224" r="5"/>
                <circle class="jb jb2" cx="142" cy="208" r="3.5"/>
                <circle class="jb jb3" cx="160" cy="226" r="4.2"/>
                <circle class="jb jb4" cx="124" cy="180" r="4.8"/>
                <circle class="jb jb5" cx="152" cy="160" r="3"/>
                <circle class="jb jb6" cx="100" cy="140" r="3.8"/>
              </g>
            </g>
            <path class="junk-bin-rib" d="M112 96 L120 224 M130 96 L130 224 M148 96 L140 224"/>
          </g>
          <path class="junk-bin-bodyline" d="M70 82 L190 82 L179 229 C177 239 170 245 160 245 L100 245 C90 245 83 239 81 229 Z" fill="none" stroke="url(#junkBinStroke)" stroke-width="2.2" stroke-linejoin="round"/>
          <path class="junk-bin-shine" d="M82 96 L88 220 C88 228 92 233 98 236" fill="none" stroke="rgba(255,255,255,.38)" stroke-width="3" stroke-linecap="round"/>
          <path class="junk-bin-shine thin" d="M174 100 L166 216" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="2" stroke-linecap="round"/>
          <path d="M104 48 C104 37 156 37 156 48" fill="none" stroke="url(#junkBinStroke)" stroke-width="5" stroke-linecap="round"/>
          <path d="M108 47 C108 40 152 40 152 47" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.4" stroke-linecap="round"/>
          <rect x="56" y="54" width="148" height="24" rx="12" fill="url(#junkLidGrad)" stroke="url(#junkBinStroke)" stroke-width="2"/>
          <path d="M68 61 C92 57 168 57 192 61" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
        </svg>
        <div class="junk-bin-readout">
          <b id="junkNum">${esc(fmtSize(JK.shown))}</b>
          <span id="junkCap">${esc(h.cap)}</span>
        </div>
      </div>
      <div class="junk-stage" id="junkStage">${esc(junkStageText())}</div>
    </div>
    <div class="junk-panel glass glass--lite">
      <div class="junk-list-head">
        <div><b>Этапы очистки</b><span id="junkCount">${J.count ? `${J.doneCount || 0} из ${J.count}` : 'проверка…'}</span></div>
        <span class="junk-safe">${I.shield}Безопасно: аккаунты и данные на месте</span>
      </div>
      <div class="junk-list" id="junkList">${rows}</div>
    </div>
  </div>`;
  setJunkUi();
  paintJunkLiquid();
}

function junkAppendRow(c) {
  const list = document.getElementById('junkList');
  if (!list) return;
  const empty = list.querySelector('.junk-empty');
  if (empty) empty.remove();
  list.insertAdjacentHTML('beforeend', junkRowHtml(c, c.index || J.cats.length));
}

function junkUpdateRow(id) {
  const c = J.cats.find((x) => x.id === id);
  if (!c) return;
  const rows = document.querySelectorAll('#junkList .junk-row');
  let row = null;
  for (const r of rows) { if (r.dataset.junkId === id) { row = r; break; } }
  if (!row) return;
  row.className = junkRowClass(c);
  const p = junkRowParts(c, c.index || 1);
  const marker = row.querySelector('.junk-marker'); if (marker) marker.innerHTML = p.marker;
  const size = row.querySelector('.junk-size'); if (size) size.innerHTML = p.size;
}

function handleJunkCleanEvent(ev) {
  if (ev.t === 'junk-start') {
    const c = J.cats.find((x) => x.id === ev.id);
    if (c) c.state = 'active';
    J.activeId = ev.id;
    J.count = ev.count || J.count;
    J.doneCount = Math.max(0, (ev.index || 1) - 1);
    J.progress = Math.min(1, (J.doneCount + 0.35) / Math.max(1, J.count));
    junkUpdateRow(ev.id);
    setJunkUi();
  } else if (ev.t === 'junk-done') {
    const c = J.cats.find((x) => x.id === ev.id);
    if (c) {
      if (ev.skip) {
        c.state = 'skip';
        c.freed = 0;
        c.open = Array.isArray(ev.open) ? ev.open : [];
      } else {
        c.state = (ev.freed > 0 || ev.before > 0) ? 'done' : 'skip';
        c.freed = ev.freed || 0;
        c.open = [];
      }
    }
    J.doneCount = ev.index || (J.doneCount + 1);
    J.count = ev.count || J.count;
    J.progress = Math.min(1, J.doneCount / Math.max(1, J.count));
    J.freed = ev.totalFreed != null ? ev.totalFreed : J.freed + (ev.freed || 0);
    if (J.activeId === ev.id) J.activeId = null;
    junkUpdateRow(ev.id);
    setJunkUi();
  }
}

async function loadJunk(force) {
  if (J.loading || J.cleaning) return;
  J.loading = true; J.status = 'scanning'; J.cats = []; J.total = 0; J.freed = 0; J.progress = 0; J.doneCount = 0; J.count = 0; J.activeId = null; J.loaded = true; JK.shown = 0; JK.pct = 0; JK.lvl = 0; JK.last = 0;
  S.running = true;
  render();
  engineHandler = (ev) => {
    if (ev.t === 'junk-cat') {
      const c = { id: ev.id, title: ev.title, hint: ev.hint, bytes: ev.bytes, state: 'idle', freed: 0, open: Array.isArray(ev.open) ? ev.open : [], index: ev.index, count: ev.count };
      J.cats.push(c);
      J.total = ev.total || 0; J.count = ev.count || J.cats.length;
      J.progress = J.count ? Math.min(1, ev.index / J.count) : 0;
      if (S.view.name === 'junk') { junkAppendRow(c); setJunkUi(); }
    }
  };
  let res;
  try { res = await window.teleoff.run({ action: 'junk-scan' }); } catch (e) { res = { ok: false, error: String(e), events: [] }; }
  const r = ((res && res.events) || []).find((e) => e.t === 'result');
  engineHandler = () => {};
  S.running = false; J.loading = false;
  if (res && res.ok && r && r.ok) {
    const list = r.categories || [];
    J.cats = list.map((x, i) => ({ id: x.id, title: x.title, hint: x.hint, bytes: x.bytes, state: 'idle', freed: 0, open: Array.isArray(x.open) ? x.open : [], index: i + 1, count: list.length }));
    J.total = r.total || 0; J.count = list.length; J.progress = 1; J.doneCount = 0; J.status = 'idle';
  } else {
    J.status = 'idle'; J.total = 0; J.count = 0; J.progress = 0;
    toast((r && r.message) || (res && res.error) || 'Не удалось проверить мусор');
  }
  render();
}

function confirmJunk() {
  const blocked = J.cats.filter((c) => Array.isArray(c.open) && c.open.length);
  const lockedBytes = blocked.reduce((a, c) => a + (Number(c.bytes) || 0), 0);
  const willFree = Math.max(0, J.total - lockedBytes);
  const blockedHtml = blocked.length
    ? `<div class="ci"><b>Открытые программы не трогаю</b><span>${esc(blocked.map((c) => `${c.title} (${c.open.join(', ')})`).join('; '))}. Закройте их и нажмите «Сканировать» снова, чтобы очистить и этот кэш.</span></div>`
    : '';
  return new Promise((resolve) => {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${I.trash}</div>
      <h2>Очистить мусор?</h2>
      <p>TeleOff удалит только мусор: корзину, временные файлы, кэш браузеров, Discord, лаунчеров и приложений, кэши Microsoft Store и восстанавливаемые кэши разработки. Аккаунты, сохранения, документы и загрузки останутся на месте. Свежие файлы (моложе суток) и кэш открытых программ не трогаю.</p>
      <div class="dialog-box confirm-list">
        <div class="ci"><b>Можно освободить сейчас: ${fmtSize(willFree)}</b><span>Корзина очистится полностью — удалённые из неё файлы восстановить будет нельзя.</span></div>
        ${blockedHtml}
      </div>
      <div class="dialog-actions">
        <button class="btn btn-ghost" data-c="cancel">Отмена</button>
        <button class="btn btn-primary" data-c="ok">${I.trash}Очистить</button>
      </div>
    </div>`, (act) => { resolve(act === 'ok'); return true; }, { strict: true });
  });
}

async function cleanJunk() {
  if (J.cleaning || J.loading || S.running) return;
  if (!(await requireAdmin())) return;
  if (!J.cats.length) { await loadJunk(true); return; }
  if (!J.total) { toast('Мусора не найдено'); return; }
  if (!(await confirmJunk())) return;
  J.cleaning = true; J.status = 'cleaning'; J.freed = 0; J.progress = 0; J.doneCount = 0; J.activeId = null; J.count = J.cats.length; JK.shown = 0; JK.pct = 0; JK.last = 0;
  for (const c of J.cats) { c.state = 'idle'; c.freed = 0; }
  S.running = true;
  render();
  engineHandler = (ev) => handleJunkCleanEvent(ev);
  let res;
  try { res = await window.teleoff.run({ action: 'junk-clean' }); } catch (e) { res = { ok: false, error: String(e), events: [] }; }
  const r = ((res && res.events) || []).find((e) => e.t === 'result');
  engineHandler = () => {};
  S.running = false; J.cleaning = false; J.activeId = null;
  if (res && res.ok && r && r.ok) {
    J.status = 'done'; J.progress = 1; J.freed = r.freed || J.freed; J.total = 0; J.doneCount = J.count;
    for (const c of J.cats) if (c.state === 'idle' || c.state === 'active') c.state = 'skip';
    render();
    toast(r.message || `Освобождено ${fmtSize(J.freed)}`);
  } else {
    J.status = 'idle';
    render();
    toast((r && r.message) || (res && res.error) || 'Не удалось очистить мусор');
  }
}

function plural(n, one, few, many) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return few;
  return many;
}

function renderLog() {
  const box = $('#logList');
  if (!box) return;
  if (!S.log.length) {
    box.innerHTML = '<div class="log-empty">Пока пусто. Нажмите «Начать» → «Сканирование» или «Оптимизация» — здесь по шагам появится всё, что проверяю и меняю.</div>';
    return;
  }
  const last = S.log.slice(-300);
  box.innerHTML = last.map((l) => `<div class="log-line ${l.kind || ''}"><span class="t">${l.time}</span><span class="m">${esc(l.text)}</span></div>`).join('');
  box.scrollTop = box.scrollHeight;
  const cnt = $('#logCount');
  if (cnt) cnt.textContent = S.log.length + ' ' + plural(S.log.length, 'запись', 'записи', 'записей');
}

function pushLog(text, kind = '') {
  S.log.push({ time: clock(new Date()), text, kind });
  if (S.log.length > 600) S.log.splice(0, S.log.length - 600);
  if (S.view.name === 'home' && !S.silent) renderLog();
}

function gaugeLoop(now) {
  if (document.hidden || window.__teleoffPaused) { setTimeout(function(){ requestAnimationFrame(gaugeLoop); }, 500); return; }
  const dtSec = Math.min(0.05, Math.max(0.001, (now - (G.prev || now)) / 1000));
  G.prev = now;
  let d = (G.target - G.shown) * 0.085;
  const cap = 0.8 * dtSec;
  if (d > cap) d = cap; else if (d < -cap) d = -cap;
  G.shown += d;
  if (Math.abs(G.target - G.shown) < 0.0004) G.shown = G.target;

  G.activity += ((G.running ? 1 : 0) - G.activity) * 0.04;
  const idle = 1 - G.activity;
  const breathe = idle * (Math.sin(now * 0.00105) * 1.8 + Math.sin(now * 0.00063 + 1.4) * 0.9);
  const targetA = -90 + G.shown * 180 + breathe;
  const wob = G.activity * (Math.sin(now * 0.0062) * 2.6 + Math.sin(now * 0.0151) * 1.1);
  const pump = G.activity * Math.sin(now * 0.0052) * 2.2;
  G.angle += ((targetA + wob + pump) - G.angle) * 0.1;

  const p = Math.max(0, Math.min(1, G.shown));
  const fill = document.getElementById('gFill');
  if (fill) {
    fill.setAttribute('stroke-dasharray', `${(p * 100).toFixed(2)} 100`);
    fill.style.opacity = p < 0.003 ? '0' : '1';
  }
  const glow = document.getElementById('gGlow');
  if (glow) {
    glow.setAttribute('stroke-dasharray', `${(p * 100).toFixed(2)} 100`);
    glow.style.opacity = p < 0.003 ? '0' : '0.6';
  }
  if (S.tickEls && S.tickEls.length) {
    const lit = p < 0.001 ? -1 : Math.round(p * 40);
    if (lit !== S.lastLit) {
      S.lastLit = lit;
      for (let i = 0; i < S.tickEls.length; i++) S.tickEls[i].classList.toggle('lit', i <= lit);
    }
  }
  const pulse = document.getElementById('hubPulse');
  if (pulse) {
    const ph = (now * 0.00115) % 1;
    const act = Math.max(G.activity, idle * 0.34);
    pulse.setAttribute('r', (13 + ph * 22).toFixed(1));
    pulse.style.opacity = act > 0.02 ? ((1 - ph) * 0.55 * act).toFixed(3) : '0';
  }
  const needle = document.getElementById('gNeedle');
  if (needle) needle.setAttribute('transform', `rotate(${G.angle.toFixed(2)} 240 250)`);
  const pct = document.getElementById('gPctVal');
  if (pct) pct.textContent = String(Math.round(Math.max(0, Math.min(1, G.shown)) * 100));
  const mini = document.getElementById('gMini');
  if (mini) mini.style.width = (Math.max(0, Math.min(1, G.shown)) * 100).toFixed(1) + '%';

  const chip = document.getElementById('gChip');
  if (chip) { chip.textContent = S.stateText; chip.className = 'state-chip' + (S.running ? '' : ' idle'); }
  const stage = document.getElementById('gStage');
  if (stage && stage.dataset.v !== S.stage) { stage.dataset.v = S.stage; stage.textContent = S.stage; }
  const foot = document.getElementById('gFoot');
  if (foot) {
    const c = counts();
    foot.textContent = c.on > 0 ? `включено ${c.on}, уже выключено ${c.off}` : (c.unknown === mainItems().length ? 'нажмите «Начать»' : 'включённой телеметрии не найдено');
  }
  const stOn = document.getElementById('stOn');
  if (stOn) {
    const c = counts();
    const scanned = c.unknown < mainItems().length;
    stOn.textContent = scanned ? c.on : '—';
    const o = document.getElementById('stOff'); if (o) o.textContent = scanned ? c.off : '—';
    const a = document.getElementById('stAbs'); if (a) a.textContent = scanned ? c.absent : '—';
  }
  const tm = document.getElementById('gTimer');
  if (tm) {
    const end = S.running ? now : S.endedAt;
    const ms = S.startedAt ? Math.max(0, end - S.startedAt) : 0;
    tm.textContent = `${pad2(Math.floor(ms / 60000))}:${pad2(Math.floor(ms / 1000) % 60)}.${Math.floor((ms % 1000) / 100)}`;
  }
  syncScanUi();
  junkTick(now);
  drawGaugeSparks(now);
  requestAnimationFrame(gaugeLoop);
}

function setProgress(p) { G.target = Math.max(0, Math.min(1, p)); }

function syncScanUi() {
  const dots = document.getElementById('gDots');
  if (!dots) return;
  const cur = S.cur;
  const ids = cur ? cur.ids : S.items.map((it) => it.id);
  const key = ids.join('|');
  if (dots.dataset.k !== key) {
    dots.dataset.k = key;
    dots.innerHTML = ids.map(() => '<i></i>').join('');
  }
  const kids = dots.children;
  const total = ids.length;
  let doneN = 0;
  for (let i = 0; i < kids.length && i < total; i++) {
    const id = ids[i];
    let cls = '';
    const st = cur && cur.done[id] ? cur.states[id] : (!cur && S.status[id] ? S.status[id].state : null);
    if (st) {
      doneN++;
      cls = st === 'on' ? 'on' : (st === 'off' ? 'off' : (st === 'absent' ? 'absent' : (st === 'bad' ? 'bad' : 'ok')));
    } else if (cur && !cur.finished && cur.curId === id) {
      cls = 'cur';
    }
    if (kids[i].className !== cls) kids[i].className = cls;
  }
  const tot = document.getElementById('gTot');
  if (tot && tot.textContent !== String(total)) tot.textContent = String(total);
  const doneEl = document.getElementById('gDone');
  if (doneEl && doneEl.textContent !== String(doneN)) doneEl.textContent = String(doneN);
  const wrap = document.getElementById('gStages');
  if (wrap) {
    const pills = wrap.children;
    for (let i = 0; i < pills.length; i++) {
      const sec = pills[i].dataset.sec;
      let cls = 's-pill';
      if (cur) {
        if (!cur.order.includes(sec)) cls += ' skip';
        else cls += ' ' + (cur.stages[sec] || 'todo');
      }
      if (pills[i].className !== cls) pills[i].className = cls;
    }
  }
}

const SPK = { last: 0, acc: 0, parts: [], burstDone: false };

function gaugeHeadXY(p) {
  const a = (-90 + p * 180) * Math.PI / 180;
  return { x: 240 + 185 * Math.sin(a), y: 250 - 185 * Math.cos(a), a };
}

function mkSpark(x, y, ang, k) {
  const sp = (12 + Math.random() * 34) * k;
  const c = Math.random() < 0.45 ? '233,213,255' : (Math.random() < 0.5 ? '167,139,250' : '124,92,255');
  return {
    x: x + (Math.random() - 0.5) * 4,
    y: y + (Math.random() - 0.5) * 4,
    vx: -Math.cos(ang) * sp + (Math.random() - 0.5) * 26,
    vy: -Math.sin(ang) * sp * 0.7 - 6 - Math.random() * 20,
    life: 0.4 + Math.random() * 0.5,
    r: 0.7 + Math.random() * 1.3,
    c,
  };
}

function drawGaugeSparks(now) {
  const cv = document.getElementById('gSpark');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const cw = cv.clientWidth || 388, ch = cv.clientHeight || 240;
  const pw = Math.round(cw * dpr), ph = Math.round(ch * dpr);
  if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  const dt = Math.min(0.05, Math.max(0.001, (now - (SPK.last || now)) / 1000));
  SPK.last = now;

  const scale = cw / 480;
  const p = Math.max(0, Math.min(1, G.shown));
  const hd = gaugeHeadXY(p);
  const hx = hd.x * scale, hy = hd.y * scale;

  if (G.activity > 0.05 && p > 0.004) {
    SPK.acc += 15 * dt;
    while (SPK.acc >= 1 && SPK.parts.length < 16) { SPK.acc -= 1; SPK.parts.push(mkSpark(hx, hy, hd.a, 1)); }
  }
  SPK.acc = Math.min(SPK.acc, 1);

  if (G.burstAt && !SPK.burstDone) {
    SPK.burstDone = true;
    for (let i = 0; i < 34; i++) SPK.parts.push(mkSpark(hx, hy, hd.a, 1.7));
  }

  if (!SPK.parts.length) {
    if (cv.dataset.dirty !== '0') { ctx.clearRect(0, 0, cw, ch); cv.dataset.dirty = '0'; }
    return;
  }
  cv.dataset.dirty = '1';
  ctx.clearRect(0, 0, cw, ch);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = SPK.parts.length - 1; i >= 0; i--) {
    const q = SPK.parts[i];
    q.life -= dt;
    if (q.life <= 0) { SPK.parts.splice(i, 1); continue; }
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += 26 * dt;
    q.vx *= 0.98;
    const a = Math.min(1, q.life / 0.4);
    ctx.fillStyle = `rgba(${q.c},${(a * 0.85).toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(q.x, q.y, q.r * (0.5 + 0.5 * a), 0, 6.2832);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}

function burstGauge() {
  G.burstAt = performance.now();
  SPK.burstDone = false;
  const svg = document.querySelector('.gauge-svg');
  const card = document.querySelector('.gauge-card');
  if (!svg || !card) return;
  svg.classList.add('done');
  card.classList.add('done');
  setTimeout(() => { svg.classList.remove('done'); card.classList.remove('done'); }, 1000);
}

function settleGauge(maxMs = 2200) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const tick = (now) => {
      if (Math.abs(1 - G.shown) < 0.005 || now - t0 > maxMs) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}
function bump(doneInc) {
  S.phaseDone += doneInc;
  setProgress(S.phaseBase + S.phaseWeight * Math.min(1, S.phaseDone / Math.max(1, S.phaseTotal)));
}

function estimate(items, mode) {
  let n = 0;
  for (const it of items) {
    if (mode === 'apply') n += it.checks * 1.8 + 1;
    else if (mode === 'scan') n += 1;
    else if (mode === 'revert') {
      const b = S.backups.find((x) => x.id === it.id);
      n += ((b ? b.entries : 1) * 1.6) + 1;
    }
  }
  return Math.max(1, n);
}

async function runSequence(steps, opts = {}) {
  if (S.running) return;
  const returnView = opts.returnView || S.view;
  const inline = !!(opts.returnView && opts.returnView.name !== 'home');
  const t0 = performance.now();
  S.running = true;
  S.inlineRun = inline;
  S.silent = false;
  S.log = [];
  G.burstAt = 0;
  S.cur = null;
  const beforeSnap = snapCounts();
  if (inline) {
    S.stateText = 'РАБОТАЮ';
    render();
  } else {
    S.startedAt = t0;
    S.endedAt = 0;
    G.shown = 0; G.target = 0; G.angle = -90; G.running = true; G.activity = 1;
    S.stateText = 'РАБОТАЮ';
    S.stage = 'Запускаю проверку…';
    S.view = { name: 'home' };
    render();
  }

  let phases = [];
  for (let i = 0; i < steps.length; i++) {
    const st = typeof steps[i] === 'function' ? steps[i]() : steps[i];
    if (!st) continue;
    phases.push(st);
  }
  const rawW = phases.map((p) => p.action === 'scan' ? 0.32 : (p.action === 'apply' ? 0.68 : 0.5));
  const sumW = rawW.reduce((a, b) => a + b, 0) || 1;
  let base = 0;
  let ok = true;

  for (let i = 0; i < phases.length; i++) {
    const st = phases[i];
    const w = rawW[i] / sumW;
    const items = st.ids ? st.ids.map((id) => S.byId.get(id)).filter(Boolean) : S.items;
    const secOrder = S.sections.map((x) => x.id).filter((sid) => items.some((it) => it.section === sid));
    S.cur = { ids: items.map((it) => it.id), done: {}, states: {}, stages: {}, order: secOrder, curId: null, finished: false, action: st.action };
    S.phaseBase = base; S.phaseWeight = w; S.phaseDone = 0; S.phaseTotal = estimate(items, st.action);
    setProgress(base);
    engineHandler = (ev) => handleEvent(ev, st);
    const res = await window.teleoff.run(st);
    if (!res.ok && res.error) {
      ok = false;
      pushLog('Ошибка: ' + res.error, 'err');
      break;
    }
    base += w;
    setProgress(base);
  }

  const changed = phases.filter((p) => p.action === 'apply' || p.action === 'revert');
  S.compare = null;
  if (ok && changed.length) {
    const lastP = changed[changed.length - 1];
    const ids = lastP.ids ? lastP.ids.slice() : S.items.map((i) => i.id);
    if (!inline) S.stage = 'Проверяю результат…';
    S.phaseBase = 0.96; S.phaseWeight = 0.04; S.phaseDone = 0; S.phaseTotal = 1;
    const verify = await verifyAfter(lastP.action, ids);
    S.compare = { action: lastP.action, before: beforeSnap, after: snapCounts(), verify, opt: lastP.ids ? lastP.ids.every((id) => { const it = S.byId.get(id); return it && isTune(it); }) : false };
    const total = verify.total || ids.length;
    if (verify.fail.length) pushLog(`Проверка: подтверждено ${verify.ok} из ${total}, не подтвердилось ${verify.fail.length}`, 'warn');
    else pushLog(`Проверка подтвердила изменения: ${verify.ok} из ${total}`, 'ok');
  }

  if (S.cur) {
    for (const k of S.cur.order) if (S.cur.stages[k] !== 'done') S.cur.stages[k] = 'done';
    S.cur.finished = true;
    S.cur.curId = null;
  }
  if (!inline) {
    setProgress(1);
    G.target = 1;
    S.stage = ok ? 'Завершаю…' : 'Останавливаюсь…';
    await settleGauge();
  }
  const dur = ((performance.now() - t0) / 1000).toFixed(1);
  S.running = false;
  S.inlineRun = false;
  if (!inline) {
    G.running = false;
    S.endedAt = performance.now();
    S.stateText = ok ? 'ГОТОВО' : 'ОСТАНОВЛЕНО';
    S.stage = ok ? `Работа завершена за ${dur} с` : 'Есть ошибки — смотрите журнал';
  }
  pushLog(ok ? `Готово за ${dur} с` : `Остановлено с ошибкой за ${dur} с`, ok ? 'ok' : 'err');

  if (phases.some((p) => p.action === 'apply' || p.action === 'revert')) {
    await refreshBackups();
  }
  refreshReverted();
  S.firstScanDone = true;
  if (!inline) S.view = returnView && returnView.name !== 'home' ? returnView : { name: 'home' };
  render();
  if (!inline && ok) burstGauge();
  if (opts.toast) toast(opts.toast(ok));
  if (opts.summary && ok && S.compare && !inline) showSummary(S.compare);
}

function snapCounts() {
  const c = { reg: 0, service: 0, task: 0 };
  for (const it of S.items) {
    const st = S.status[it.id];
    if (!st || !st.checks) continue;
    for (const ch of st.checks) if (ch.state === 'on' && c[ch.type] !== undefined) c[ch.type]++;
  }
  return c;
}

async function verifyAfter(action, ids) {
  const known = new Set(ids.filter((id) => S.byId.has(id)));
  const m = { ok: ids.length - known.size, fail: [], total: ids.length };
  const want = known;
  try {
    engineHandler = (ev) => {
      if (ev.t !== 'item') return;
      const prev = S.status[ev.id];
      const verified = want.has(ev.id) ? (action === 'apply' ? ev.state === 'off' : !ev.backedUp) : (prev ? prev.verified : undefined);
      S.status[ev.id] = { state: ev.state, checks: ev.checks, backedUp: ev.backedUp, verified };
      if (want.has(ev.id)) { if (verified) m.ok++; else m.fail.push(ev.id); }
    };
    const res = await window.teleoff.run({ action: 'scan' });
    if (!res.ok && res.error) throw new Error(res.error);
  } catch {
    m.fail = ids.slice();
  }
  engineHandler = () => {};
  return m;
}

async function silentScan(ids) {
  S.silent = true;
  try {
    const res = await window.teleoff.run(ids ? { action: 'scan', ids } : { action: 'scan' });
    const evs = (res && res.events) || [];
    for (const ev of evs) {
      if (ev && ev.t === 'item') {
        const prev = S.status[ev.id];
        S.status[ev.id] = { state: ev.state, checks: ev.checks, backedUp: ev.backedUp, verified: prev ? prev.verified : undefined };
      }
    }
  } finally { S.silent = false; engineHandler = () => {}; }
}

async function refreshBackups() {
  try {
    S.backups = await window.teleoff.listBackups();
    S.backupAt = new Map(S.backups.map((b) => [b.id, Date.parse(b.appliedAt) || 0]));
  } catch {  }
}

function needsReboot(it, st) {
  if (!it || !it.reboot || !st || !st.backedUp) return false;
  const at = S.backupAt.get(it.id) || 0;
  return !S.bootTime || !at || at > S.bootTime;
}

function handleEvent(ev, phase) {
  switch (ev.t) {
    case 'item-start':
      if (S.cur) {
        const it0 = S.byId.get(ev.id);
        const sec0 = it0 ? it0.section : null;
        if (sec0) {
          for (const k in S.cur.stages) if (S.cur.stages[k] === 'active' && k !== sec0) S.cur.stages[k] = 'done';
          S.cur.stages[sec0] = 'active';
          S.cur.curId = ev.id;
        }
      }
      if (!S.silent) {
        const itS = S.byId.get(ev.id);
        const optIt = itS && isTune(itS);
        if (phase.action === 'scan') S.stage = `Проверяю: ${ev.title}`;
        else if (phase.action === 'apply') S.stage = `${optIt ? 'Применяю' : 'Выключаю'}: ${ev.title}`;
        else S.stage = `Возвращаю: ${ev.title}`;
      }
      break;
    case 'check':
      if (!S.silent) S.stage = `${ev.label}`;
      break;
    case 'item': {
      S.status[ev.id] = { state: ev.state, checks: ev.checks, backedUp: ev.backedUp };
      if (S.cur) { S.cur.done[ev.id] = true; S.cur.states[ev.id] = ev.state; }
      bump(1);
      if (!S.silent) {
        const kind = ev.state === 'on' ? 'warn' : (ev.state === 'off' ? 'ok' : '');
        const it = S.byId.get(ev.id);
        pushLog(`${stateLabel(it, ev.state)} — ${it ? it.title : ev.id}`, kind);
      }
      if (S.phaseDone >= S.phaseTotal) setProgress(S.phaseBase + S.phaseWeight);
      break;
    }
    case 'scan-done':
      if (!S.silent) pushLog(`Проверка завершена за ${(ev.ms / 1000).toFixed(1)} с`, 'ok');
      S.firstScanDone = true;
      break;
    case 'step':
      bump(1);
      if (!S.silent) {
        pushLog(ev.text, ev.ok === false ? 'err' : '');
        S.stage = ev.text;
      }
      break;
    case 'item-done':
      if (S.cur) { S.cur.done[ev.id] = true; S.cur.states[ev.id] = ev.failed > 0 ? 'bad' : 'ok'; }
      bump(1);
      if (phase && !S.silent) {
        const it = S.byId.get(ev.id);
        const title = it ? it.title : ev.id;
        if (phase.action === 'apply') {
          if (ev.changed > 0) {
            const prev = S.status[ev.id] || { checks: [] };
            const isBuiltin = it && it.section === 'builtin';
            S.status[ev.id] = { state: 'off', backedUp: !isBuiltin, checks: (prev.checks || []).map((c) => ({ ...c, state: 'off' })) };
            pushLog(`${it && isTune(it) ? 'оптимизировано' : (isBuiltin ? 'удалено' : 'выключено')}: ${title} (${ev.changed} ${plural(ev.changed, 'значение', 'значения', 'значений')})`, 'ok');
          } else if (ev.failed > 0) {
            pushLog(`не всё получилось: ${title}`, 'err');
          }
        } else if (phase.action === 'revert') {
          if (ev.changed > 0) {
            const prev = S.status[ev.id];
            S.status[ev.id] = { state: 'on', backedUp: false, checks: prev ? prev.checks : [] };
            pushLog(`возвращено: ${title} (${ev.changed} ${plural(ev.changed, 'значение', 'значения', 'значений')})`, 'ok');
          }
        }
        if (S.inlineRun) render();
      }
      break;
    case 'apply-done':
      if (!S.silent) pushLog(`Изменено пунктов: ${ev.items}, значений: ${ev.values}`, 'head');
      break;
    case 'revert-done':
      if (!S.silent) pushLog(`Возвращено пунктов: ${ev.items}`, 'head');
      break;
    case 'fatal':
      if (!S.silent) pushLog('Ошибка: ' + ev.message, 'err');
      break;
  }
}

function requireAdmin() {
  if (S.admin) return Promise.resolve(true);
  return new Promise((resolve) => {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico warn">${I.lock}</div>
      <h2>Нужны права администратора</h2>
      <p>Службы, плановые задачи и политики Windows меняются только с правами администратора. Сейчас TeleOff запущен без них, поэтому менять систему не сможет.</p>
      <p>Нажмите «Перезапустить» — Windows спросит разрешение, окно TeleOff закроется и откроется заново уже с правами. Поиск работает и без них.</p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" data-m="cancel">Отмена</button>
        <button class="btn btn-primary" data-m="relaunch">${I.restart}Перезапустить от имени администратора</button>
      </div>
    </div>`, (act) => {
      if (act === 'relaunch') {
        window.teleoff.relaunchAdmin().then((r) => {
          if (!r.ok) toast('Не удалось запросить права: ' + (r.error || 'запрос отменён'));
        });
      }
      resolve(false);
      return act === 'relaunch' ? false : true;
    });
  });
}

function confirmDisable(ids) {
  const list = ids.map((id) => S.byId.get(id)).filter(Boolean);
  if (!list.length) return Promise.resolve(false);
  const n = list.length;
  const opt = list.every(isTune);
  const irrev = list.every((it) => it.section === 'builtin');
  const head = irrev
    ? (n === 1 ? 'Удалить это приложение?' : `Удалить ${n} ${plural(n, 'приложение', 'приложения', 'приложений')}?`)
    : (opt ? (n === 1 ? 'Оптимизировать этот пункт?' : `Оптимизировать ${n} ${plural(n, 'пункт', 'пункта', 'пунктов')}?`) : (n === 1 ? 'Выключить этот пункт?' : `Выключить ${n} ${plural(n, 'пункт', 'пункта', 'пунктов')}?`));
  const note = irrev ? '<p>Приложения будут удалены с компьютера для всех пользователей. <b>Вернуть их через TeleOff нельзя</b> — только установить заново из Microsoft Store.</p>' : '<p>Коротко, что изменится:</p>';
  const okTxt = irrev ? 'Удалить' : (opt ? 'Оптимизировать' : 'Выключить');
  return new Promise((resolve) => {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${irrev ? I.trash : (opt ? I.bolt : I.power)}</div>
      <h2>${head}</h2>
      ${note}
      <div class="dialog-box confirm-list">${list.map((it) => `<div class="ci"><b>${esc(it.title)}</b><span>${esc(it.stops || it.what)}</span></div>`).join('')}</div>
      <div class="dialog-actions">
        <button class="btn btn-ghost" data-c="cancel">Отмена</button>
        <button class="btn btn-primary" data-c="ok">${irrev ? I.trash : (opt ? I.bolt : I.power)}${okTxt}</button>
      </div>
    </div>`, (act) => { resolve(act === 'ok'); return true; }, { strict: true });
  });
}

function confirmRevert(ids, all) {
  const list = (ids || []).map((id) => S.backups.find((b) => b.id === id)).filter(Boolean);
  if (!list.length) return Promise.resolve(false);
  const n = list.length;
  return new Promise((resolve) => {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${I.undo}</div>
      <h2>${all ? 'Вернуть всё как было?' : `Вернуть ${n} ${plural(n, 'пункт', 'пункта', 'пунктов')}?`}</h2>
      <p>TeleOff восстановит сохранённые значения для ${n} ${plural(n, 'пункта', 'пунктов', 'пунктов')}. Эти изменения сделал TeleOff — система вернётся к состоянию до них.</p>
      <div class="dialog-box confirm-list">${list.map((b) => `<div class="ci"><b>${esc(b.title || b.id)}</b><span>вернутся сохранённые значения · ${fmtDate(b.appliedAt)}</span></div>`).join('')}</div>
      <div class="dialog-actions">
        <button class="btn btn-ghost" data-c="cancel">Отмена</button>
        <button class="btn btn-primary" data-c="ok">${I.undo}Вернуть</button>
      </div>
    </div>`, (act) => { resolve(act === 'ok'); return true; }, { strict: true });
  });
}

const CH_LABEL = { reg: 'Параметры реестра', service: 'Службы', task: 'Плановые задачи' };

function showSummary(cmp) {
  const isApply = cmp.action === 'apply';
  const isOptApply = isApply && cmp.opt;
  const rows = ['reg', 'service', 'task'].map((k) => {
    const b = cmp.before[k] || 0, a = cmp.after[k] || 0;
    const d = a - b;
    const good = isApply ? d < 0 : d > 0;
    const dTxt = d === 0 ? 'без изменений' : (good ? (d > 0 ? `+${d}` : `−${Math.abs(d)}`) : (d > 0 ? `+${d}` : `−${Math.abs(d)}`));
    const dCls = d === 0 ? 'zero' : (good ? 'good' : 'bad');
    return `<div class="cmp-row"><span class="cmp-l">${CH_LABEL[k]}</span><span class="cmp-n"><b>${b}</b><i>→</i><b>${a}</b></span><span class="cmp-d ${dCls}">${dTxt}</span></div>`;
  }).join('');
  const v = cmp.verify;
  let vHtml = '';
  if (v && v.total) {
    vHtml = v.fail.length
      ? `<div class="cmp-ver warn">Проверка подтвердила ${v.ok} из ${v.total}. Не подтвердилось: ${v.fail.length} — смотрите журнал.</div>`
      : `<div class="cmp-ver ok">Проверка подтвердила все изменения: ${v.ok} из ${v.total}.</div>`;
  }
  const rebootList = isApply ? S.items.filter((it) => needsReboot(it, S.status[it.id])) : [];
  const rebootHtml = rebootList.length
    ? `<div class="cmp-ver warn">Этим изменениям нужна перезагрузка Windows: ${rebootList.length} ${plural(rebootList.length, 'пункт', 'пункта', 'пунктов')}. Перезагрузите компьютер сейчас или нажмите «Позже» — тогда изменения заработают после перезагрузки.</div>`
    : '';
  const actions = rebootList.length
    ? `<button class="btn btn-ghost" data-c="later">Позже</button><button class="btn btn-primary" data-c="reboot">${I.restart}Перезагрузить сейчас</button>`
    : '<button class="btn btn-primary" data-c="ok">Понятно</button>';
  openModal(`<div class="dialog glass">
    <div class="dialog-ico">${isOptApply ? I.bolt : (isApply ? I.power : I.undo)}</div>
    <h2>${isOptApply ? 'Оптимизировано — что изменилось' : (isApply ? 'Выключено — что изменилось' : 'Возвращено как было')}</h2>
    <p>${isApply ? 'Сколько включённых параметров, служб и задач осталось в системе после изменения:' : 'Система вернулась к сохранённым значениям. Сколько параметров, служб и задач сейчас включено:'}</p>
    <div class="dialog-box cmp-list">${rows}</div>
    ${vHtml}${rebootHtml}
    <div class="dialog-actions">${actions}</div>
  </div>`, (act) => {
    if (act === 'reboot') { rebootNow(); return true; }
    if (act === 'later') { toast('Перезагрузите компьютер позже — изменения заработают после перезагрузки'); return true; }
    return true;
  });
}

function ensureGate() {
  if (S.restore.created || S.restore.skipped) return Promise.resolve(true);
  return new Promise((resolve) => openGateModal(resolve));
}

function openGateModal(resolve, forceCreate) {
  let mode = 'gate';
  let checking = false;

  const dialog = () => {
    let box = 'Точка ещё не создана. Windows создаёт её за несколько секунд.';
    let actions = `<button class="btn btn-ghost" data-g="cancel">Отмена</button>
      <button class="btn btn-primary" data-g="create">${I.shield}Создать точку</button>
      <button class="btn btn-primary" data-g="continue" hidden>Продолжить</button>`;
    const skip = `<div class="dialog-skip">
        <label class="row"><input type="checkbox" id="gateSkipChk"><span>Продолжить без точки восстановления. Откатить смогу только через сохранённые TeleOff значения — вернуть систему целиком через «Восстановление системы» не получится.</span></label>
        <div class="warn-line">Это не рекомендуется: без точки Windows откатить изменения будет нечем.</div>
        <button class="btn btn-ghost btn-sm" data-g="skip" id="gateSkipBtn" disabled>Продолжить без точки</button>
      </div>`;
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${I.shield}</div>
      <h2>Сначала — точка восстановления</h2>
      <p>Перед первым изменением TeleOff создаёт <b>точку восстановления Windows</b>. Если что-то сломается, систему можно будет вернуть через «Восстановление системы».</p>
      <div class="dialog-box" id="gateBox">Точка ещё не создана. Windows создаёт её за несколько секунд.</div>
      <div class="gate-prog" id="gateProg" hidden><canvas id="gateLine"></canvas><div class="gate-prog-t" id="gateProgT"></div></div>
      <div class="dialog-actions" id="gateActions">${actions}</div>
      <div id="gateSkipWrap">${skip}</div>
    </div>`, onGateAction, { strict: true });

    const boxEl = $('#gateBox');
    boxEl.dataset.state = 'init';
    if (mode === 'created') applyCreated();
  };

  function finish(val) {
    const cv = $('#gateLine');
    if (cv) window.GateLine.stop(cv);
    closeModal();
    if (resolve) { const r = resolve; resolve = null; r(val); }
  }

  function boxLine(text, cls = '') {
    const box = $('#gateBox');
    if (!box) return;
    if (box.dataset.state === 'init') { box.innerHTML = ''; box.dataset.state = 'run'; }
    const div = document.createElement('div');
    if (cls) div.className = cls;
    div.textContent = text;
    box.appendChild(div);
    box.scrollTop = box.scrollHeight;
  }

  function applyCreated() {
    const p = S.restore.point;
    const box = $('#gateBox');
    if (box) box.innerHTML = `<div class="pt">Точка восстановления готова</div><div class="ok">${esc(p ? p.desc : 'TeleOff')}</div><div>${p ? esc(p.time) + ' · №' + esc(p.seq) : ''}</div>`;
    const acts = $('#gateActions');
    if (acts) acts.innerHTML = `<button class="btn btn-ghost" data-g="cancel">Отмена</button><button class="btn btn-primary" data-g="continue">${I.shield}Продолжить</button>`;
    const sw = $('#gateSkipWrap');
    if (sw) sw.remove();
  }

  async function runCheckpoint(enableProtection, force) {
    if (checking) return;
    checking = true;
    const acts = $('#gateActions');
    if (acts) acts.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    const sw = $('#gateSkipWrap');
    if (sw) sw.classList.add('off');
    const box = $('#gateBox');
    if (box) { box.innerHTML = ''; box.dataset.state = 'run'; }
    boxLine('Запускаю создание точки…');
    const prog = $('#gateProg');
    const cv = $('#gateLine');
    const pt = $('#gateProgT');
    if (prog && cv) {
      prog.hidden = false;
      if (pt) pt.textContent = 'создаю точку восстановления…';
      window.GateLine.start(cv);
    }
    engineHandler = (ev) => {
      if (ev.t === 'step') boxLine(ev.text + '…');
      else if (ev.t === 'note') boxLine(ev.text, 'err');
      else if (ev.t === 'tick' && pt) pt.textContent = `создаю точку восстановления… ${ev.sec} с`;
    };
    const res = await window.teleoff.run({ action: 'checkpoint', enableProtection: !!enableProtection, force: !!(force || forceCreate) });
    engineHandler = () => {};
    checking = false;
    const r = res.events.find((e) => e.t === 'result');
    if (r && r.ok) {
      if (cv) window.GateLine.finish(cv);
      if (prog) setTimeout(() => { if (prog.isConnected) prog.hidden = true; }, 900);
      S.restore.created = true;
      S.restore.skipped = false;
      S.restore.point = r.point || null;
      if (r.reused) {
        boxLine(r.message || 'Свежая точка уже есть', 'ok');
        boxLine(`${r.point.desc} · ${r.point.time} · №${r.point.seq}`, 'pt');
      }
      mode = 'created';
      applyCreated();
      renderSidebar();
    } else {
      if (cv) window.GateLine.stop(cv);
      if (prog) prog.hidden = true;
      if (sw) sw.classList.remove('off');
      const msg = (r && r.message) || res.error || 'неизвестная ошибка';
      boxLine('Не получилось: ' + msg, 'err');
      if (r && r.code === 'noadmin') { boxLine('Нужны права администратора — перезапустите TeleOff от имени администратора.', 'err'); }
      else {
        boxLine('Можно включить защиту системы на диске C: и попробовать ещё раз.', '');
      }
      const newActions = `<button class="btn btn-ghost" data-g="cancel">Отмена</button>
        ${(r && r.code === 'noadmin') ? '' : `<button class="btn btn-primary" data-g="enable">${I.shield}Включить защиту и повторить</button>`}
        <button class="btn btn-ghost" data-g="retry">Повторить</button>`;
      const a = $('#gateActions');
      if (a) a.innerHTML = newActions;
    }
  }

  function onGateAction(act) {
    if (checking) return false;
    if (act === 'cancel') return finish(false);
    if (act === 'create') { runCheckpoint(false, true); return false; }
    if (act === 'retry') { runCheckpoint(false, true); return false; }
    if (act === 'enable') { runCheckpoint(true, true); return false; }
    if (act === 'continue') {
      S.restore.skipped = false;
      render();
      return finish(true);
    }
    if (act === 'skip') {
      S.restore.skipped = true;
      S.restore.created = false;
      renderSidebar();
      return finish(true);
    }
    return false;
  }

  dialog();
  const chk = $('#gateSkipChk');
  const btn = $('#gateSkipBtn');
  if (chk && btn) chk.addEventListener('change', () => { btn.disabled = !chk.checked; });
}

let modalActionHandler = null;
let modalStrict = false;

function openModal(html, onAction, opts) {
  const m = $('#modal');
  m.innerHTML = html;
  m.hidden = false;
  modalActionHandler = onAction || null;
  modalStrict = !!(opts && opts.strict);
}

function closeModal() {
  const m = $('#modal');
  m.hidden = true;
  m.innerHTML = '';
  modalActionHandler = null;
}

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, 3200);
}

function bindSwitchDrag() {
  const KNOB = 18;
  let drag = null;
  let suppress = 0;
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const sw = e.target.closest && e.target.closest('.switch');
    if (!sw) return;
    const input = sw.querySelector('input');
    if (!input || input.disabled) return;
    drag = { sw: sw, input: input, tr: sw.querySelector('.tr'), startX: e.clientX, orig: input.checked, moved: false, eff: null, id: e.pointerId };
    try { sw.setPointerCapture(e.pointerId); } catch (err) { }
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.startX;
    if (!drag.moved && Math.abs(dx) < 3) return;
    if (!drag.moved) { drag.moved = true; drag.sw.classList.add('dragging'); }
    const base = drag.orig ? KNOB : 0;
    const eff = Math.max(0, Math.min(KNOB, base + dx));
    drag.eff = eff;
    if (drag.tr) drag.tr.style.setProperty('--kdrag', (eff - base).toFixed(1) + 'px');
  });
  const finish = (e, cancel) => {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag;
    drag = null;
    d.sw.classList.remove('dragging');
    if (d.tr) d.tr.style.removeProperty('--kdrag');
    try { d.sw.releasePointerCapture(d.id); } catch (err) { }
    if (!d.moved) return;
    suppress = Date.now();
    if (cancel) return;
    const eff = d.eff === null ? (d.orig ? KNOB : 0) : d.eff;
    const want = eff > KNOB / 2;
    if (want !== d.orig) {
      d.input.checked = want;
      d.input.dispatchEvent(new Event('change', { bubbles: true }));
    } else {
      d.input.checked = d.orig;
    }
  };
  document.addEventListener('pointerup', (e) => finish(e, false));
  document.addEventListener('pointercancel', (e) => finish(e, true));
  document.addEventListener('click', (e) => {
    if (suppress && Date.now() - suppress < 120) {
      const sw = e.target.closest && e.target.closest('.switch');
      suppress = 0;
      if (sw) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
  }, true);
}

function bindGlobalEvents() {
  bindSwitchDrag();
  document.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-nav]');
    if (nav) {
      const v = nav.dataset.nav;
      if (v === 'home') S.view = { name: 'home' };
      else if (v === 'junk') S.view = { name: 'junk' };
      else if (v === 'ping') { S.view = { name: 'ping' }; enterPing(); }
      else if (v === 'diag') { S.view = { name: 'diag' }; }
      else if (v === 'startup') { S.view = { name: 'startup' }; }
      else if (v === 'hardware') { S.view = { name: 'hardware' }; }
      else if (v === 'rollback') { S.view = { name: 'rollback' }; loadPoints(); if (!BAK.loaded) loadSnapshots(); }
      else if (v.startsWith('sec:')) S.view = { name: 'section', id: v.slice(4) };
      render();
      $('#main').scrollTop = 0;
      if (v === 'junk' && (!J.loaded || (!J.cats.length && J.status === 'idle'))) loadJunk();
      if (v === 'startup' && !ST.loaded) enterStartup();
      if (v === 'hardware' && !HW.loaded) enterHw();
      return;
    }
    const act = e.target.closest('[data-act]');
    if (act) { onAction(act.dataset.act, act); return; }
    const more = e.target.closest('[data-more]');
    if (more) {
      const id = more.dataset.more;
      if (S.open.has(id)) S.open.delete(id); else S.open.add(id);
      renderSection(S.view.id);
      return;
    }
    const delApp = e.target.closest('[data-del-app]');
    if (delApp) { deleteBuiltinApp(delApp.dataset.delApp); return; }
    const bkApply = e.target.closest('[data-bk-apply]');
    if (bkApply) { applyBackup(bkApply.dataset.bkApply); return; }
    const bkExport = e.target.closest('[data-bk-export]');
    if (bkExport) { exportBackup(bkExport.dataset.bkExport); return; }
    const bkDel = e.target.closest('[data-bk-del]');
    if (bkDel) { deleteBackup(bkDel.dataset.bkDel); return; }
    const rev = e.target.closest('[data-revert-one]');
    if (rev) { revertOne(rev.dataset.revertOne); return; }
    const delPt = e.target.closest('[data-delete-point]');
    if (delPt) { deletePoint(Number(delPt.dataset.deletePoint)); return; }
    const cbtn = e.target.closest('[data-c]');
    if (cbtn) {
      if (modalActionHandler) {
        const keep = modalActionHandler(cbtn.dataset.c);
        if (keep !== false) closeModal();
      } else closeModal();
      return;
    }
    const mbtn = e.target.closest('[data-m]');
    if (mbtn) {
      const actName = mbtn.dataset.m;
      if (modalActionHandler) {
        const keep = modalActionHandler(actName);
        if (keep !== false) closeModal();
      } else closeModal();
      return;
    }
    const gbtn = e.target.closest('[data-g]');
    if (gbtn) {
      if (gbtn.disabled) return;
      if (modalActionHandler) modalActionHandler(gbtn.dataset.g);
      return;
    }
    const ubtn = e.target.closest('[data-u]');
    if (ubtn) {
      if (ubtn.dataset.u === 'download') { startUpdate(); return; }
      if (ubtn.dataset.u === 'later') { dismissUpdate(); return; }
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t && t.matches && t.matches('input[data-toggle]')) onToggle(t.dataset.toggle, t.checked);
  });

  $('#modal').addEventListener('mousedown', (e) => {
    if (e.target.id === 'modal' && !modalStrict) closeModal();
  });

  document.addEventListener('pointermove', (e) => {
    const tilt = e.target.closest && e.target.closest('.tilt');
    if (lastTilt && lastTilt !== tilt) { lastTilt.style.transform = ''; lastTilt = null; }
    if (tilt) {
      const r = tilt.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 2 - 1;
      const py = ((e.clientY - r.top) / r.height) * 2 - 1;
      tilt.style.transform = `perspective(1100px) rotateX(${(-py * 1.4).toFixed(2)}deg) rotateY(${(px * 1.6).toFixed(2)}deg)`;
      lastTilt = tilt;
    }
  });
  document.addEventListener('pointerleave', () => { if (lastTilt) { lastTilt.style.transform = ''; lastTilt = null; } });

  document.addEventListener('wheel', (e) => { if (document.activeElement && document.activeElement.matches && document.activeElement.matches('input[data-toggle]')) document.activeElement.blur(); }, { passive: true });
}

async function onAction(act, el) {
  if (S.running && act !== 'open-restore') return;
  switch (act) {
    case 'scan':
      runSequence([{ action: 'scan' }], { toast: () => 'Проверка завершена' });
      break;
    case 'split-go': {
      if (S.running || S.split) return;
      S.split = true;
      const box = document.getElementById('goSplit');
      if (box) {
        box.classList.add('open');
        box.querySelectorAll('button').forEach((b, i) => { if (i === 0) b.tabIndex = -1; else b.tabIndex = 0; });
      } else render();
      break;
    }
    case 'optimize': {
      const list = optItems();
      if (!list.length) { toast('Оптимизация недоступна'); return; }
      await runSequence([{ action: 'scan', ids: list.map((i) => i.id) }], {
        toast: (ok) => ok ? (onIds(optItems()).length ? `Найдено улучшений: ${onIds(optItems()).length} — нажмите «Начать оптимизацию»` : 'Всё уже оптимизировано') : 'Завершено с ошибками',
      });
      break;
    }
    case 'opt-apply': {
      if (!(await requireAdmin())) return;
      const ids = onIds(optItems());
      if (!ids.length) { toast('Всё уже оптимизировано'); render(); return; }
      if (!(await confirmDisable(ids))) return;
      if (!(await ensureGate())) return;
      await autoSnapshot('Перед изменениями · ' + fmtDate(new Date().toISOString()));
      runSequence([{ action: 'apply', ids }], { summary: true, toast: (ok) => ok ? `Оптимизация применена: пунктов — ${ids.length}` : 'Завершено с ошибками' });
      break;
    }
    case 'disable': {
      if (!(await requireAdmin())) return;
      if (counts().unknown === mainItems().length) {
        await runSequence([{ action: 'scan' }]);
      }
      const ids = onIds(mainItems());
      if (!ids.length) { toast('Включённой телеметрии не осталось — всё уже выключено'); render(); return; }
      if (!(await confirmDisable(ids))) return;
      if (!(await ensureGate())) return;
      await autoSnapshot('Перед изменениями · ' + fmtDate(new Date().toISOString()));
      runSequence([{ action: 'apply', ids }], { summary: true, toast: (ok) => ok ? `Готово: выключено пунктов — ${ids.length}` : 'Завершено с ошибками' });
      break;
    }
    case 'sec-disable': {
      if (!(await requireAdmin())) return;
      const list = itemsOf(el.dataset.sec);
      const ids = onIds(list);
      if (!ids.length) { toast('В этом разделе выключать нечего'); return; }
      if (!(await confirmDisable(ids))) return;
      if (!(await ensureGate())) return;
      await autoSnapshot('Перед изменениями · ' + fmtDate(new Date().toISOString()));
      runSequence([{ action: 'apply', ids }], { returnView: S.view, summary: true, toast: (ok) => ok ? 'Раздел выключен' : 'Завершено с ошибками' });
      break;
    }
    case 'sec-revert': {
      if (!(await requireAdmin())) return;
      const list = itemsOf(el.dataset.sec);
      const ids = backedUpIds(list);
      if (!ids.length) { toast('Возвращать нечего'); return; }
      if (!(await confirmRevert(ids, false))) return;
      await autoSnapshot('Перед изменениями · ' + fmtDate(new Date().toISOString()));
      runSequence([{ action: 'revert', ids }], { returnView: S.view, summary: true, toast: (ok) => ok ? 'Раздел возвращён как было' : 'Завершено с ошибками' });
      break;
    }
    case 'revert-all': {
      if (!(await requireAdmin())) return;
      const ids = S.backups.map((b) => b.id);
      if (!ids.length) { toast('Возвращать нечего'); return; }
      if (!(await confirmRevert(ids, true))) return;
      runSequence([{ action: 'revert', ids }], { returnView: S.view.name === 'home' ? null : S.view, summary: true, toast: (ok) => ok ? 'Всё возвращено как было' : 'Завершено с ошибками' });
      break;
    }
    case 'gate': {
      openGateModal(() => { render(); });
      break;
    }
    case 'refresh-points':
      loadPoints(true);
      break;
    case 'reapply-reverted': {
      if (!(await requireAdmin())) return;
      const ids = (S.reverted || []).slice();
      if (!ids.length) return;
      await autoSnapshot('Перед изменениями · ' + fmtDate(new Date().toISOString()));
      runSequence([{ action: 'apply', ids }], { summary: true, toast: (ok) => ok ? 'Настройки снова выключены' : 'Завершено с ошибками' });
      break;
    }
    case 'bk-refresh':
      loadSnapshots();
      break;
    case 'bk-create':
      createBackupManual();
      break;
    case 'bk-import':
      importBackup();
      break;
    case 'create-point':
      if (!(await requireAdmin())) return;
      openGateModal(() => { loadPoints(true); render(); }, true);
      break;
    case 'ping-run':
      runPing();
      break;
    case 'ping-dns':
      applyBestDns(false);
      break;
    case 'ping-dns-one':
      applyDns(el.dataset.id, false);
      break;
    case 'mem-pf-set':
      memSetPagefile();
      break;
    case 'mem-info-retry':
      MEM.loaded = false;
      MEM.error = '';
      loadMemInfo();
      break;
    case 'mem-pf-revert':
      memRevertPagefile();
      break;
    case 'power-refresh':
      PW.loaded = false;
      loadPower();
      break;
    case 'power-set':
      powerSet(el.dataset.target);
      break;
    case 'dns-provider':
      dnsProviderApply(el.dataset.id);
      break;
    case 'dns-custom-apply':
      dnsCustomApply();
      break;
    case 'dns-custom-revert':
      dnsCustomRevert();
      break;
    case 'startup-refresh':
      ST.loaded = false;
      loadStartup();
      break;
    case 'hw-refresh':
      HW.loaded = false;
      loadHw();
      break;
    case 'diag-run':
      runDiagTool(el.dataset.tool);
      break;
    case 'junk-scan':
      loadJunk(true);
      break;
    case 'junk-go':
      if (J.status === 'done' || (!J.cats.length && !J.total)) loadJunk(true);
      else cleanJunk();
      break;
    case 'open-restore':
      window.teleoff.openRestore();
      break;
    case 'save-pending':
      savePending();
      break;
    case 'save-cancel':
      cancelPending();
      break;
  }
}

async function revertOne(id) {
  if (S.running) return;
  if (!(await requireAdmin())) return;
  runSequence([{ action: 'revert', ids: [id] }], { returnView: S.view, toast: (ok) => ok ? 'Пункт возвращён как было' : 'Завершено с ошибками' });
}

async function deletePoint(seq) {
  if (S.running) return;
  if (!(await requireAdmin())) return;
  const ok = await new Promise((resolve) => openModal(`<div class="dialog glass">
    <div class="dialog-ico">${I.warn}</div>
    <h2>Удалить точку восстановления?</h2>
    <p>Windows удалит эту точку восстановления. Это действие нельзя отменить. </p>
    <div class="dialog-actions">
      <button class="btn btn-ghost" data-c="cancel">Отмена</button>
      <button class="btn btn-primary" data-c="ok">${I.power}Удалить</button>
    </div>
  </div>`, (act) => { resolve(act === 'ok'); return true; }, { strict: true }));
  if (!ok) return;
  const res = await window.teleoff.run({ action: 'delete-point', seq });
  const ev = (res && res.events || []).find((e) => e.t === 'result');
  if (res && res.ok && ev && ev.ok) {
    toast(ev.message || 'Точка удалена');
  } else {
    toast((ev && ev.message) || (res && res.error) || 'Не удалось удалить точку');
  }
  await loadPoints(true);
  render();
}

async function onToggle(id, checked) {
  const it = S.byId.get(id);
  const st = S.status[id];
  if (!it || !st || S.running) { render(); return; }
  if (S.view.name === 'section') {
    const curOn = st.state === 'on';
    if (checked === curOn) S.pending.delete(id);
    else S.pending.set(id, checked);
    render();
    return;
  }
  if (checked) {
    if (!(await requireAdmin())) { render(); return; }
    runSequence([{ action: 'revert', ids: [id] }], { returnView: S.view, summary: true, toast: (ok) => ok ? 'Пункт снова включён' : 'Завершено с ошибками' });
  } else {
    if (!(await requireAdmin())) { render(); return; }
    if (!(await confirmDisable([id]))) { render(); return; }
    if (!(await ensureGate())) { render(); return; }
    runSequence([{ action: 'apply', ids: [id] }], { returnView: S.view, summary: true, toast: (ok) => ok ? 'Пункт выключен' : 'Завершено с ошибками' });
  }
}

async function savePending() {
  if (S.running || !S.pending.size) return;
  if (!(await requireAdmin())) return;
  const applyIds = [], revertIds = [];
  for (const [id, want] of Array.from(S.pending.entries())) {
    const st = S.status[id];
    if (!st) continue;
    const curOn = st.state === 'on';
    if (want === curOn) continue;
    if (want) revertIds.push(id); else applyIds.push(id);
  }
  S.pending.clear();
  if (!applyIds.length && !revertIds.length) { render(); return; }
  await autoSnapshot('Перед изменениями · ' + fmtDate(new Date().toISOString()));
  const steps = [];
  if (applyIds.length) steps.push({ action: 'apply', ids: applyIds });
  if (revertIds.length) steps.push({ action: 'revert', ids: revertIds });
  runSequence(steps, { returnView: S.view, toast: (ok) => ok ? 'Изменения сохранены' : 'Завершено с ошибками' });
}

function cancelPending() {
  if (S.running || !S.pending.size) return;
  S.pending.clear();
  render();
  toast('Изменения отменены');
}

async function deleteBuiltinApp(id) {
  if (S.running) return;
  if (!(await requireAdmin())) return;
  if (!(await confirmDisable([id]))) return;
  if (!(await ensureGate())) return;
  runSequence([{ action: 'apply', ids: [id] }], { returnView: S.view, summary: true, toast: (ok) => ok ? 'Приложение удалено' : 'Завершено с ошибками' });
}

async function loadPoints(force) {
  if (S.pointsLoading) return;
  if (S.pointsLoaded && !force) return;
  S.pointsLoading = true;
  if (force) S.pointsLoaded = false;
  if (S.view.name === 'rollback') renderRollback();
  const res = await window.teleoff.run({ action: 'points' });
  const r = res.events.find((e) => e.t === 'result');
  S.points = (r && r.points) || [];
  S.pointsLoading = false;
  S.pointsLoaded = true;
  if (S.view.name === 'rollback') renderRollback();
}
