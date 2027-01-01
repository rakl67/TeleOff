'use strict';

const DNSP = { loaded: false, loading: false, adapters: [], error: '', busy: false };

const IPV4_RE = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

function dnsPanelHtml() {
  return `<div class="mem-grid" id="dnsPanel">${dnsPanelInner()}</div>`;
}

function ensureDnsPanel() {
  if (!DNSP.loaded && !DNSP.loading) loadDnsPanel();
}

async function loadDnsPanel() {
  if (DNSP.loading) return;
  DNSP.loading = true;
  updateDnsPanel();
  let res = null;
  try { res = await window.teleoff.run({ action: 'dns-info' }); } catch (e) { res = { ok: false, error: String(e) }; }
  const r = ((res && res.events) || []).find((e) => e.t === 'result');
  DNSP.loading = false;
  if (res && res.ok && r && r.ok) { DNSP.adapters = r.adapters || []; DNSP.error = ''; }
  else { DNSP.error = (res && res.error) || 'Не удалось узнать текущие DNS-серверы'; }
  DNSP.loaded = true;
  updateDnsPanel();
}

function updateDnsPanel() {
  const el = document.getElementById('dnsPanel');
  if (el) el.innerHTML = dnsPanelInner();
}

function dnsCurText() {
  const list = DNSP.adapters || [];
  if (!list.length) return 'Активных сетевых адаптеров нет.';
  return list.map((a) => {
    const s = (a.servers || []).filter(Boolean);
    return `${a.name}: ${s.length ? s.join(', ') : 'автоматически (DHCP)'}`;
  }).join(' · ');
}

const DNS_PROVIDERS = [
  { id: 'cloudflare', name: 'Cloudflare', country: 'Мир', servers: ['1.1.1.1', '1.0.0.1'], doh: 'https://cloudflare-dns.com/dns-query' },
  { id: 'google', name: 'Google', country: 'Мир', servers: ['8.8.8.8', '8.8.4.4'], doh: 'https://dns.google/dns-query' },
  { id: 'quad9', name: 'Quad9', country: 'Мир', servers: ['9.9.9.9', '149.112.112.112'], doh: 'https://dns.quad9.net/dns-query' },
  { id: 'adguard', name: 'AdGuard (без рекламы)', country: 'Кипр / Мир', servers: ['94.140.14.14', '94.140.15.15'], doh: 'https://dns.adguard-dns.com/dns-query' },
  { id: 'yandex', name: 'Яндекс DNS', country: 'Россия', servers: ['77.88.8.8', '77.88.8.1'], doh: 'https://common.dot.dns.yandex.net/dns-query' },
  { id: 'opendns', name: 'OpenDNS', country: 'США', servers: ['208.67.222.222', '208.67.220.220'], doh: 'https://doh.opendns.com/dns-query' },
];

function dnsIsActive(servers) {
  const first = (servers || [])[0];
  if (!first) return false;
  const list = DNSP.adapters || [];
  if (!list.length) return false;
  return list.every((a) => (a.servers || []).includes(first));
}

function dnsProviderRows() {
  const busy = DNSP.busy || S.running;
  return DNS_PROVIDERS.map((p) => {
    const act = dnsIsActive(p.servers);
    return `<div class="pw-dev">
      <div class="pw-dev-t"><b>${esc(p.name)} <span class="tag">${esc(p.country)}</span></b><span>${esc(p.servers.join(', '))} · шифрование DoH</span></div>
      <button class="btn btn-primary btn-sm" data-act="dns-provider" data-id="${p.id}" ${busy || act ? 'disabled' : ''}>${act ? 'Стоит' : 'Поставить'}</button>
    </div>`;
  }).join('');
}

function dnsPanelInner() {
  if (!DNSP.loaded && DNSP.loading) {
    return '<div class="mem-card glass glass--lite mem-loading"><span class="spinner"></span><span>Смотрю DNS-серверы…</span></div>';
  }
  const p1 = (document.getElementById('dnsP1') || {}).value || '';
  const p2 = (document.getElementById('dnsP2') || {}).value || '';
  const hasBak = (S.backups || []).some((b) => b.id === 'dns_custom');
  const busy = DNSP.busy || S.running;
  const cur = DNSP.error ? esc(DNSP.error) : esc(dnsCurText());
  return `<div class="mem-card glass glass--lite">
      <div class="mem-top">
        <span class="mem-ico">${I.globe}</span>
        <div class="mem-t"><b>DNS по странам и с шифрованием DoH</b><span>Готовые DNS-серверы для разных регионов. DNS-запросы шифруются по HTTPS (DoH) — провайдер не видит, какие сайты вы открываете.</span></div>
      </div>
      <div class="pw-devs">${dnsProviderRows()}</div>
      <div class="mem-advice"><div class="mem-cur">Сейчас: ${cur}</div></div>
    </div>
    <div class="mem-card glass glass--lite">
      <div class="mem-top">
        <span class="mem-ico">${I.globe}</span>
        <div class="mem-t"><b>Свой DNS-сервер</b><span>Пропишите любые DNS-серверы сразу на все активные сетевые адаптеры. Прежние серверы сохранятся для отката.</span></div>
      </div>
      <div class="mem-advice">
        <div class="dns-form">
          <input class="dns-in" id="dnsP1" type="text" inputmode="decimal" maxlength="15" placeholder="Основной DNS, например 1.1.1.1" value="${esc(p1)}" autocomplete="off" spellcheck="false">
          <input class="dns-in" id="dnsP2" type="text" inputmode="decimal" maxlength="15" placeholder="Дополнительный (необязательно)" value="${esc(p2)}" autocomplete="off" spellcheck="false">
        </div>
      </div>
      <div class="mem-actions">
        <button class="btn btn-primary btn-sm" data-act="dns-custom-apply" ${busy ? 'disabled' : ''}>${DNSP.busy ? '<span class="spinner"></span>Ставлю…' : `${I.bolt}Поставить свои DNS`}</button>
        ${hasBak ? `<button class="btn btn-ghost btn-sm" data-act="dns-custom-revert" ${busy ? 'disabled' : ''}>${I.undo}Вернуть прежние DNS</button>` : ''}
        <span class="mem-reboot">DNS-кэш очистится сразу</span>
      </div>
    </div>`;
}

async function dnsProviderApply(id) {
  if (DNSP.busy || S.running) return;
  const p = DNS_PROVIDERS.find((x) => x.id === id);
  if (!p) return;
  if (!(await requireAdmin())) return;
  const ok = await new Promise((resolve) => {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${I.globe}</div>
      <h2>Поставить DNS ${esc(p.name)}?</h2>
      <p>TeleOff пропишет DNS-серверы <b>${esc(p.servers.join(' и '))}</b> (${esc(p.country)}) на все активные сетевые адаптеры и включит шифрование DNS по HTTPS (DoH). Сейчас стоят: <b>${esc(dnsCurText())}</b>.</p>
      <p>Прежние DNS-серверы сохранятся: вернуть их можно кнопкой «Вернуть прежние DNS».</p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" data-c="cancel">Отмена</button>
        <button class="btn btn-primary" data-c="ok">${I.globe}Поставить DNS</button>
      </div>
    </div>`, (act) => { resolve(act === 'ok'); return true; }, { strict: true });
  });
  if (!ok) return;
  if (!(await ensureGate())) return;
  DNSP.busy = p.id;
  updateDnsPanel();
  let res = null;
  try { res = await window.teleoff.run({ action: 'dns-custom', servers: p.servers, doh: p.doh }); } catch (e) { res = { ok: false, error: String(e) }; }
  DNSP.busy = false;
  const evs = (res && res.events) || [];
  const done = evs.find((e) => e.t === 'item-done');
  const okChange = !!(res && res.ok && done && done.failed === 0);
  if (okChange) {
    const changed = (done.changed || 0) > 0;
    await refreshBackups();
    pushLog(changed ? `DNS заменён: ${p.name} (${p.servers.join(', ')})` : `DNS ${p.name} уже стоит`, 'ok');
    toast(changed ? `DNS заменён: ${p.name}` : `DNS ${p.name} уже стоит`);
    renderSidebar();
  } else {
    const bad = evs.find((e) => e.t === 'step' && e.ok === false);
    toast('Не удалось сменить DNS' + (bad ? ': ' + bad.text : (res && res.error ? ': ' + res.error : '')));
  }
  DNSP.loaded = false;
  await loadDnsPanel();
}

async function dnsCustomApply() {
  if (DNSP.busy || S.running) return;
  const p1 = ((document.getElementById('dnsP1') || {}).value || '').trim();
  const p2 = ((document.getElementById('dnsP2') || {}).value || '').trim();
  if (!p1) { toast('Введите основной DNS-сервер'); return; }
  if (!IPV4_RE.test(p1)) { toast('Неверный адрес основного DNS: ' + p1); return; }
  if (p2 && !IPV4_RE.test(p2)) { toast('Неверный адрес дополнительного DNS: ' + p2); return; }
  if (p2 && p2 === p1) { toast('Основной и дополнительный DNS совпадают'); return; }
  const servers = p2 ? [p1, p2] : [p1];
  if (!(await requireAdmin())) return;
  const ok = await new Promise((resolve) => {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${I.globe}</div>
      <h2>Поставить свои DNS?</h2>
      <p>TeleOff пропишет DNS-серверы <b>${esc(servers.join(' и '))}</b> на все активные сетевые адаптеры. Сейчас стоят: <b>${esc(dnsCurText())}</b>.</p>
      <p>Прежние DNS-серверы сохранятся: вернуть их можно кнопкой «Вернуть прежние DNS» или в разделе «Откат и точки».</p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" data-c="cancel">Отмена</button>
        <button class="btn btn-primary" data-c="ok">${I.globe}Поставить DNS</button>
      </div>
    </div>`, (act) => { resolve(act === 'ok'); return true; }, { strict: true });
  });
  if (!ok) return;
  if (!(await ensureGate())) return;
  DNSP.busy = true;
  updateDnsPanel();
  let res = null;
  try { res = await window.teleoff.run({ action: 'dns-custom', servers }); } catch (e) { res = { ok: false, error: String(e) }; }
  DNSP.busy = false;
  const evs = (res && res.events) || [];
  const done = evs.find((e) => e.t === 'item-done');
  const okChange = !!(res && res.ok && done && done.failed === 0);
  if (okChange) {
    const changed = (done.changed || 0) > 0;
    await refreshBackups();
    pushLog(changed ? `DNS заменён на ${servers.join(', ')}` : `DNS ${servers.join(', ')} уже стоит`, 'ok');
    toast(changed ? `DNS заменён на ${servers.join(', ')}` : `DNS ${servers.join(', ')} уже стоит`);
    renderSidebar();
  } else {
    const bad = evs.find((e) => e.t === 'step' && e.ok === false);
    toast('Не удалось сменить DNS' + (bad ? ': ' + bad.text : (res && res.error ? ': ' + res.error : '')));
  }
  DNSP.loaded = false;
  await loadDnsPanel();
}

async function dnsCustomRevert() {
  if (DNSP.busy || S.running) return;
  if (!(await requireAdmin())) return;
  const bak = (S.backups || []).find((b) => b.id === 'dns_custom');
  if (!bak) { toast('Возвращать нечего'); return; }
  if (!(await confirmRevert(['dns_custom'], false))) return;
  await runSequence([{ action: 'revert', ids: ['dns_custom'] }], { returnView: S.view, toast: (ok) => ok ? 'DNS возвращены как было' : 'Завершено с ошибками' });
  DNSP.loaded = false;
  await loadDnsPanel();
}

document.addEventListener('input', (e) => {
  const t = e.target;
  if (!t || !t.classList || !t.classList.contains('dns-in')) return;
  t.value = t.value.replace(/[^\d.]/g, '');
});
