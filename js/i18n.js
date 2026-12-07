/* EN / RU / KZ language switch for the Clip Me homepage.
   English is the text in index.html; Russian comes from window.CLIPME_RU (js/i18n-ru.js),
   Kazakh from window.CLIPME_KK (js/i18n-kk.js). The choice is remembered in localStorage. */
(function () {
  var DICTS = { ru: window.CLIPME_RU || {}, kk: window.CLIPME_KK || {} };
  var RU = {};   // dictionary of the active language
  var KEY = 'clipme-lang';
  var ATTRS = ['alt', 'placeholder', 'aria-label', 'title', 'value'];
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEMPLATE: 1 };
  var textOrig = new Map();   // Text node -> original English value
  var attrOrig = new Map();   // Element -> {attr: original English value}
  var titleOrig = document.title;
  var lang = 'en';
  var observer = null;

  function norm(s) { return s.replace(/\s+/g, ' ').trim(); }

  function trText(node) {
    var key = norm(node.nodeValue);
    var ru = key && RU[key];
    if (!ru || ru === key) return;
    if (!textOrig.has(node)) textOrig.set(node, node.nodeValue);
    var m = node.nodeValue.match(/^(\s*)[\s\S]*?(\s*)$/);
    node.nodeValue = m[1] + ru + m[2];
  }

  function trAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i];
      if (a === 'value' && !(el.tagName === 'INPUT' && /^(submit|button)$/.test(el.type))) continue;
      var v = el.getAttribute(a);
      if (!v) continue;
      var ru = RU[norm(v)];
      if (!ru || ru === v) continue;
      var o = attrOrig.get(el) || {};
      if (!(a in o)) o[a] = v;
      attrOrig.set(el, o);
      el.setAttribute(a, ru);
    }
  }

  function walk(root) {
    if (root.nodeType === 3) { if (root.parentElement && !SKIP[root.parentElement.tagName]) trText(root); return; }
    if (root.nodeType !== 1 || SKIP[root.tagName]) return;
    if (root.closest && root.closest('.lang-switch')) return;
    trAttrs(root);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        if (n.nodeType === 1) {
          if (SKIP[n.tagName] || n.classList.contains('lang-switch')) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
        return n.parentElement && !SKIP[n.parentElement.tagName] ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      }
    });
    var n;
    while ((n = w.nextNode())) { if (n.nodeType === 3) trText(n); else trAttrs(n); }
  }

  function restore() {
    textOrig.forEach(function (v, node) { node.nodeValue = v; });
    textOrig.clear();
    attrOrig.forEach(function (o, el) { for (var a in o) el.setAttribute(a, o[a]); });
    attrOrig.clear();
    document.title = titleOrig;
  }

  function observe() {
    observer = new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (r.type === 'childList') r.addedNodes.forEach(walk);
        else if (r.type === 'characterData') trText(r.target);
        else if (r.type === 'attributes') trAttrs(r.target);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true,
      attributes: true, attributeFilter: ATTRS });
  }

  function paintButtons() {
    document.querySelectorAll('.lang-switch [data-lang]').forEach(function (b) {
      var on = b.getAttribute('data-lang') === lang;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }

  function setLang(l) {
    if (!DICTS[l]) l = 'en';
    try { localStorage.setItem(KEY, l); } catch (e) {}
    if (l === lang) { paintButtons(); return; }
    lang = l;
    document.documentElement.lang = l;
    if (observer) { observer.disconnect(); observer = null; }
    restore();
    RU = DICTS[l] || {};
    var remap = document.getElementById('ru-font-remap');
    if (l !== 'en' && !remap) {
      /* the "favorit" display font has no Cyrillic: in Russian use cera for every letter so mixed
         Russian/Latin lines (product names with brand names) look consistent */
      remap = document.createElement('style');
      remap.id = 'ru-font-remap';
      remap.textContent = '@font-face{font-family:favorit;src:url(fonts/cera-regular.woff2) format("woff2"),' +
        'url(fonts/cera-regular.woff) format("woff");font-style:normal;font-weight:400;font-display:swap}';
      document.head.appendChild(remap);
    } else if (l === 'en' && remap) {
      remap.remove();
    }
    if (l !== 'en') {
      walk(document.body);
      document.title = RU[norm(titleOrig)] || titleOrig;
      observe();
    }
    paintButtons();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.lang-switch [data-lang]');
    if (!b) return;
    e.preventDefault();
    setLang(b.getAttribute('data-lang'));
  });

  function init() {
    var saved = 'en';
    try { saved = localStorage.getItem(KEY) || 'en'; } catch (e) {}
    setLang(saved);
    paintButtons();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
