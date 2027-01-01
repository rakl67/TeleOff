'use strict';

const MEM = { loaded: false, loading: false, scanned: false, scanning: false, busy: false, info: null, error: '' };
const D = {
  running: '',
  tools: ['sfc', 'dism', 'chkdsk'],
  state: {
    sfc: { status: 'idle', lines: [], msg: '', ok: null, stage: '', pct: 0 },
    dism: { status: 'idle', lines: [], msg: '', ok: null, stage: '', pct: 0 },
    chkdsk: { status: 'idle', lines: [], msg: '', ok: null, stage: '', pct: 0 },
  },
};
const DIAG_TOOLS = {
  sfc: { title: 'Системные файлы Windows', desc: 'Проверяет целостность системных файлов (sfc /scannow) и чинит повреждённые. Занимает 5–15 минут.', btn: 'Проверить файлы' },
  dism: { title: 'Образ Windows (DISM)', desc: 'Проверяет хранилище компонентов и восстанавливает его (DISM /RestoreHealth). Запускайте, если SFC нашёл повреждения и не смог их исправить. Занимает 5–20 минут.', btn: 'Проверить и восстановить' },
  chkdsk: { title: 'Проверка диска C:', desc: 'Онлайн-проверка файловой системы без перезагрузки (chkdsk /scan). Ошибки не исправляет — только показывает. Занимает пару минут.', btn: 'Проверить диск' },
};

const fmtMB = (mb) => {
  mb = Number(mb) || 0;
  if (mb >= 1024) {
    const v = mb / 1024;
    return (Math.round(v * 10) / 10).toString().replace('.', ',') + ' ГБ';
  }
  return Math.round(mb) + ' МБ';
};

function ensureMem() {
  if (!MEM.loaded && !MEM.loading) loadMemInfo();
  if (!MEM.scanned && !MEM.scanning) scanMemItems();
}

async function scanMemItems() {
  if (MEM.scanning || S.running) return;
  const list = itemsOf(MEM_SEC);
  if (!list.length) { MEM.scanned = true; return; }
  MEM.scanning = true;
  try {
    engineHandler = (ev) => {
      if (ev.t !== 'item') return;
      const prev = S.status[ev.id];
      S.status[ev.id] = { state: ev.state, checks: ev.checks, backedUp: ev.backedUp, verified: prev ? prev.verified : undefined };
    };
    await window.teleoff.run({ action: 'scan', ids: list.map((i) => i.id) });
  } catch (e) {  } finally {
    MEM.scanning = false;
    MEM.scanned = true;
    engineHandler = () => {};
  }
  if (S.view.name === 'section' && S.view.id === MEM_SEC) { renderSection(MEM_SEC, false); renderSidebar(); }
}

async function loadMemInfo() {
  if (MEM.loading) return;
  MEM.loading = true;
  let res = null;
  try { res = await window.teleoff.run({ action: 'mem-info' }); } catch (e) { res = { ok: false, error: String(e) }; }
  const r = ((res && res.events) || []).find((e) => e.t === 'result');
  MEM.loading = false;
  if (res && res.ok && r && r.ok) { MEM.info = r; MEM.error = ''; MEM.loaded = true; }
  else { MEM.error = (r && r.message) || (res && res.error) || 'Не удалось получить сведения'; MEM.loaded = true; }
  if (S.view.name === 'section' && S.view.id === 'memory') updateMemUi();
}

function updateMemUi() {
  const el = document.getElementById('memPanel');
  if (el) el.innerHTML = memoryPanelInner();
}

function memPfText(info) {
  const i = info || {};
  const ram = Number(i.ramGB) || 0;
  const ramTxt = ram ? String(Math.max(1, Math.round(ram))) : '?';
  const recTxt = fmtMB(i.recMB);
  const already = !i.managed && !!i.staticMB && i.staticMB === i.recMB;
  let curTxt;
  if (!i.curMB) curTxt = 'файла подкачки сейчас нет';
  else if (i.managed) curTxt = `${fmtMB(i.curMB)}, Windows управляет размером сама`;
  else curTxt = `выделено ${fmtMB(i.curMB)}${i.staticMB ? ', задано ' + fmtMB(i.staticMB) : ''}`;
  return { ramTxt, recTxt, already, curTxt };
}

function memoryPanelInner() {
  if (!MEM.loaded) {
    return '<div class="mem-card glass glass--lite mem-loading"><span class="spinner"></span><span>Смотрю память и диск…</span></div>';
  }
  if (MEM.error || !MEM.info) {
    return `<div class="mem-card glass glass--lite mem-loading">${esc(MEM.error || 'Не удалось получить сведения')}</div>`;
  }
  const i = MEM.info;
  const t = memPfText(i);
  const hasBak = (S.backups || []).some((b) => b.id === 'pagefile');
  const busy = MEM.busy || S.running;
  const advice = t.already
    ? `Стоит оптимальный размер — <b>${esc(t.recTxt)}</b> (${i.recMB} МБ). Больше не нужно: 60 ГБ и больше только зря займут диск.`
    : `Совет: поставьте <b>${esc(t.recTxt)}</b> (${i.recMB} МБ). Этого хватит играм и программам с запасом. Больше не нужно — 60 ГБ только зря займут диск.`;
  const pfBtn = t.already
    ? `<button class="btn btn-primary btn-sm" disabled>${I.check}Уже стоит ${esc(t.recTxt)}</button>`
    : `<button class="btn btn-primary btn-sm" data-act="mem-pf-set" ${busy ? 'disabled' : ''}>${MEM.busy ? '<span class="spinner"></span>Ставлю…' : `${I.bolt}Поставить ${esc(t.recTxt)}`}</button>`;
  const revertBtn = hasBak
    ? `<button class="btn btn-ghost btn-sm" data-act="mem-pf-revert" ${busy ? 'disabled' : ''}>${I.undo}Вернуть как было</button>`
    : '';
  const disk = i.diskTotal
    ? `Свободно ${esc(fmtSize(i.diskFree))} из ${esc(fmtSize(i.diskTotal))}`
    : 'Диск C:';
  const chkBusy = D.running === 'chkdsk';
  return `<div class="mem-card glass glass--lite">
      <div class="mem-top">
        <span class="mem-ico">${I.drive}</span>
        <div class="mem-t"><b>Файл подкачки</b><span>Запас памяти на диске C:. Он нужен играм и тяжёлым программам, чтобы не тормозить.</span></div>
        ${t.already ? '<span class="tag changed">уже оптимально</span>' : ''}
      </div>
      <div class="mem-advice">
        <div class="mem-ram">У вас <b>${esc(t.ramTxt)} ГБ</b> ОЗУ</div>
        <p>${advice}</p>
        <div class="mem-cur">Сейчас: ${esc(t.curTxt)}</div>
      </div>
      <div class="mem-actions">${pfBtn}${revertBtn}<span class="mem-reboot">Заработает после перезагрузки</span></div>
    </div>
    <div class="mem-card glass glass--lite">
      <div class="mem-top">
        <span class="mem-ico">${I.search}</span>
        <div class="mem-t"><b>Проверка диска C:</b><span>Онлайн-проверка файловой системы без перезагрузки (chkdsk /scan). Ошибки не исправляет — только показывает.</span></div>
      </div>
      <div class="mem-advice">
        <div class="mem-cur">${esc(disk)}</div>
        <div class="diag-status" data-diag-status="chkdsk">${diagStatusHtml('chkdsk')}</div>
      </div>
      <div class="mem-actions">
        <button class="btn btn-ghost btn-sm" data-act="mem-chkdsk" ${(D.running || S.running) ? 'disabled' : ''}>${chkBusy ? '<span class="spinner"></span>Проверяю…' : `${I.search}Проверить диск`}</button>
      </div>
    </div>`;
}

function memoryPanelHtml() {
  return `<div class="mem-grid" id="memPanel">${memoryPanelInner()}</div>`;
}

async function memSetPagefile() {
  if (MEM.busy || S.running) return;
  if (!(await requireAdmin())) return;
  if (!MEM.loaded) { loadMemInfo(); return; }
  const i = MEM.info;
  if (!i) { toast('Сведения о памяти ещё загружаются'); return; }
  const t = memPfText(i);
  if (t.already) { toast('Уже стоит оптимальный размер'); return; }
  const ok = await new Promise((resolve) => {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${I.drive}</div>
      <h2>Поставить файл подкачки ${esc(t.recTxt)}?</h2>
      <p>У вас <b>${esc(t.ramTxt)} ГБ ОЗУ</b>. TeleOff пропишет фиксированный файл подкачки <b>${esc(t.recTxt)}</b> (${i.recMB} МБ) на диске C:. Этого хватит играм и программам с запасом; больше не нужно — 60 ГБ только зря займут диск.</p>
      <p>Сейчас: ${esc(t.curTxt)}. Изменение заработает после перезагрузки Windows. Прежний размер сохранится — его можно вернуть кнопкой «Вернуть как было».</p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" data-c="cancel">Отмена</button>
        <button class="btn btn-primary" data-c="ok">${I.bolt}Поставить ${esc(t.recTxt)}</button>
      </div>
    </div>`, (act) => { resolve(act === 'ok'); return true; }, { strict: true });
  });
  if (!ok) return;
  if (!(await ensureGate())) return;
  MEM.busy = true;
  updateMemUi();
  engineHandler = (ev) => { if (ev.t === 'step' && ev.text) pushLog(ev.text); };
  let res = null;
  try { res = await window.teleoff.run({ action: 'pagefile-set' }); } catch (e) { res = { ok: false, error: String(e), events: [] }; }
  engineHandler = () => {};
  MEM.busy = false;
  const r = ((res && res.events) || []).find((e) => e.t === 'result');
  if (res && res.ok && r && r.ok) {
    pushLog(r.message || 'Файл подкачки изменён', 'ok');
    await refreshBackups();
    MEM.loaded = false;
    await loadMemInfo();
    if (S.view.name === 'section' && S.view.id === 'memory') updateMemUi();
    renderSidebar();
    if (r.changed) offerReboot(['Файл подкачки']);
    else toast(r.message || 'Файл подкачки уже оптимальный');
  } else {
    updateMemUi();
    toast((r && r.message) || (res && res.error) || 'Не удалось изменить файл подкачки');
  }
}

async function memRevertPagefile() {
  if (MEM.busy || S.running) return;
  if (!(await requireAdmin())) return;
  const bak = (S.backups || []).find((b) => b.id === 'pagefile');
  if (!bak) { toast('Возвращать нечего'); return; }
  if (!(await confirmRevert(['pagefile'], false))) return;
  await runSequence([{ action: 'revert', ids: ['pagefile'] }], { returnView: S.view, toast: (ok) => ok ? 'Файл подкачки возвращён как было' : 'Завершено с ошибками' });
  MEM.loaded = false;
  await loadMemInfo();
  if (S.view.name === 'section' && S.view.id === 'memory') updateMemUi();
  if (!(S.backups || []).some((b) => b.id === 'pagefile')) toast('Изменение файла подкачки заработает после перезагрузки');
}

function diagStatusHtml(tool) {
  const st = D.state[tool];
  if (!st || st.status === 'idle') return '';
  if (st.status === 'running') {
    if (tool === 'chkdsk') {
      const pct = Math.max(0, Math.min(100, Number(st.pct) || 0));
      const stage = st.stage || 'Проверка диска C:';
      return `<div class="diag-run-line"><span class="spinner"></span><span class="diag-stage">${esc(stage)}</span><b class="diag-pct">${pct}%</b></div><div class="diag-bar"><i style="width:${pct}%"></i></div>`;
    }
    const last = st.lines.length ? st.lines[st.lines.length - 1] : 'Выполняется…';
    return `<div class="diag-run-line"><span class="spinner"></span><span>${esc(last)}</span></div>`;
  }
  const cls = st.ok ? 'ok' : 'err';
  const lines = st.lines && st.lines.length
    ? `<div class="diag-out">${st.lines.map((l) => `<div>${esc(l)}</div>`).join('')}</div>`
    : '';
  return `<div class="diag-res ${cls}">${st.ok ? I.check : I.warn}<span>${esc(st.msg || (st.ok ? 'Готово' : 'Ошибка'))}</span></div>${lines}`;
}

function paintDiag() {
  document.querySelectorAll('[data-diag-status]').forEach((el) => {
    el.innerHTML = diagStatusHtml(el.dataset.diagStatus);
  });
  document.querySelectorAll('[data-diag-box]').forEach((box) => {
    const st = D.state[box.dataset.diagBox];
    box.style.display = (st && st.status !== 'idle') ? '' : 'none';
  });
  document.querySelectorAll('[data-act="diag-run"]').forEach((b) => {
    const tool = b.dataset.tool;
    b.disabled = !!(D.running || S.running);
    b.innerHTML = D.running === tool
      ? '<span class="spinner"></span>Проверяю…'
      : `${I.bolt}${esc(DIAG_TOOLS[tool].btn)}`;
  });
  document.querySelectorAll('[data-act="mem-chkdsk"]').forEach((b) => {
    b.disabled = !!(D.running || S.running);
    b.innerHTML = D.running === 'chkdsk'
      ? '<span class="spinner"></span>Проверяю…'
      : `${I.search}Проверить диск`;
  });
}

async function runDiagTool(tool) {
  if (D.running || S.running) return;
  if (!DIAG_TOOLS[tool]) return;
  if (!(await requireAdmin())) return;
  const st = D.state[tool];
  st.status = 'running'; st.ok = null; st.msg = ''; st.lines = []; st.stage = ''; st.pct = 0;
  D.running = tool;
  paintDiag();
  if (S.view.name === 'section' && S.view.id === 'memory') updateMemUi();
  engineHandler = (ev) => {
    if (ev.t === 'step' && ev.text) {
      st.lines.push(ev.text);
      paintDiag();
      if (S.view.name === 'section' && S.view.id === 'memory') updateMemUi();
    } else if (ev.t === 'diag-progress' && ev.tool === tool) {
      if (ev.stage) st.stage = ev.stage;
      if (typeof ev.pct === 'number') st.pct = ev.pct;
      paintDiag();
      if (S.view.name === 'section' && S.view.id === 'memory') updateMemUi();
    }
  };
  let res = null;
  try { res = await window.teleoff.run({ action: 'diag', tool }); } catch (e) { res = { ok: false, error: String(e), events: [] }; }
  engineHandler = () => {};
  const evs = (res && res.events) || [];
  const r = evs.find((e) => e.t === 'result') || evs[evs.length - 1];
  D.running = '';
  if (r && typeof r.ok === 'boolean') {
    st.status = 'done'; st.ok = !!r.ok; st.msg = r.message || ''; st.lines = Array.isArray(r.lines) ? r.lines : st.lines;
  } else {
    st.status = 'done'; st.ok = false; st.msg = (res && res.error) || 'Проверка не запустилась'; st.lines = [];
  }
  pushLog(`${DIAG_TOOLS[tool].title}: ${st.msg}`, st.ok ? 'ok' : 'warn');
  paintDiag();
  if (S.view.name === 'section' && S.view.id === 'memory') updateMemUi();
  if (S.view.name === 'diag') renderDiag(false);
}

function renderDiag(anim) {
  const cards = D.tools.map((tool) => {
    const meta = DIAG_TOOLS[tool];
    const busy = D.running === tool;
    const ico = tool === 'sfc' ? I.shield : (tool === 'dism' ? I.box : I.drive);
    return `<div class="mem-card glass glass--lite diag-card">
      <div class="mem-top">
        <span class="mem-ico">${ico}</span>
        <div class="mem-t"><b>${esc(meta.title)}</b><span>${esc(meta.desc)}</span></div>
      </div>
      <div class="mem-advice" data-diag-box="${tool}" ${D.state[tool].status === 'idle' ? 'style="display:none"' : ''}>
        <div class="diag-status" data-diag-status="${tool}">${diagStatusHtml(tool)}</div>
      </div>
      <div class="mem-actions">
        <button class="btn btn-primary btn-sm" data-act="diag-run" data-tool="${tool}" ${(D.running || S.running) ? 'disabled' : ''}>${busy ? '<span class="spinner"></span>Проверяю…' : `${I.bolt}${esc(meta.btn)}`}</button>
      </div>
    </div>`;
  }).join('');

  $('#main').innerHTML = `<div class="view${anim ? ' anim' : ''}">
    <div class="page-head">
      <div>
        <div class="page-title">Диагностика</div>
        <div class="page-sub">Проверка системных файлов, образа Windows и диска. Занимает несколько минут и требует прав администратора. Сеть и DNS проверяются во вкладке «Проверка задержки».</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" data-nav="ping">${I.pulse}Проверка задержки</button>
      </div>
    </div>
    <div class="diag-note glass glass--lite">${I.shield}<span>SFC чинит повреждённые системные файлы, DISM восстанавливает образ Windows, chkdsk проверяет диск C: без перезагрузки. Результаты и последние строки вывода останутся на экране.</span></div>
    <div class="diag-grid">${cards}</div>
  </div>`;
  paintDiag();
}

function rebootNow() {
  return window.teleoff.reboot().then((r) => {
    if (r && r.ok) toast('Перезагрузка через несколько секунд…');
    else toast('Не удалось перезагрузить: ' + ((r && r.error) || 'ошибка'));
    return r;
  });
}

function offerReboot(items) {
  const list = (items || []).filter(Boolean);
  return new Promise((resolve) => {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${I.restart}</div>
      <h2>Перезагрузить компьютер?</h2>
      <p>Чтобы изменения заработали, нужна перезагрузка. Нажмите «Перезагрузить сейчас» или «Позже» — тогда перезагрузите ПК сами, когда будет удобно.</p>
      ${list.length ? `<div class="dialog-box confirm-list">${list.map((t) => `<div class="ci"><b>${esc(t)}</b><span>заработает после перезагрузки Windows</span></div>`).join('')}</div>` : ''}
      <div class="dialog-actions">
        <button class="btn btn-ghost" data-c="later">Позже</button>
        <button class="btn btn-primary" data-c="reboot">${I.restart}Перезагрузить сейчас</button>
      </div>
    </div>`, (act) => {
      if (act === 'reboot') { rebootNow(); resolve(true); return true; }
      resolve(false);
      return true;
    });
  });
}
