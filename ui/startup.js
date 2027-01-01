'use strict';

const ST = { loaded: false, loading: false, entries: [], error: '', busy: '' };

function enterStartup() {
  if (!ST.loaded && !ST.loading) loadStartup();
  else if (S.view.name === 'startup') renderStartup(false);
}

async function loadStartup() {
  if (ST.loading) return;
  ST.loading = true;
  if (S.view.name === 'startup') renderStartup(false);
  let res = null;
  try { res = await window.teleoff.run({ action: 'startup-list' }); } catch (e) { res = { ok: false, error: String(e) }; }
  const r = ((res && res.events) || []).find((e) => e.t === 'result');
  ST.loading = false;
  if (res && res.ok && r && r.ok) {
    ST.entries = r.entries || [];
    ST.error = '';
  } else {
    ST.error = (r && r.message) || (res && res.error) || 'Не удалось получить список автозагрузки';
  }
  ST.loaded = true;
  if (S.view.name === 'startup') renderStartup(false);
}

function startupRow(e) {
  const busy = ST.busy === e.id;
  const dis = busy || S.running || ST.loading;
  return `<div class="item glass glass--lite ${e.enabled ? 'is-on' : ''}">
    <div class="item-row">
      <label class="switch" title="${e.enabled ? 'Выключить автозагрузку' : 'Включить автозагрузку'}">
        <input type="checkbox" data-st="${esc(e.id)}" ${e.enabled ? 'checked' : ''} ${dis ? 'disabled' : ''}>
        <span class="tr"></span>
      </label>
      <div class="item-body">
        <div class="item-title">${esc(e.name)}</div>
        <div class="item-what st-cmd">${esc(e.command || 'Команда не указана')}</div>
        <div class="item-stops"><span>Откуда:</span>${esc(e.source || e.location)}</div>
      </div>
      <div class="item-tags">${e.enabled ? '<span class="tag on">включена</span>' : '<span class="tag off">выключена</span>'}<button class="btn btn-ghost btn-sm st-open" data-st-open="${esc(e.id)}" title="Показать программу в папке">${I.folder}Открыть</button></div>
    </div>
  </div>`;
}

function renderStartup(anim) {
  let body = '';
  if (ST.loading && !ST.loaded) {
    body = '<div class="mem-card glass glass--lite mem-loading"><span class="spinner"></span><span>Смотрю автозагрузку…</span></div>';
  } else if (ST.error) {
    body = `<div class="mem-card glass glass--lite mem-loading"><span>${esc(ST.error)}</span><button class="btn btn-ghost btn-sm" data-act="startup-refresh" ${ST.loading ? 'disabled' : ''}>${ST.loading ? '<span class="spinner"></span>Загружаю…' : `${I.restart}Повторить`}</button></div>`;
  } else if (!ST.entries.length) {
    body = '<div class="mem-card glass glass--lite mem-loading"><span>В автозагрузке ничего нет.</span></div>';
  } else {
    body = `<div class="items${anim ? ' anim' : ''}">${ST.entries.map(startupRow).join('')}</div>`;
  }
  const on = ST.entries.filter((e) => e.enabled).length;
  const total = ST.entries.length;
  $('#main').innerHTML = `<div class="view${anim ? ' anim' : ''}">
    <div class="page-head">
      <div>
        <div class="page-title">Автозагрузка</div>
        <div class="page-sub">Программы, которые Windows запускает вместе с системой. Выключите лишние — компьютер начнёт включаться быстрее. Настройка обратима: тот же переключатель включит программу обратно.</div>
        <div class="section-meta">
          <span class="tag on">включено ${on}</span>
          <span class="tag off">выключено ${Math.max(0, total - on)}</span>
          <span class="tag">всего ${total}</span>
        </div>
      </div>
      <div class="page-actions">
        <button class="btn btn-ghost btn-sm" data-act="startup-refresh" ${ST.loading ? 'disabled' : ''}>${ST.loading ? '<span class="spinner"></span>Обновляю…' : `${I.restart}Обновить`}</button>
      </div>
    </div>
    ${body}
  </div>`;
}

async function startupToggle(id, checked) {
  if (ST.busy || S.running) return;
  const e = ST.entries.find((x) => x.id === id);
  if (!e) return;
  const disable = !checked;
  if (!S.admin && (e.location === 'hklm_run' || e.location === 'hklm_run32' || e.location === 'common_folder')) {
    await requireAdmin();
    renderStartup(false);
    return;
  }
  ST.busy = id;
  renderStartup(false);
  let res = null;
  try { res = await window.teleoff.run({ action: 'startup-set', name: e.name, location: e.location, disable }); } catch (err) { res = { ok: false, error: String(err) }; }
  const r = ((res && res.events) || []).find((x) => x.t === 'result');
  ST.busy = '';
  if (res && res.ok && r && r.ok) {
    e.enabled = !disable;
    pushLog(r.message || (disable ? `Автозагрузка выключена: ${e.name}` : `Автозагрузка включена: ${e.name}`), 'ok');
    toast(r.message || (disable ? 'Автозагрузка выключена' : 'Автозагрузка включена'));
  } else {
    toast((r && r.message) || (res && res.error) || 'Не удалось изменить автозагрузку');
  }
  if (S.view.name === 'startup') renderStartup(false);
}

document.addEventListener('change', (e) => {
  const t = e.target;
  if (!t || !t.matches || !t.matches('input[data-st]')) return;
  startupToggle(t.dataset.st, t.checked);
});

document.addEventListener('click', (e) => {
  const b = e.target.closest && e.target.closest('[data-st-open]');
  if (!b) return;
  e.preventDefault();
  const ent = ST.entries.find((x) => x.id === b.dataset.stOpen);
  if (!ent) return;
  window.teleoff.revealPath(ent.file || ent.command).then((r) => {
    if (!r || !r.ok) toast('Не удалось открыть папку с программой');
  }, () => toast('Не удалось открыть папку с программой'));
});
