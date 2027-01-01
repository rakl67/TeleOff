'use strict';

const PW = { loaded: false, loading: false, error: '', busy: '', schemes: [], active: '', devices: [], admin: false };

function powerPanelHtml() {
  return `<div class="mem-grid" id="powerPanel">${powerPanelInner()}</div>`;
}

function ensurePower() {
  if (!PW.loaded && !PW.loading) loadPower();
}

async function loadPower() {
  if (PW.loading) return;
  PW.loading = true;
  updatePowerPanel();
  let res = null;
  try { res = await window.teleoff.run({ action: 'power-info' }); } catch (e) { res = { ok: false, error: String(e) }; }
  const r = ((res && res.events) || []).find((e) => e.t === 'result');
  PW.loading = false;
  if (res && res.ok && r && r.ok) {
    PW.schemes = r.schemes || [];
    PW.active = r.active || '';
    PW.devices = r.devices || [];
    PW.admin = !!r.admin;
    PW.error = '';
  } else {
    PW.error = (r && r.message) || (res && res.error) || 'Не удалось прочитать схемы электропитания';
  }
  PW.loaded = true;
  updatePowerPanel();
}

function updatePowerPanel() {
  const el = document.getElementById('powerPanel');
  if (el) el.innerHTML = powerPanelInner();
}

function powerSchemeName(guid) {
  const s = (PW.schemes || []).find((x) => x.guid === guid);
  return s ? s.name : '';
}

function powerPanelInner() {
  if (!PW.loaded && PW.loading) {
    return '<div class="mem-card glass glass--lite mem-loading"><span class="spinner"></span><span>Смотрю планы питания…</span></div>';
  }
  if (PW.error) {
    return `<div class="mem-card glass glass--lite mem-loading"><span>${esc(PW.error)}</span><button class="btn btn-ghost btn-sm" data-act="power-refresh">${I.restart}Повторить</button></div>`;
  }
  const busy = !!PW.busy || S.running;
  const activeName = powerSchemeName(PW.active) || (PW.schemes.find((x) => x.active) || {}).name || '';
  const presets = [
    { key: 'balanced', name: 'Сбалансированная', hint: 'Обычный режим Windows' },
    { key: 'high', name: 'Высокая производительность', hint: 'Больше мощности, меньше экономии' },
    { key: 'saver', name: 'Экономия энергии', hint: 'Для ноутбука от батареи' },
    { key: 'ultimate', name: 'Максимальная производительность', hint: 'Для игр и тяжёлых задач' },
  ];
  const curGuid = (PW.schemes.find((x) => x.active) || {}).guid || PW.active;
  const byName = {};
  for (const s of PW.schemes) byName[s.name.toLowerCase()] = s.guid;
  const schemeBtn = (p) => {
    const known = p.key === 'balanced' ? '381b4222-f694-41f0-9685-ff5bb260df2e'
      : p.key === 'high' ? '8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c'
      : p.key === 'saver' ? 'a1841308-3541-4fab-bc81-f71556f20b4a' : '';
    const isAct = p.key === 'ultimate'
      ? /максим|ultimate/i.test(activeName)
      : (curGuid === known || (p.key === 'balanced' && /сбаланс|balanced/i.test(activeName)));
    return `<button class="pw-scheme${isAct ? ' active' : ''}" data-act="power-set" data-target="${p.key}" ${busy || isAct ? 'disabled' : ''}>
      <b>${esc(p.name)}</b><span>${isAct ? 'Сейчас выбрана' : esc(p.hint)}</span>
    </button>`;
  };
  const devRows = (PW.devices || []).map((d) => {
    const b = PW.busy === 'wake:' + d.name;
    return `<div class="pw-dev">
      <div class="pw-dev-t"><b>${esc(d.name)}</b><span>${d.wake ? 'может будить компьютер' : 'не будит компьютер'}</span></div>
      <label class="switch" title="${d.wake ? 'Запретить устройству будить компьютер' : 'Разрешить устройству будить компьютер'}">
        <input type="checkbox" data-wake="${esc(d.name)}" ${d.wake ? 'checked' : ''} ${busy ? 'disabled' : ''}>
        <span class="tr"></span>
      </label>
    </div>`;
  }).join('');
  return `<div class="mem-card glass glass--lite">
      <div class="mem-top">
        <span class="mem-ico">${I.power}</span>
        <div class="mem-t"><b>Планы питания</b><span>Выберите схему электропитания. Сейчас: ${esc(activeName || 'не удалось определить')}.</span></div>
      </div>
      <div class="pw-grid">${presets.map(schemeBtn).join('')}</div>
      <div class="mem-actions">
        <button class="btn btn-ghost btn-sm" data-act="power-refresh" ${busy ? 'disabled' : ''}>${I.restart}Обновить</button>
        <span class="mem-reboot">Схема применяется сразу</span>
      </div>
    </div>
    <div class="mem-card glass glass--lite">
      <div class="mem-top">
        <span class="mem-ico">${I.chip}</span>
        <div class="mem-t"><b>Устройства, которые будят компьютер</b><span>Мышь, клавиатура, сетевая карта и USB-устройства могут включать ПК из сна. Выключите лишние — компьютер будет спать крепче.</span></div>
      </div>
      ${PW.devices.length ? `<div class="pw-devs">${devRows}</div>` : '<div class="mem-cur">Устройств, которым разрешено будить компьютер, не найдено.</div>'}
    </div>`;
}

async function powerSet(target) {
  if (PW.busy || S.running) return;
  if (!(await requireAdmin())) return;
  PW.busy = target;
  updatePowerPanel();
  let res = null;
  try { res = await window.teleoff.run({ action: 'power-set', target }); } catch (e) { res = { ok: false, error: String(e) }; }
  const r = ((res && res.events) || []).find((e) => e.t === 'result');
  PW.busy = '';
  if (res && res.ok && r && r.ok) {
    pushLog(r.message || 'Схема электропитания изменена', 'ok');
    toast(r.message || 'Схема электропитания изменена');
  } else {
    toast((r && r.message) || (res && res.error) || 'Не удалось сменить схему питания');
  }
  await loadPower();
}

async function wakeSet(device, checked) {
  if (PW.busy || S.running) return;
  if (!(await requireAdmin())) { updatePowerPanel(); return; }
  PW.busy = 'wake:' + device;
  updatePowerPanel();
  let res = null;
  try { res = await window.teleoff.run({ action: 'wake-set', device, enable: checked }); } catch (e) { res = { ok: false, error: String(e) }; }
  const r = ((res && res.events) || []).find((e) => e.t === 'result');
  PW.busy = '';
  if (res && res.ok && r && r.ok) {
    pushLog(r.message || 'Настройка пробуждения изменена', 'ok');
    toast(r.message || 'Настройка пробуждения изменена');
  } else {
    toast((r && r.message) || (res && res.error) || 'Не удалось изменить настройку пробуждения');
  }
  await loadPower();
}

document.addEventListener('change', (e) => {
  const t = e.target;
  if (!t || !t.matches || !t.matches('input[data-wake]')) return;
  wakeSet(t.dataset.wake, t.checked);
});
