/* IX – języki aplikacji: polski (oryginał), niemiecki, angielski.
   Teksty w kodzie zostają po polsku. Ten plik tłumaczy ekran na bieżąco według słownika ix-dict.js: [polski, niemiecki, angielski].
   {0}, {1}… w słowniku oznaczają zmienne, np. "Usunięto {0}". Przełącznik pojawia się w elemencie z atrybutem data-ix-lang.
   Gdy teksty w kodzie nie są po polsku, ustaw wcześniej window.IX_SRC = 'de'.
   Nie tłumaczy pól wpisywania ani elementów z atrybutem data-ix-raw. Ładuj przed kodem aplikacji. */
(function () {
  'use strict';
  var ALL = ['pl', 'de', 'en'], KEY = 'ix-lang';
  function choose() {
    var q = /[?&]lang=(pl|de|en)\b/.exec(location.search); if (q) return q[1];
    try { var s = localStorage.getItem(KEY); if (ALL.indexOf(s) >= 0) return s; } catch (e) { }
    var l = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < l.length; i++) { var c = l[i].slice(0, 2).toLowerCase(); if (ALL.indexOf(c) >= 0) return c; }
    return 'en';
  }
  var SRC = window.IX_SRC || 'pl', K = ALL.indexOf(SRC), lang = choose(), N = ALL.indexOf(lang), ON = lang !== SRC, D = new Map(), P = [], seen = new Map(), missing = new Set();
  var norm = function (s) { return s.replace(/\s+/g, ' ').trim(); };
  (window.IX_DICT || []).forEach(function (r) {
    var k = norm(r[K]), v = r[N]; if (v == null) return;
    if (/\{\d\}/.test(k)) {
      var ids = [], re = k.split(/(\{\d\})/).map(function (x) { if (/^\{\d\}$/.test(x)) { ids.push(x); return '([\\s\\S]*?)'; } return x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('');
      P.push([new RegExp('^' + re + '$'), ids, v, k.replace(/\{\d\}/g, '').length]);
    } else D.set(k, v);
  });
  P.sort(function (a, b) { return b[3] - a[3]; });
  function look(k, deep) {
    if (D.has(k)) return D.get(k);
    for (var i = 0; i < P.length; i++) {
      var m = P[i][0].exec(k); if (!m) continue;
      var o = P[i][2]; P[i][1].forEach(function (id, n) { var x = m[n + 1], y = deep < 3 && x ? look(norm(x), deep + 1) : null; o = o.split(id).join(y == null ? x : y); });
      return o;
    }
    if (/ [•·|] /.test(k)) { // lista "a • b • c": każdy element osobno
      var hit = 0, l = k.split(/( [•·|] )/).map(function (x) { var y = deep < 3 && x.length > 1 ? look(x, deep + 1) : null; if (y != null) hit++; return y == null ? x : y; });
      if (hit) return l.join('');
    }
    return null;
  }
  function t(s) {
    if (!ON || typeof s !== 'string' || !/[A-Za-z\u00c0-\u017f]/.test(s)) return s;
    var c = seen.get(s); if (c !== undefined) return c;
    var k = norm(s), o = look(k, 0), r = s;
    if (o == null) { if (missing.size < 3000) missing.add(k); }
    else r = /^\s*/.exec(s)[0] + o + /\s*$/.exec(s)[0];
    if (seen.size > 4000) seen.clear(); seen.set(s, r); return r;
  }
  window.IXLANG = {
    lang: lang, locale: ['pl-PL', 'de-DE', 'en-GB'][N], t: t, missing: missing,
    pick: function (pl, de, en) { return [pl, de, en][N]; },
    set: function (l) { try { localStorage.setItem(KEY, l); } catch (e) { } var u = location.href.replace(/([?&])lang=(pl|de|en)&?/, '$1').replace(/[?&](?=#|$)/, ''); if (u === location.href) location.reload(); else location.replace(u); }
  };
  document.documentElement.lang = lang;

  var ATTR = ['placeholder', 'title', 'aria-label', 'alt', 'label'], SKIP = /^(SCRIPT|STYLE|TEXTAREA|NOSCRIPT)$/, last = new WeakMap();
  function raw(e) { return !e || SKIP.test(e.nodeName) || e.closest && e.closest('[data-ix-raw],[contenteditable=""],[contenteditable=true]'); }
  function text(n) { if (last.get(n) === n.data || raw(n.parentNode)) return; var r = t(n.data); if (r !== n.data) { var q = n.parentNode; if (q.nodeName === 'OPTION' && !q.hasAttribute('value')) q.setAttribute('value', q.value); n.data = r; } last.set(n, n.data); }
  function attrs(e) { for (var i = 0; i < ATTR.length; i++) { var v = e.getAttribute(ATTR[i]); if (v) { var r = t(v); if (r !== v && !raw(e)) e.setAttribute(ATTR[i], r); } } if (e.nodeName === 'INPUT' && /^(button|submit)$/.test(e.type)) e.value = t(e.value); }
  function walk(n) {
    if (n.nodeType === 3) return text(n); if (n.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(n.nodeName)) return;
    attrs(n); for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  function menu(root) {
    var l = (root.querySelectorAll ? [].slice.call(root.querySelectorAll('[data-ix-lang]')) : []); if (root.matches && root.matches('[data-ix-lang]')) l.push(root);
    l.forEach(function (h) {
      if (h.firstChild) return; h.setAttribute('data-ix-raw', ''); h.setAttribute('role', 'group'); h.setAttribute('aria-label', 'Język / Sprache / Language');
      h.style.cssText += ';display:inline-flex;gap:2px;padding:3px;border-radius:12px;background:rgba(127,127,127,.18);flex:none';
      ALL.forEach(function (x) {
        var b = document.createElement('button'), on = x === lang; b.type = 'button'; b.lang = x; b.textContent = x.toUpperCase(); b.setAttribute('aria-pressed', on);
        b.style.cssText = 'all:unset;box-sizing:border-box;cursor:pointer;min-width:38px;min-height:34px;text-align:center;border-radius:9px;font:700 13px/34px system-ui,sans-serif;color:' + (on ? '#111' : 'inherit') + ';background:' + (on ? '#fff' : 'transparent');
        b.addEventListener('click', function (e) { e.stopPropagation(); if (!on) window.IXLANG.set(x); }); h.appendChild(b);
      });
    });
  }
  new MutationObserver(function (l) {
    l.forEach(function (m) {
      if (m.type === 'characterData') { if (ON) text(m.target); }
      else if (m.type === 'attributes') { if (ON) attrs(m.target); }
      else m.addedNodes.forEach(function (n) { if (ON) walk(n); if (n.nodeType === 1) menu(n); });
    });
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  document.addEventListener('DOMContentLoaded', function () { if (ON) walk(document.documentElement); menu(document); });
  if (!ON) return;
  ['alert', 'confirm', 'prompt'].forEach(function (f) { var o = window[f]; if (o) window[f] = function (m, d) { return f === 'prompt' ? o.call(window, t(String(m)), d) : o.call(window, t(String(m))); }; });
  var C = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (C) ['fillText', 'strokeText', 'measureText'].forEach(function (f) { var o = C[f]; C[f] = function (s) { var a = [].slice.call(arguments); a[0] = t(typeof s === 'string' ? s : String(s)); return o.apply(this, a); }; });
})();
