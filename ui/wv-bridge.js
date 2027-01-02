(function () {
  var wv = window.chrome && window.chrome.webview;
  if (!wv) return;

  var seq = 0;
  var pending = {};
  var listeners = [];

  function deliver(m) {
    if (!m || typeof m !== 'object') return;
    if (m.ev) {
      for (var i = 0; i < listeners.length; i++) {
        try { listeners[i](m.ev); } catch (err) { console.error(err); }
      }
      return;
    }
    if (m.rid && pending[m.rid]) {
      var r = pending[m.rid];
      delete pending[m.rid];
      r(m.result);
    }
  }

  wv.addEventListener('message', function (e) { deliver(e.data); });

  function call(method, args) {
    return new Promise(function (resolve) {
      var id = ++seq;
      pending[id] = resolve;
      wv.postMessage({ id: id, method: method, args: args || {} });
    });
  }

  window.teleoff = {
    init: function () { return call('init'); },
    run: function (req) { return call('run', { req: req }); },
    listBackups: function () { return call('listBackups'); },
    listSnapshots: function () { return call('listSnapshots'); },
    createSnapshot: function (name, states, auto) { return call('createSnapshot', { name: name, states: states, auto: !!auto }); },
    deleteSnapshot: function (id) { return call('deleteSnapshot', { id: id }); },
    exportSnapshot: function (id) { return call('exportSnapshot', { id: id }); },
    importSnapshot: function () { return call('importSnapshot'); },
    ping: function () { return call('ping'); },
    onEvent: function (cb) {
      listeners.push(cb);
      return function () { var i = listeners.indexOf(cb); if (i >= 0) listeners.splice(i, 1); };
    },
    relaunchAdmin: function () { return call('relaunchAdmin'); },
    reboot: function () { return call('reboot'); },
    openRestore: function () { return call('openRestore'); },
    checkUpdate: function () { return call('checkUpdate'); },
    installUpdate: function (url) { return call('installUpdate', { url: url }); },
    revealPath: function (path) { return call('revealPath', { path: path }); },
    win: function (a) { return call('win', { a: a }); },
  };

  function addControls() {
    document.documentElement.classList.add('wv');
    if (document.querySelector('.wv-win')) return;
    var box = document.createElement('div');
    box.className = 'wv-win';
    box.innerHTML =
      '<button data-w="min" title="Свернуть"><svg viewBox="0 0 12 12"><path d="M2 6h8" stroke="currentColor" stroke-width="1.2" fill="none"/></svg></button>' +
      '<button data-w="max" title="Развернуть"><svg viewBox="0 0 12 12"><rect x="2.2" y="2.2" width="7.6" height="7.6" rx="1" stroke="currentColor" stroke-width="1.1" fill="none"/></svg></button>' +
      '<button data-w="close" class="close" title="Закрыть"><svg viewBox="0 0 12 12"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7" stroke="currentColor" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg></button>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-w]');
      if (b) window.teleoff.win(b.getAttribute('data-w'));
    });
  }
  if (document.body) addControls(); else document.addEventListener('DOMContentLoaded', addControls);

  var EDGE = 6;
  var CUR = { l: 'ew-resize', r: 'ew-resize', t: 'ns-resize', b: 'ns-resize', tl: 'nwse-resize', br: 'nwse-resize', tr: 'nesw-resize', bl: 'nesw-resize' };
  var curEdge = '';

  function edgeAt(x, y) {
    var w = window.innerWidth, h = window.innerHeight;
    var l = x <= EDGE, r = x >= w - EDGE, t = y <= EDGE, b = y >= h - EDGE;
    if (!l && !r && !t && !b) return '';
    return (t ? 't' : b ? 'b' : '') + (l ? 'l' : r ? 'r' : '');
  }
  function isMaxed() {
    try {
      return window.outerWidth >= window.screen.availWidth - 2 && window.outerHeight >= window.screen.availHeight - 2;
    } catch (err) { return false; }
  }
  function setEdge(ed) {
    if (ed === curEdge) return;
    curEdge = ed;
    document.documentElement.style.cursor = ed ? CUR[ed] : '';
  }

  document.addEventListener('mousemove', function (e) {
    setEdge(isMaxed() ? '' : edgeAt(e.clientX, e.clientY));
  }, true);
  document.addEventListener('mouseleave', function () { setEdge(''); });
  document.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    var ed = isMaxed() ? '' : edgeAt(e.clientX, e.clientY);
    if (!ed) return;
    e.preventDefault();
    e.stopPropagation();
    document.documentElement.style.cursor = CUR[ed] || '';
    window.teleoff.win('resize-' + ed).then(function () { setEdge(''); });
  }, true);

  document.addEventListener('mousedown', function (e) {
    if (e.button !== 0) return;
    if (e.target.closest('.wv-win') || e.target.closest('button') || e.target.closest('input')) return;
    if (e.target.closest('.topbar')) {
      if (e.detail >= 2) { window.teleoff.win('max'); return; }
      document.documentElement.classList.add('dragging');
      window.teleoff.win('drag').then(function () {
        document.documentElement.classList.remove('dragging');
      });
    }
  });
})();
