'use strict';

/* ───────────────────────── проверка задержки ───────────────────────── */
const PG = { status: 'idle', data: null, error: '', seq: 0, auto: false, applyingId: '', autoBusy: false };
try { PG.auto = localStorage.getItem('teleoff_ping_auto') === '1'; } catch (e) { }

const PQ = [
  { max: 30, cls: 'q-great', label: 'Отлично' },
  { max: 70, cls: 'q-good', label: 'Хорошо' },
  { max: 120, cls: 'q-mid', label: 'Средне' },
  { max: Infinity, cls: 'q-bad', label: 'Медленно' },
];
const pqOf = (ms) => PQ.find((q) => ms <= q.max) || PQ[3];
const fmtMs = (v) => { const n = Math.round(Number(v) * 10) / 10; return String(n).replace('.', ','); };

const RD_ANG = { gateway: -90, cloudflare: 230, google: 310, quad9: 135, yandex: 45 };
const PO_NAMES = { gateway: 'Роутер', cloudflare: 'Cloudflare', google: 'Google', quad9: 'Quad9', yandex: 'Яндекс DNS' };
const PO_ORDER = ['gateway', 'cloudflare', 'google', 'quad9', 'yandex'];
const RD_COLOR = { 'q-great': '#8be0c0', 'q-good': '#c7b5ff', 'q-mid': '#ffcf8a', 'q-bad': '#ff86a3' };

// Какие адреса ставить для каждого DNS-сервера.
const DNS_PROVIDERS = {
  cloudflare: { name: 'Cloudflare', servers: ['1.1.1.1', '1.0.0.1'] },
  google: { name: 'Google', servers: ['8.8.8.8', '8.8.4.4'] },
  quad9: { name: 'Quad9', servers: ['9.9.9.9', '149.112.112.112'] },
  yandex: { name: 'Яндекс DNS', servers: ['77.88.8.8', '77.88.8.1'] },
};

// Что сейчас стоит в системе: узнаём по первым адресам из последней проверки.
function dnsCurrent(data) {
  const cur = (data && data.current) || [];
  if (!cur.length) return { id: '', label: 'не определены', servers: [] };
  for (const id of Object.keys(DNS_PROVIDERS)) {
    if (cur.indexOf(DNS_PROVIDERS[id].servers[0]) >= 0) return { id, label: DNS_PROVIDERS[id].name, servers: cur };
  }
  return { id: 'custom', label: cur.join(', '), servers: cur };
}

function enterPing() {
  if (PG.status === 'running') return;
  if (!PG.data) runPing();
}

async function runPing() {
  if (PG.status === 'running') return;
  PG.status = 'running';
  PG.data = null;
  PG.error = '';
  PG.seq++;
  const my = PG.seq;
  if (S.view.name === 'ping') renderPing(false);
  let res = null;
  try { res = await window.teleoff.ping(); } catch (e) { res = { ok: false, error: String(e) }; }
  if (my !== PG.seq) return;
  if (res && res.ok) { PG.data = res; PG.status = 'done'; }
  else { PG.status = 'error'; PG.error = (res && res.error) || 'Не удалось проверить задержку'; }
  if (S.view.name === 'ping') renderPing(false);
  if (PG.status === 'done' && PG.auto) maybeAutoDns();
}

function pingBest(data) {
  const ts = (data && data.targets) || [];
  const dns = ts.filter((t) => t.kind === 'dns' && typeof t.avg === 'number').sort((a, b) => a.avg - b.avg);
  const gw = ts.find((t) => t.id === 'gateway' && typeof t.avg === 'number') || null;
  return { ts, dns, gw, best: dns[0] || null };
}

function pingSpark(times) {
  if (!times || !times.length) return '';
  const W = 120, H = 28, pad = 4;
  const mn = Math.min(...times), mx = Math.max(...times);
  const span = Math.max(4, mx - mn);
  const n = times.length;
  const pts = times.map((v, i) => {
    const x = n === 1 ? W / 2 : pad + (i * (W - pad * 2)) / (n - 1);
    const y = H - pad - ((v - mn) / span) * (H - pad * 2);
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  });
  const line = pts.map((p) => p.join(',')).join(' ');
  const area = `${pts[0][0]},${H} ${line} ${pts[pts.length - 1][0]},${H}`;
  return `<svg class="pc-spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polygon class="pc-area" points="${area}"/><polyline points="${line}"/></svg>`;
}

function pingCard(t, isBest, curId) {
  const has = typeof t.avg === 'number';
  const q = has ? pqOf(t.avg) : null;
  const cls = has ? q.cls : 'q-bad';
  const lossPct = Math.round(((t.lost || 0) / Math.max(1, t.sent || 5)) * 100);
  const bar = has ? Math.min(100, Math.max(8, Math.round(t.avg / 1.5))) : 0;
  const hostTxt = t.kind === 'gateway' ? `роутер · ${t.host}` : `DNS · ${t.ip || t.host}`;
  const isCur = t.kind === 'dns' && !!DNS_PROVIDERS[t.id] && curId === t.id;
  let action = '';
  if (t.kind === 'dns' && DNS_PROVIDERS[t.id]) {
    const busy = !!PG.applyingId;
    if (isCur) action = `<button class="pc-apply cur" disabled>${I.check}Стоит сейчас</button>`;
    else if (PG.applyingId === t.id) action = `<button class="pc-apply" disabled><span class="spinner"></span>Ставлю…</button>`;
    else action = `<button class="pc-apply" data-act="ping-dns-one" data-id="${t.id}" ${busy ? 'disabled' : ''}>${I.bolt}Применить</button>`;
  }
  return `<div class="ping-card glass glass--lite ${cls}${isBest ? ' best' : ''}${isCur ? ' current' : ''}">
    <div class="pc-top"><span class="pc-name">${esc(t.name)}</span>${isBest ? '<span class="pc-tag">лучший</span>' : ''}</div>
    <div class="pc-host">${esc(hostTxt)}</div>
    <div class="pc-val"><b>${has ? fmtMs(t.avg) : '—'}</b><small>мс</small></div>
    <div class="pc-bar"><i style="width:${bar}%"></i></div>
    <div class="pc-meta"><span>${has ? `разброс ${fmtMs(t.jitter || 0)} мс` : 'нет ответа'}</span><span>потери ${lossPct}%</span></div>
    ${has ? pingSpark(t.times || []) : ''}
    ${action}
  </div>`;
}

// Радиус точки на радаре: ближе к центру — быстрее ответ.
// 0–30 мс занимают основную часть шкалы, дальше — сжатые зоны «хорошо» и «средне».
function rdRadius(t, running) {
  if (running) return t.id === 'gateway' ? 32 : 96;
  if (!t || typeof t.avg !== 'number') return 96;
  const ms = Math.max(0, t.avg);
  if (ms <= 30) return 26 + 104 * (ms / 30);
  if (ms <= 70) return 130 + 10 * ((ms - 30) / 40);
  if (ms <= 120) return 140 + 10 * ((ms - 70) / 50);
  return 150;
}

function pingOrbit() {
  const running = PG.status === 'running';
  const data = PG.data;
  const ts = (data && data.targets) || [];
  const bestId = data ? (pingBest(data).best || {}).id || '' : '';
  const byId = {};
  for (const t of ts) byId[t.id] = t;

  const HUB = { x: 170, y: 130 };
  const POS = {
    gateway: { x: 170, y: 48, r: 19 },
    cloudflare: { x: 78, y: 86, r: 26, nameX: 78, nameY: 40 },
    google: { x: 262, y: 86, r: 26, nameX: 262, nameY: 40 },
    quad9: { x: 80, y: 188, r: 26, nameX: 80, nameY: 234 },
    yandex: { x: 260, y: 188, r: 26, nameX: 260, nameY: 234 },
  };
  const COL = { 'q-great': '#8be0c0', 'q-good': '#c7b5ff', 'q-mid': '#ffcf8a', 'q-bad': '#ff86a3' };

  let defs = `<radialGradient id="nhGrad" cx=".35" cy=".28" r=".95"><stop offset="0" stop-color="#d9c9ff"/><stop offset=".55" stop-color="#5b3df5"/><stop offset="1" stop-color="#2a167a"/></radialGradient>
    <radialGradient id="nhGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#7c5cff" stop-opacity=".34"/><stop offset="1" stop-color="#7c5cff" stop-opacity="0"/></radialGradient>`;
  let threads = '', nodes = '';
  const order = ['gateway', 'cloudflare', 'google', 'quad9', 'yandex'];
  order.forEach((id, idx) => {
    const p = POS[id];
    const t = byId[id];
    const has = !!(t && typeof t.avg === 'number');
    let cls = 'none', col = '#8a82a6';
    if (running) { cls = 'wait'; col = '#b9a4ff'; }
    else if (has) { cls = pqOf(t.avg).cls; col = COL[cls]; }
    else if (t) { cls = 'q-bad'; col = COL['q-bad']; }

    // изогнутая светящаяся нить от центра к узлу
    const dx = p.x - HUB.x, dy = p.y - HUB.y, d = Math.hypot(dx, dy) || 1;
    const ux = dx / d, uy = dy / d;
    const sx = HUB.x + ux * 32, sy = HUB.y + uy * 32;
    const ex = p.x - ux * (p.r + 3), ey = p.y - uy * (p.r + 3);
    const mx = (sx + ex) / 2, my = (sy + ey) / 2;
    const bow = id === 'gateway' ? 7 : 13;
    const qx = mx - uy * bow, qy = my + ux * bow;
    const path = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${qx.toFixed(1)} ${qy.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
    defs += `<linearGradient id="tg-${id}" gradientUnits="userSpaceOnUse" x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}"><stop offset="0" stop-color="${col}" stop-opacity=".06"/><stop offset=".55" stop-color="${col}" stop-opacity=".42"/><stop offset="1" stop-color="${col}" stop-opacity=".9"/></linearGradient>`;
    const dur = (2.3 + idx * 0.5).toFixed(2);
    threads += `<path class="nd-thread" d="${path}" stroke="url(#tg-${id})"/>` +
      `<g class="nd-spark" opacity="${running ? '.95' : '.75'}"><circle r="5" fill="${col}" opacity=".3"/><circle r="2" fill="#fff"/><animateMotion dur="${dur}s" begin="-${(idx * 0.6).toFixed(2)}s" repeatCount="indefinite" path="${path}"/></g>`;

    // узел: стеклянный кружок с дугой скорости и числом внутри
    const g = id === 'gateway';
    const arc = running || !has ? 0 : Math.max(6, Math.min(100, 100 - t.avg * 0.7));
    const valTxt = has ? fmtMs(t.avg) : (running ? '…' : '—');
    const isBest = !running && id === bestId;
    nodes += `<g class="nd ${cls}${isBest ? ' best' : ''}" transform="translate(${p.x} ${p.y})" style="animation-delay:${(0.08 + idx * 0.07).toFixed(2)}s;color:${col}">
      <circle class="nd-halo" r="${p.r + 9}"/>
      ${isBest ? `<circle class="nd-best" r="${p.r + 5}"/>` : ''}
      <circle class="nd-disc" r="${p.r}"/>
      ${arc > 0 ? `<circle class="nd-arc" r="${p.r}" pathLength="100" stroke-dasharray="${arc.toFixed(1)} 100" transform="rotate(-90)"/>` : ''}
      <text class="nd-val" y="${g ? 4 : 1}"${g ? ' style="font-size:11.5px"' : ''}>${valTxt}</text>
      ${g ? '' : '<text class="nd-unit" y="12.5">мс</text>'}
    </g>`;
    const nm = PO_NAMES[id];
    nodes += g
      ? `<text class="nd-name" x="${p.x + 27}" y="${p.y + 4}" text-anchor="start">${esc(nm)}</text>`
      : `<text class="nd-name${isBest ? ' best' : ''}" x="${p.nameX}" y="${p.nameY}" text-anchor="middle">${esc(nm)}</text>`;
  });

  return `<svg class="nd-svg" viewBox="0 0 340 252" aria-hidden="true">
    <defs>${defs}</defs>
    ${threads}
    <g class="nd-hub" transform="translate(${HUB.x} ${HUB.y})">
      ${running ? '<circle class="nd-wave" r="29"/><circle class="nd-wave w2" r="29"/>' : ''}
      <circle r="52" fill="url(#nhGlow)"/>
      <circle class="nd-hub-ring" r="33"/>
      <circle class="nd-hub-disc" r="28"/>
      <text class="nd-hub-t" y="3.5">вы</text>
    </g>
    ${nodes}
  </svg>`;
}
function renderPing(anim) {
  const running = PG.status === 'running';
  const data = PG.data;
  const done = PG.status === 'done' && !!data;
  const a = done ? pingBest(data) : { ts: [], dns: [], gw: null, best: null };
  const best = a.best;

  let read = '';
  if (running) {
    read = `<div class="eyebrow">Измеряю задержку</div>
      <div class="ping-wait"><span class="ping-spin"></span><span>Отправляю пакеты роутеру и DNS-серверам…</span></div>
      <p class="ping-hint">Обычно занимает около 2 секунд. TeleOff ничего не меняет — только проверяет.</p>`;
  } else if (PG.status === 'error') {
    read = `<div class="eyebrow">Проверка задержки</div>
      <div class="ping-lead">Не удалось выполнить проверку.</div>
      <div class="ping-advice">${esc(PG.error)}</div>`;
  } else if (done && best) {
    const q = pqOf(best.avg);
    const parts = [];
    if (a.gw) parts.push(`До роутера <b>${fmtMs(a.gw.avg)} мс</b>.`);
    else parts.push('Роутер не ответил.');
    parts.push(`Лучший DNS — <b>${esc(best.name)}</b> (${esc(best.host)}): ${fmtMs(best.avg)} мс.`);
    const lostTotal = a.dns.reduce((s, t) => s + (t.lost || 0), 0);
    const lossy = lostTotal >= 2;
    if (lossy) parts.push('Есть потери пакетов.');
    const adv = [];
    if (a.gw && a.gw.avg >= 30) adv.push(`Роутер отвечает медленно (${fmtMs(a.gw.avg)} мс). Скорее всего, дело в Wi-Fi или локальной сети, а не у провайдера.`);
    else if (a.gw && (a.gw.jitter || 0) >= 20) adv.push('Задержка до роутера сильно скачет — соединение с роутером нестабильно.');
    if (best.id !== 'cloudflare') {
      const cf = a.dns.find((t) => t.id === 'cloudflare');
      if (cf) {
        const d = Math.round((cf.avg - best.avg) * 10) / 10;
        if (d >= 3) adv.push(`Пункт «Быстрый DNS» в разделе «Сеть» ставит Cloudflare — здесь он на ${fmtMs(d)} мс медленнее, чем ${esc(best.name)}.`);
      }
    }
    if (lossy) adv.push('Потери пакетов — признак нестабильного соединения. Проверьте Wi-Fi или кабель.');
    const cur = dnsCurrent(data);
    const prov = DNS_PROVIDERS[best.id];
    const same = !!prov && cur.id === best.id;
    const dnsBox = prov ? `<div class="ping-dns${same ? ' same' : ''}">
        <div class="pd-text">
          <b>${same ? `В системе уже стоит DNS ${esc(prov.name)}` : `Сейчас в системе: DNS ${esc(cur.label)}`}</b>
          <span>${same ? 'Это самый быстрый сервер по проверке — менять нечего.' : (PG.applyingId ? 'Ставлю DNS на сетевые адаптеры…' : `TeleOff может поставить самый быстрый DNS — ${esc(prov.name)} (${esc(prov.servers.join(', '))}). Прежние серверы сохранятся для отката.`)}</span>
        </div>
        ${same ? '' : `<button class="btn btn-primary btn-sm" data-act="ping-dns" ${PG.applyingId ? 'disabled' : ''}>${PG.applyingId ? '<span class="spinner"></span>Ставлю…' : `${I.bolt}Поставить DNS ${esc(prov.name)}`}</button>`}
        <label class="pd-auto" title="После каждой проверки ставить самый быстрый DNS, если он отличается от текущего">
          <span class="switch"><input type="checkbox" id="pingAuto" ${PG.auto ? 'checked' : ''}><span class="tr"></span></span>
          <span>Ставить автоматически</span>
        </label>
      </div>` : '';
    read = `<div class="eyebrow">Лучший DNS</div>
      <div class="ping-score">
        <div class="ping-big">${fmtMs(best.avg)}<small>мс</small></div>
        <span class="ping-chip ${q.cls}">${q.label}</span>
      </div>
      <div class="ping-lead">${parts.join(' ')}</div>
      ${adv.length ? `<div class="ping-advice">${adv.join(' ')}</div>` : ''}
      ${dnsBox}`;
  } else if (done) {
    read = `<div class="eyebrow">Проверка задержки</div>
      <div class="ping-score"><div class="ping-big">—</div><span class="ping-chip q-bad">Нет ответа</span></div>
      <div class="ping-lead">Ни один сервер не ответил на запрос.</div>
      <div class="ping-advice">Проверьте подключение к интернету и попробуйте ещё раз.</div>`;
  } else {
    read = `<div class="eyebrow">Проверка задержки</div>
      <div class="ping-lead">Нажмите «Проверить», чтобы измерить отклик сети.</div>`;
  }

  let cards = '';
  if (running) {
    cards = Array.from({ length: 5 }, () => '<div class="ping-card ping-skel glass glass--lite"><i></i><i></i><i></i></div>').join('');
  } else if (done) {
    const curId = dnsCurrent(data).id;
    cards = PO_ORDER.map((id) => {
      const t = a.ts.find((x) => x.id === id);
      return t ? pingCard(t, !!(best && best.id === id), curId) : '';
    }).join('');
  }

  const notes = `<div class="ping-notes glass glass--lite">
    <div class="pn-list">
      <div class="pn-row"><span class="pn-dot"></span><span><b>Роутер</b> — первый шаг до интернета. До 10 мс — Wi-Fi или кабель в порядке. Больше 30 мс — проблема в локальной сети.</span></div>
      <div class="pn-row"><span class="pn-dot"></span><span><b>DNS-серверы</b> — до 30 мс отлично, до 70 хорошо, больше 120 — медленно. Самый быстрый лучше выбрать в разделе «Сеть».</span></div>
      <div class="pn-row"><span class="pn-dot"></span><span><b>Разброс</b> — разница между самым быстрым и медленным ответом. До 5 мс — ровно, больше 20 мс — скачки.</span></div>
      <div class="pn-row"><span class="pn-dot"></span><span><b>Потери</b> — доля пакетов без ответа. 0 % — норма, много пропусков — сеть нестабильна. Один пропуск часто значит лишь ограничение ответов на ping.</span></div>
    </div>
    <button class="btn btn-ghost btn-sm" data-nav="sec:network">${I.globe}Раздел «Сеть»</button>
  </div>`;

  $('#main').innerHTML = `<div class="view${anim ? ' anim' : ''}">
    <div class="page-head">
      <div>
        <div class="page-title">Проверка задержки</div>
        <div class="page-sub">Замеряю отклик роутера и популярных DNS-серверов. Видно, где задержка — в Wi-Fi или у провайдера, и какой DNS отвечает быстрее.</div>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary btn-sm" id="pingBtn" data-act="ping-run" ${running ? 'disabled' : ''}>${running ? '<span class="spinner"></span>Измеряю…' : `${I.restart}Проверить`}</button>
      </div>
    </div>
    <div class="ping-hero glass">
      <div class="ping-orbit-wrap">${pingOrbit()}</div>
      <div class="ping-read">${read}</div>
    </div>
    ${cards ? `<div class="ping-cards">${cards}</div>` : ''}
    ${notes}
  </div>`;
  ensureFlowLoop();
}

/* ───────────────────────── замена DNS ───────────────────────── */
function confirmDns(provId) {
  const prov = DNS_PROVIDERS[provId];
  const t = ((PG.data && PG.data.targets) || []).find((x) => x.id === provId);
  const cur = dnsCurrent(PG.data);
  const ms = t && typeof t.avg === 'number' ? ` ответил за ${fmtMs(t.avg)} мс` : '';
  return new Promise((resolve) => {
    openModal(`<div class="dialog glass">
      <div class="dialog-ico">${I.globe}</div>
      <h2>Поставить DNS ${esc(prov.name)}?</h2>
      <p>TeleOff пропишет DNS-серверы <b>${esc(prov.servers.join(' и '))}</b> на активные сетевые адаптеры. Сейчас стоят: <b>${esc(cur.label)}</b>.</p>
      <p>${esc(prov.name)}${ms} по последней проверке. Прежние DNS-серверы сохранятся: вернуть их можно кнопкой «Вернуть» в разделе «Откат и точки».</p>
      <div class="dialog-actions">
        <button class="btn btn-ghost" data-c="cancel">Отмена</button>
        <button class="btn btn-primary" data-c="ok">${I.globe}Поставить DNS</button>
      </div>
    </div>`, (act) => { resolve(act === 'ok'); return true; }, { strict: true });
  });
}

async function applyDns(provId, auto) {
  if (PG.applyingId) return;
  const prov = DNS_PROVIDERS[provId];
  if (!prov) { if (!auto) toast('Сначала проверьте задержку'); return; }
  const cur = dnsCurrent(PG.data);
  if (cur.id === provId) { if (!auto) toast(`DNS ${prov.name} уже стоит`); return; }
  if (!S.admin) { if (!auto) await requireAdmin(); return; }
  if (!auto && !(await confirmDns(provId))) return;
  if (!(await ensureGate())) return;
  PG.applyingId = provId;
  if (S.view.name === 'ping') renderPing(false);
  let res = null;
  try { res = await window.teleoff.run({ action: 'dns-best', provider: provId, name: prov.name, servers: prov.servers }); } catch (e) { res = { ok: false, error: String(e) }; }
  PG.applyingId = '';
  const evs = (res && res.events) || [];
  const done = evs.find((e) => e.t === 'item-done');
  const okChange = !!(res && res.ok && done && done.failed === 0);
  if (okChange) {
    const changed = (done.changed || 0) > 0;
    await refreshBackups();
    if (PG.data) PG.data.current = prov.servers.slice();
    pushLog(changed ? `DNS заменён на ${prov.name} (${prov.servers.join(', ')})` : `DNS ${prov.name} уже стоял`, 'ok');
    toast(changed ? `DNS заменён на ${prov.name}` : `DNS ${prov.name} уже стоит`);
    renderSidebar();
  } else {
    const bad = evs.find((e) => e.t === 'step' && e.ok === false);
    toast('Не удалось сменить DNS' + (bad ? ': ' + bad.text : (res && res.error ? ': ' + res.error : '')));
  }
  if (S.view.name === 'ping') renderPing(false);
}

function applyBestDns(auto) {
  const best = PG.data ? pingBest(PG.data).best : null;
  if (!best || !DNS_PROVIDERS[best.id]) { if (!auto) toast('Сначала проверьте задержку'); return Promise.resolve(); }
  return applyDns(best.id, auto);
}

function maybeAutoDns() {
  if (!PG.auto || PG.autoBusy) return;
  const best = PG.data ? pingBest(PG.data).best : null;
  const prov = best ? DNS_PROVIDERS[best.id] : null;
  if (!best || !prov) return;
  if (dnsCurrent(PG.data).id === best.id) return;
  if (!S.admin) { toast('Для автозамены DNS нужны права администратора'); return; }
  PG.autoBusy = true;
  applyBestDns(true).then(() => { PG.autoBusy = false; }, () => { PG.autoBusy = false; });
}

document.addEventListener('change', (e) => {
  const t = e.target;
  if (!t || t.id !== 'pingAuto') return;
  PG.auto = !!t.checked;
  try { localStorage.setItem('teleoff_ping_auto', PG.auto ? '1' : '0'); } catch (err) { }
  toast(PG.auto ? 'Автозамена DNS включена' : 'Автозамена DNS выключена');
  if (PG.auto) maybeAutoDns();
});

/* ───────────────────────── живой поток (canvas) ───────────────────────── */
const PF = { raf: 0, last: 0, t: 0, parts: null };

function pfParts() {
  if (PF.parts) return PF.parts;
  PF.parts = [];
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 18; i++) {
    PF.parts.push({ x: rnd(), y: rnd(), r: 0.6 + rnd() * 1.2, sp: 0.012 + rnd() * 0.03, ph: rnd() * 6.28, sw: 0.02 + rnd() * 0.05, a: 0.22 + rnd() * 0.4 });
  }
  return PF.parts;
}

function ensureFlowLoop() {
  const cv = document.getElementById('pingFlow');
  if (!cv) { PF.raf = 0; return; }
  if (!PF.raf) PF.raf = requestAnimationFrame(pfFrame);
}

function pfFrame(now) {
  const cv = document.getElementById('pingFlow');
  if (!cv || S.view.name !== 'ping') { PF.raf = 0; return; }
  PF.raf = requestAnimationFrame(pfFrame);
  if (document.hidden || window.__teleoffPaused) { PF.last = 0; return; }
  pfDraw(cv, now);
}

function pfRibbon(ctx, ch, cw, L, t) {
  const pts = [];
  for (let x = -16; x <= cw + 16; x += 8) {
    const y = ch * L.base + L.amp * Math.sin(x * L.w1 + t * L.sp1 + L.ph) + L.amp * 0.42 * Math.sin(x * L.w2 + t * L.sp2 + L.ph * 1.7);
    pts.push([x, y]);
  }
  const bottom = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const x = pts[i][0];
    const th = L.thick + Math.sin(x * 0.021 - t * 0.8 + L.ph) * 9;
    bottom.push([x, pts[i][1] + th]);
  }
  const trace = (arr) => {
    for (let i = 1; i < arr.length - 1; i++) {
      const mx = (arr[i][0] + arr[i + 1][0]) / 2, my = (arr[i][1] + arr[i + 1][1]) / 2;
      ctx.quadraticCurveTo(arr[i][0], arr[i][1], mx, my);
    }
    const last = arr[arr.length - 1];
    ctx.lineTo(last[0], last[1]);
  };
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  trace(pts);
  const firstB = bottom[0];
  ctx.lineTo(firstB[0], firstB[1]);
  trace(bottom);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, ch * 0.25, 0, ch);
  g.addColorStop(0, 'rgba(' + L.col + ',' + (L.a * L.boost).toFixed(3) + ')');
  g.addColorStop(0.55, 'rgba(' + L.col + ',' + (L.a * 0.35).toFixed(3) + ')');
  g.addColorStop(1, 'rgba(' + L.col + ',0)');
  ctx.fillStyle = g;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  trace(pts);
  ctx.strokeStyle = 'rgba(' + L.col + ',' + Math.min(1, L.a * 2.6).toFixed(3) + ')';
  ctx.lineWidth = 1.2;
  ctx.shadowColor = 'rgba(' + L.col + ',.9)';
  ctx.shadowBlur = 12;
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function pfDraw(cv, now) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = cv.clientWidth || 330, ch = cv.clientHeight || 190;
  if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) {
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  }
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const dt = Math.min(0.05, (now - (PF.last || now)) / 1000);
  PF.last = now;
  const running = PG.status === 'running';
  PF.t += dt * (running ? 2.6 : 0.5);
  const t = PF.t;
  ctx.clearRect(0, 0, cw, ch);

  const best = PG.data ? pingBest(PG.data).best : null;
  const q = best ? pqOf(best.avg) : null;
  const mainCol = q ? ({ 'q-great': '124,226,198', 'q-good': '167,139,250', 'q-mid': '255,207,138', 'q-bad': '255,134,163' })[q.cls] : '167,139,250';

  const glow = ctx.createRadialGradient(cw * 0.25, ch * 0.3, 0, cw * 0.25, ch * 0.3, cw * 0.85);
  glow.addColorStop(0, 'rgba(124,92,255,.20)');
  glow.addColorStop(1, 'rgba(124,92,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, cw, ch);

  const boost = running ? 1.35 : 1;
  pfRibbon(ctx, ch, cw, { base: 0.52, amp: 17, ph: 0.4, w1: 0.026, w2: 0.055, sp1: 1.0, sp2: -1.5, col: '124,92,255', a: 0.26, thick: 30, boost: boost }, t);
  pfRibbon(ctx, ch, cw, { base: 0.60, amp: 21, ph: 1.9, w1: 0.019, w2: 0.044, sp1: -0.8, sp2: 1.2, col: mainCol, a: 0.30, thick: 36, boost: boost }, t);
  pfRibbon(ctx, ch, cw, { base: 0.68, amp: 13, ph: 3.3, w1: 0.032, w2: 0.063, sp1: 1.4, sp2: 0.9, col: '230,168,255', a: 0.18, thick: 22, boost: boost }, t);

  const parts = pfParts();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of parts) {
    const yy = ((p.y - t * p.sp * (running ? 1.6 : 1)) % 1 + 1) % 1;
    const xx = ((p.x + Math.sin(t * p.sw + p.ph) * 0.03) % 1 + 1) % 1;
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(t * (running ? 1.4 : 0.7) + p.ph));
    ctx.fillStyle = 'rgba(230,220,255,' + (p.a * tw).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(xx * cw, yy * ch, p.r, 0, 6.2832);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
}
