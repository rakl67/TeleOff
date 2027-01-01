'use strict';

const HW = { loaded: false, loading: false, data: null, error: '' };

function enterHw() {
  if (!HW.loaded && !HW.loading) loadHw();
  else if (S.view.name === 'hardware') renderHw(false);
}

async function loadHw() {
  if (HW.loading) return;
  HW.loading = true;
  renderHw(false);
  let res = null;
  try { res = await window.teleoff.run({ action: 'hardware' }); } catch (e) { res = { ok: false, error: String(e) }; }
  const r = ((res && res.events) || []).find((e) => e.t === 'result');
  HW.loading = false;
  if (res && res.ok && r && r.ok) { HW.data = r.hw || {}; HW.error = ''; }
  else { HW.error = (r && r.message) || (res && res.error) || 'Не удалось получить сведения о железе'; }
  HW.loaded = true;
  if (S.view.name === 'hardware') renderHw(false);
}

const hwTxt = (v, empty) => (v === null || v === undefined || v === '' ? (empty || '—') : String(v));
const hwGB = (v) => {
  const n = Number(v);
  if (!isFinite(n) || n <= 0) return '—';
  return (Math.round(n * 10) / 10).toString().replace('.', ',') + ' ГБ';
};

function hwRow(label, value) {
  return `<div class="hw-row"><span>${esc(label)}</span><b>${esc(value)}</b></div>`;
}

function hwCard(ico, title, rows) {
  return `<div class="mem-card glass glass--lite hw-card">
    <div class="mem-top">
      <span class="mem-ico">${ico}</span>
      <div class="mem-t"><b>${esc(title)}</b></div>
      <button class="btn btn-ghost btn-sm hw-copy" data-hw-copy="1" title="Скопировать в буфер обмена">${I.copy}<span>Скопировать</span></button>
    </div>
    <div class="mem-advice hw-rows">${rows.join('')}</div>
  </div>`;
}

function hwCopyText(card) {
  const t = card.querySelector('.mem-t b');
  const lines = [t ? t.textContent.trim() : ''];
  card.querySelectorAll('.hw-row').forEach((r) => {
    const a = r.querySelector('span');
    const b = r.querySelector('b');
    if (a && b) lines.push(a.textContent.trim() + ': ' + b.textContent.trim());
  });
  return lines.join('\r\n');
}

function hwCopyFallback(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  ta.style.top = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
  ta.remove();
  return ok;
}

function hwCopyMark(btn) {
  if (!btn || btn.classList.contains('done')) return;
  btn.classList.add('done');
  btn.innerHTML = `${I.check}<span>Скопировано</span>`;
  setTimeout(() => {
    btn.classList.remove('done');
    btn.innerHTML = `${I.copy}<span>Скопировать</span>`;
  }, 1600);
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest && e.target.closest('[data-hw-copy]');
  if (!btn) return;
  e.preventDefault();
  const card = btn.closest('.hw-card');
  if (!card) return;
  const text = hwCopyText(card);
  const done = () => hwCopyMark(btn);
  const fail = () => { if (hwCopyFallback(text)) done(); else if (typeof toast === 'function') toast('Не удалось скопировать в буфер обмена'); };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, fail);
  } else {
    fail();
  }
});

function renderHw(anim) {
  const d = HW.data;
  let body = '';
  if (HW.loading && !d) {
    body = '<div class="mem-card glass glass--lite mem-loading"><span class="spinner"></span><span>Собираю сведения о железе…</span></div>';
  } else if (HW.error) {
    body = `<div class="mem-card glass glass--lite mem-loading"><span>${esc(HW.error)}</span><button class="btn btn-ghost btn-sm" data-act="hw-refresh" ${HW.loading ? 'disabled' : ''}>${HW.loading ? '<span class="spinner"></span>Загружаю…' : `${I.restart}Повторить`}</button></div>`;
  } else if (d) {
    const cards = [];
    const sys = d.sys || {};
    const os = d.os || {};
    const board = d.board || {};
    const bios = d.bios || {};
    const cpu = d.cpu || {};
    const ram = d.ram || {};
    const gpus = Array.isArray(d.gpu) ? d.gpu : [];
    const disks = Array.isArray(d.disks) ? d.disks : [];
    const drives = Array.isArray(d.drives) ? d.drives : [];
    const ramModules = Array.isArray(ram.modules) ? ram.modules : [];

    const sysRows = [];
    if (sys.vendor || sys.model) sysRows.push(hwRow('Компьютер', [hwTxt(sys.vendor, ''), hwTxt(sys.model, '')].filter(Boolean).join(' ') || '—'));
    if (board.vendor || board.model) sysRows.push(hwRow('Материнская плата', [hwTxt(board.vendor, ''), hwTxt(board.model, '')].filter(Boolean).join(' ') || '—'));
    if (bios.version) sysRows.push(hwRow('BIOS', hwTxt(bios.version) + (bios.date ? ' · ' + bios.date : '')));
    if (os.caption) sysRows.push(hwRow('Windows', hwTxt(os.caption) + (os.version ? ' · ' + os.version : '') + (os.build ? ' (' + os.build + ')' : '')));
    if (os.arch) sysRows.push(hwRow('Разрядность', hwTxt(os.arch)));
    if (os.install) sysRows.push(hwRow('Установлена', hwTxt(os.install)));
    if (sysRows.length) cards.push(hwCard(I.box, 'Система', sysRows));

    if (cpu.name) {
      const rows = [hwRow('Модель', hwTxt(cpu.name))];
      if (cpu.cores || cpu.threads) rows.push(hwRow('Ядра / потоки', `${hwTxt(cpu.cores, '?')} / ${hwTxt(cpu.threads, '?')}`));
      if (cpu.mhz) rows.push(hwRow('Частота', Math.round(Number(cpu.mhz) / 100) / 10 + ' ГГц'));
      cards.push(hwCard(I.chip, 'Процессор', rows));
    }

    const ramRows = [];
    if (sys.ramGB || ramModules.length) {
      const cap = sys.ramGB || ramModules.reduce((a, m) => a + (Number(m.capGB) || 0), 0);
      ramRows.push(hwRow('Всего', hwGB(cap)));
    }
    if (ram.slots) ramRows.push(hwRow('Слотов', `${ramModules.length} занято из ${ram.slots}`));
    ramModules.slice(0, 8).forEach((m, i) => {
      ramRows.push(hwRow(`Модуль ${i + 1}`, [hwGB(m.capGB), m.speed ? m.speed + ' МГц' : '', hwTxt(m.maker, '')].filter(Boolean).join(' · ')));
    });
    if (ramRows.length) cards.push(hwCard(I.drive, 'Оперативная память', ramRows));

    if (gpus.length) {
      const rows = [];
      gpus.forEach((g, i) => {
        rows.push(hwRow(gpus.length > 1 ? 'Видеокарта ' + (i + 1) : 'Видеокарта', hwTxt(g.name)));
        if (g.driver) rows.push(hwRow('Драйвер', g.driver));
      });
      cards.push(hwCard(I.eye, 'Видеокарта', rows));
    }

    if (disks.length || drives.length) {
      const rows = [];
      drives.forEach((v) => rows.push(hwRow('Диск ' + (v.letter || ''), `${hwGB(v.freeGB)} свободно из ${hwGB(v.totalGB)}`)));
      disks.forEach((k) => rows.push(hwRow(k.iface || 'Накопитель', `${hwTxt(k.model)}${k.sizeGB ? ' · ' + hwGB(k.sizeGB) : ''}`)));
      cards.push(hwCard(I.drive, 'Диски', rows));
    }

    body = cards.length
      ? `<div class="diag-grid${anim ? ' anim' : ''}">${cards.join('')}</div>`
      : '<div class="mem-card glass glass--lite mem-loading"><span>Сведения о железе не найдены.</span></div>';
  }

  $('#main').innerHTML = `<div class="view${anim ? ' anim' : ''}">
    <div class="page-head">
      <div>
        <div class="page-title">Железо</div>
        <div class="page-sub">Установленные компоненты компьютера: процессор, память, видеокарта, диски, система и Windows. Только просмотр — TeleOff ничего не меняет.</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" data-act="hw-refresh" ${HW.loading ? 'disabled' : ''}>${HW.loading ? '<span class="spinner"></span>Обновляю…' : `${I.restart}Обновить`}</button>
      </div>
    </div>
    ${body}
  </div>`;
}
