/* SOMIN — site UI behaviour (navigation, blog filters, countdowns, case-study download release).
   Tracking lives in tracking.js; this file only calls window.sominTrack() when it needs to record something. */
(function (w, d) {
  'use strict';
  var track = function (n, p) { if (w.sominTrack) w.sominTrack(n, p); };

  /* ---------- languages: each language is its own page; menus only navigate ---------- */
  w.sominGoLang = function (code) {
    var a = d.querySelector('.lang-switch a[lang="' + code + '"]') || d.querySelector('.locale-nav a[lang="' + code + '"]');
    if (!a) return false;
    if (a.getAttribute('aria-current')) return true;
    try { localStorage.setItem('somin_hero_lang', code); } catch (x) {}
    track('language_switch', { language: code, from_language: d.documentElement.getAttribute('lang') || 'en' });
    w.location.href = a.href;
    return true;
  };
  d.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('.lang-switch a, .locale-nav a') : null;
    if (a) { try { localStorage.setItem('somin_hero_lang', a.getAttribute('lang') || 'en'); } catch (x) {} }
    if (a && !a.getAttribute('aria-current')) track('language_switch', { language: a.getAttribute('lang'), from_language: d.documentElement.getAttribute('lang') || 'en' });
    d.querySelectorAll('details.lang-switch[open]').forEach(function (x) { if (!x.contains(e.target)) x.removeAttribute('open'); });
  });
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') d.querySelectorAll('details.lang-switch[open]').forEach(function (x) { x.removeAttribute('open'); });
  });

  /* ---------- header: mobile menu + dropdowns ---------- */
  var header = d.querySelector('.site-header');
  if (header) {
    var toggle = header.querySelector('.nav-toggle');
    var nav = header.querySelector('.site-nav');
    if (toggle && nav) {
      toggle.addEventListener('click', function () {
        var open = header.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        d.documentElement.classList.toggle('nav-locked', open);
      });
    }
    header.querySelectorAll('.nav-item.has-sub > .nav-sub-toggle').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        var item = btn.parentElement, open = !item.classList.contains('is-open');
        header.querySelectorAll('.nav-item.is-open').forEach(function (x) { if (x !== item) { x.classList.remove('is-open'); x.querySelector('.nav-sub-toggle').setAttribute('aria-expanded', 'false'); } });
        item.classList.toggle('is-open', open);
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
    });
    d.addEventListener('click', function (e) {
      if (!e.target.closest('.nav-item.has-sub')) header.querySelectorAll('.nav-item.is-open').forEach(function (x) { x.classList.remove('is-open'); });
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { header.classList.remove('is-open'); d.documentElement.classList.remove('nav-locked'); header.querySelectorAll('.nav-item.is-open').forEach(function (x) { x.classList.remove('is-open'); }); }
    });
    /* long translated labels: fall back to the off-canvas menu when the desktop header does not fit */
    var bar = header.querySelector('.bar'), root = d.documentElement;
    var fitNav = function () {
      if (!bar || header.classList.contains('is-open')) return;
      root.classList.remove('nav-compact');
      if (w.innerWidth <= 1080) return;
      var cs = w.getComputedStyle(bar), br = bar.getBoundingClientRect();
      var lo = br.left + parseFloat(cs.paddingLeft) - 1, hi = br.right - parseFloat(cs.paddingRight) + 1;
      var over = Array.prototype.some.call(bar.children, function (el) {
        if (!el.offsetWidth) return false;
        var r = el.getBoundingClientRect();
        return r.left < lo || r.right > hi;
      });
      if (over) root.classList.add('nav-compact');
    };
    var fitTimer;
    fitNav();
    w.addEventListener('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(fitNav, 80); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(fitNav);
    var onScroll = function () { header.classList.toggle('is-scrolled', w.scrollY > 8); };
    w.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  /* ---------- countdowns: <div data-countdown="1759878000000"> ---------- */
  d.querySelectorAll('[data-countdown]').forEach(function (el) {
    var end = parseInt(el.getAttribute('data-countdown'), 10);
    var f = function (k, v) { var n = el.querySelector('[data-cd="' + k + '"]'); if (n) n.textContent = v; };
    var tick = function () {
      var s = Math.max(0, Math.floor((end - Date.now()) / 1000));
      f('d', Math.floor(s / 86400)); f('h', Math.floor(s % 86400 / 3600)); f('m', Math.floor(s % 3600 / 60)); f('s', s % 60);
      if (s > 0) setTimeout(tick, 1000);
    };
    tick();
  });

  /* ---------- blog index: topic filter + search ---------- */
  var grid = d.querySelector('[data-post-grid]');
  if (grid) {
    var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-post]'));
    var chips = d.querySelectorAll('[data-topic]');
    var search = d.querySelector('[data-post-search]');
    var empty = d.querySelector('[data-post-empty]');
    var count = d.querySelector('[data-post-count]');
    var state = { topic: 'all', q: '' };
    var apply = function () {
      var shown = 0;
      cards.forEach(function (c) {
        var okT = state.topic === 'all' || (c.getAttribute('data-tags') || '').split('|').indexOf(state.topic) > -1;
        var okQ = !state.q || (c.getAttribute('data-search') || '').indexOf(state.q) > -1;
        var ok = okT && okQ; c.hidden = !ok; if (ok) shown++;
      });
      if (empty) empty.hidden = shown > 0;
      if (count) count.textContent = shown;
    };
    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.topic = chip.getAttribute('data-topic');
        chips.forEach(function (c) { c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'); });
        apply();
        track('blog_filter', { cta_text: state.topic, funnel_stage: 'awareness' });
        try { history.replaceState(null, '', state.topic === 'all' ? location.pathname : '#topic=' + encodeURIComponent(state.topic)); } catch (e) {}
      });
    });
    if (search) {
      var t; search.addEventListener('input', function () {
        state.q = search.value.trim().toLowerCase(); apply();
        clearTimeout(t); t = setTimeout(function () { if (state.q) track('blog_search', { cta_text: state.q.slice(0, 60), funnel_stage: 'awareness' }); }, 900);
      });
    }
    var m = location.hash.match(/topic=([^&]+)/);
    if (m) { var want = decodeURIComponent(m[1]); chips.forEach(function (c) { if (c.getAttribute('data-topic') === want) c.click(); }); }
  }

  /* ---------- article: TOC highlight, share, progress ---------- */
  var article = d.querySelector('[data-article]');
  if (article) {
    var bar = d.querySelector('.read-progress span');
    var tocLinks = Array.prototype.slice.call(d.querySelectorAll('.toc a'));
    var heads = tocLinks.map(function (a) { return d.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var sent = {};
    var onS = function () {
      var r = article.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (w.innerHeight - r.top) / (r.height + w.innerHeight * 0.2)));
      if (bar) bar.style.transform = 'scaleX(' + p + ')';
      [50, 90].forEach(function (q) { if (p * 100 >= q && !sent[q]) { sent[q] = 1; track('article_read_' + q, { funnel_stage: 'awareness' }); } });
      var cur = null; heads.forEach(function (h) { if (h.getBoundingClientRect().top < 140) cur = h.id; });
      tocLinks.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + cur); });
    };
    w.addEventListener('scroll', onS, { passive: true }); onS();
    d.querySelectorAll('[data-copy-link]').forEach(function (b) {
      b.addEventListener('click', function () {
        var done = function () { b.classList.add('is-done'); setTimeout(function () { b.classList.remove('is-done'); }, 1600); };
        if (navigator.clipboard) navigator.clipboard.writeText(location.href.split('#')[0]).then(done, done); else done();
        track('share', { cta_text: 'copy_link', funnel_stage: 'awareness' });
      });
    });
    d.querySelectorAll('[data-share]').forEach(function (a) {
      a.addEventListener('click', function () { track('share', { cta_text: a.getAttribute('data-share'), funnel_stage: 'awareness' }); });
    });
  }

  /* ---------- thank-you-case-study: release + auto-start the download ---------- */
  // Unlocked only after the case-study Typeform was submitted in this browser (tracking.js stores the flag on submit),
  // or when arriving straight from the form redirect with a Typeform response id. Drive IDs are kept encoded in the page.
  var rel = d.querySelector('[data-cs-release]');
  if (rel) {
    var manifest = {};
    try { manifest = JSON.parse(d.getElementById('cs-manifest').textContent); } catch (e) {}
    var qs = new URLSearchParams(location.search);
    var key = qs.get('cs') || '';
    var rid = qs.get('rid') || '';
    var item = manifest[key];
    var flag = null;
    try { flag = localStorage.getItem('somin_cs_unlocked_' + key) || sessionStorage.getItem('somin_cs_unlocked_' + key); } catch (e) {}
    var fromSite = !!d.referrer && d.referrer.indexOf(location.origin) === 0;
    var unlocked = !!flag || (/^[A-Za-z0-9_-]{16,}$/.test(rid) && fromSite);
    var show = function (sel) { d.querySelectorAll('[data-cs-state]').forEach(function (n) { n.hidden = n.getAttribute('data-cs-state') !== sel; }); };
    var driveId = function (s) { try { return atob(String(s || '').split('').reverse().join('')); } catch (e) { return ''; } };
    var shown = 0;
    d.querySelectorAll('[data-cs-more]').forEach(function (n) { var hide = n.getAttribute('data-cs-key') === key || shown >= 6; n.hidden = hide; if (!hide) shown++; });
    if (!item) { show('unknown'); }
    else {
      d.querySelectorAll('[data-cs-title]').forEach(function (n) { n.textContent = item.title; });
      d.querySelectorAll('[data-cs-meta]').forEach(function (n) { n.textContent = (item.category ? item.category + ' · ' : '') + 'PDF · ' + item.size_mb + ' MB'; });
      d.querySelectorAll('[data-cs-cover]').forEach(function (n) { if (item.cover) { n.src = item.cover; n.hidden = false; } });
      d.querySelectorAll('[data-cs-page]').forEach(function (n) { n.href = item.page || '/cases-ai-marketing-strategy/'; if (!item.page) n.textContent = 'All case studies'; n.hidden = false; });
      d.querySelectorAll('[data-cs-request]').forEach(function (n) { n.setAttribute('data-case-study', key); n.setAttribute('data-case-study-label', item.title); n.href = '/get-case-study/?cs=' + encodeURIComponent(key); });
      var id = driveId(item.f);
      if (unlocked && id) {
        show('ready');
        var dlUrl = 'https://drive.usercontent.google.com/download?id=' + encodeURIComponent(id) + '&export=download&confirm=t';
        var dl = d.querySelector('[data-cs-download]'), view = d.querySelector('[data-cs-view]');
        dl.href = dlUrl; view.href = 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/view';
        [dl, view].forEach(function (a) {
          a.addEventListener('click', function () { track('case_study_download', { funnel_stage: 'conversion', case_study: key, cta_text: a.textContent.trim(), link_url: a.href }); });
        });
        // first visit right after the form: start the download automatically (once per response)
        var autoKey = 'somin_cs_auto_' + (rid || key);
        var done = false; try { done = !!sessionStorage.getItem(autoKey); } catch (e) {}
        if (rid && !done) {
          try { sessionStorage.setItem(autoKey, '1'); } catch (e) {}
          var note = d.querySelector('[data-cs-auto-note]'); if (note) note.hidden = false;
          setTimeout(function () {
            track('case_study_auto_download', { funnel_stage: 'conversion', case_study: key, link_url: dlUrl });
            w.location.assign(dlUrl);   // served as an attachment, so the page stays put
          }, 1200);
        }
      } else { show('locked'); }
    }
  }

  /* ---------- case-studies hub: section filter + search ---------- */
  var hub = d.querySelector('[data-cs-hub]');
  if (hub) {
    var groups = [].slice.call(hub.querySelectorAll('[data-cs-group]'));
    var fbtns = [].slice.call(d.querySelectorAll('[data-cs-filter]'));
    var hinput = d.querySelector('[data-cs-search]');
    var hempty = hub.querySelector('[data-cs-empty]');
    var hs = { s: 'all', q: '' };
    var happly = function () {
      var total = 0;
      groups.forEach(function (g) {
        var sec = g.getAttribute('data-cs-group'), n = 0;
        g.querySelectorAll('[data-cs-card]').forEach(function (c) {
          var ok = (hs.s === 'all' || hs.s === sec) && (!hs.q || (c.getAttribute('data-q') || '').indexOf(hs.q) > -1);
          c.hidden = !ok; if (ok) n++;
        });
        g.hidden = n === 0;
        var cnt = g.querySelector('[data-cs-count]'); if (cnt) cnt.textContent = n;
        total += n;
      });
      if (hempty) hempty.hidden = total > 0;
      fbtns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cs-filter') === hs.s)); });
    };
    fbtns.forEach(function (b) {
      b.addEventListener('click', function () {
        hs.s = b.getAttribute('data-cs-filter'); happly();
        try { history.replaceState(null, '', hs.s === 'all' ? location.pathname + location.search : '#' + hs.s); } catch (e) {}
        track('cases_filter', { cta_text: hs.s, funnel_stage: 'awareness' });
      });
    });
    if (hinput) {
      var ht;
      hinput.addEventListener('input', function () {
        hs.q = hinput.value.trim().toLowerCase(); happly();
        clearTimeout(ht); ht = setTimeout(function () { if (hs.q) track('cases_search', { cta_text: hs.q.slice(0, 60), funnel_stage: 'awareness' }); }, 900);
      });
    }
    var hh = (location.hash || '').replace('#', '');
    if (['brands', 'agencies', 'creators'].indexOf(hh) > -1) hs.s = hh;
    happly();
  }

  /* ---------- get-case-study page: label from ?cs= ---------- */
  var req = d.querySelector('[data-cs-request-page]');
  if (req) {
    var m2 = {}; try { m2 = JSON.parse(d.getElementById('cs-manifest').textContent); } catch (e) {}
    var k2 = new URLSearchParams(location.search).get('cs') || '';
    var it2 = m2[k2];
    if (it2) d.querySelectorAll('[data-cs-title]').forEach(function (n) { n.textContent = it2.title; });
    var inline = d.querySelector('[data-lead-form-inline="case_study"]');
    if (inline && k2) { inline.setAttribute('data-case-study', k2); if (it2) inline.setAttribute('data-case-study-label', it2.title); }
  }

  /* ---------- session replays: muted, load + play only while on screen ---------- */
  // <video data-replay data-src="/assets/video/x.mp4" poster="…" muted playsinline loop preload="none">
  // <div data-mm-player> … <button data-mm-tab data-src data-poster data-q data-skill data-step> … <video data-replay>
  var REDUCED = !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var replays = [].slice.call(d.querySelectorAll('video[data-replay]'));
  // H.264 MP4 everywhere it plays; VP9 WebM twin for browsers built without H.264 (some Linux Chromium builds)
  var canMp4 = (function () { try { return d.createElement('video').canPlayType('video/mp4; codecs="avc1.64001F"') !== ''; } catch (e) { return true; } })();
  var vurl = function (s) { return !canMp4 && /\.mp4$/.test(s) ? s.replace(/\.mp4$/, '.webm') : s; };
  var vload = function (v) { var s = v.getAttribute('data-src'); if (s && v.getAttribute('data-loaded') !== s) { v.setAttribute('data-loaded', s); v.src = vurl(s); } };
  var vplay = function (v) { vload(v); var p = v.play(); if (p && p.catch) p.catch(function () {}); };
  var vsync = function (v) {
    var t = v.__toggle; if (!t) return;
    t.setAttribute('aria-pressed', String(!v.paused)); t.setAttribute('aria-label', v.paused ? 'Play replay' : 'Pause replay');
  };
  replays.forEach(function (v) {
    var fig = v.closest('[data-replay-box], .mm-screen');
    v.__toggle = fig ? fig.querySelector('.mm-toggle') : null;
    var toggle = function () {
      if (v.paused) { v.__userPaused = false; vplay(v); track('replay_play', { cta_text: v.getAttribute('aria-label') || '', funnel_stage: 'awareness' }); }
      else { v.__userPaused = true; v.pause(); track('replay_pause', { cta_text: v.getAttribute('aria-label') || '', funnel_stage: 'awareness' }); }
    };
    if (v.__toggle) v.__toggle.addEventListener('click', toggle);
    v.addEventListener('click', toggle);
    // Replays start by themselves when on screen, so "pressed play" says little: replay_view records that one was actually
    // watched (5 seconds of playback), once per recording per page view.
    v.addEventListener('timeupdate', function () {
      var src = v.getAttribute('data-loaded');
      if (!src || v.__viewed === src || v.currentTime < 5) return;
      v.__viewed = src;
      track('replay_view', { cta_text: v.getAttribute('aria-label') || '', funnel_stage: 'awareness' });
    });
    v.addEventListener('play', function () { vsync(v); });
    v.addEventListener('pause', function () { vsync(v); });
    vsync(v);
  });
  if ('IntersectionObserver' in w) {
    var vio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { if (!REDUCED && !v.__userPaused) vplay(v); else vload(v); }
        else if (!v.paused) v.pause();
      });
    }, { threshold: 0.35 });
    replays.forEach(function (v) { vio.observe(v); });
  } else replays.forEach(vload);

  d.querySelectorAll('[data-mm-player]').forEach(function (pl) {
    var tabs = [].slice.call(pl.querySelectorAll('[data-mm-tab]'));
    var v = pl.querySelector('video[data-replay]');
    var q = pl.querySelector('[data-mm-q]'), sk = pl.querySelector('[data-mm-skill]');
    if (!v || !tabs.length) return;
    var idx = 0;
    var select = function (i, user) {
      idx = (i + tabs.length) % tabs.length;
      var t = tabs[idx];
      tabs.forEach(function (b, j) { b.setAttribute('aria-selected', String(j === idx)); b.tabIndex = j === idx ? 0 : -1; b.style.setProperty('--p', '0'); });
      v.setAttribute('data-src', t.getAttribute('data-src'));
      v.poster = t.getAttribute('data-poster');
      v.setAttribute('aria-label', t.getAttribute('data-q'));
      if (q) q.textContent = t.getAttribute('data-q');
      if (sk) sk.textContent = t.getAttribute('data-skill');
      if (v.getAttribute('data-loaded')) {
        if (user) v.__userPaused = false;
        if (user || (!REDUCED && !v.__userPaused)) vplay(v); else vload(v);
      }
      if (user) track('replay_step_click', { cta_text: t.getAttribute('data-step') || '', funnel_stage: 'awareness' });
    };
    tabs.forEach(function (b, i) {
      b.addEventListener('click', function () { select(i, true); });
      b.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); select(idx + (e.key === 'ArrowRight' ? 1 : -1), true); tabs[idx].focus(); }
      });
    });
    v.addEventListener('timeupdate', function () { if (v.duration) tabs[idx].style.setProperty('--p', (v.currentTime / v.duration).toFixed(3)); });
    v.addEventListener('ended', function () { tabs[idx].style.setProperty('--p', '1'); select(idx + 1); });
    select(0);
  });

  /* ---------- thank-you-plugin: release + auto-start the plugin download ---------- */
  // Same rule as the case studies: unlocked after the plugin Typeform was submitted in this browser, or when arriving
  // straight from the form redirect with a Typeform response id.
  var prel = d.querySelector('[data-plugin-release]');
  if (prel) {
    var pqs = new URLSearchParams(location.search);
    var prid = pqs.get('rid') || '';
    var pflag = null;
    try { pflag = localStorage.getItem('somin_plugin_unlocked') || sessionStorage.getItem('somin_lead_plugin'); } catch (e) {}
    var pfromSite = !!d.referrer && d.referrer.indexOf(location.origin) === 0;
    var punlocked = !!pflag || (/^[A-Za-z0-9_-]{16,}$/.test(prid) && pfromSite);
    d.querySelectorAll('[data-plugin-state]').forEach(function (n) { n.hidden = n.getAttribute('data-plugin-state') !== (punlocked ? 'ready' : 'locked'); });
    if (punlocked) {
      var pmain = '';
      d.querySelectorAll('[data-plugin-dl]').forEach(function (a) {
        a.href = a.getAttribute('data-plugin-dl');
        if (a.hasAttribute('data-plugin-main')) pmain = a.href;
        a.addEventListener('click', function () { track('plugin_download', { funnel_stage: 'conversion', cta_text: a.textContent.trim(), link_url: a.href }); });
      });
      var pkey = 'somin_plugin_auto_' + (prid || 'x');
      var pdone = false; try { pdone = !!sessionStorage.getItem(pkey); } catch (e) {}
      if (prid && pmain && !pdone) {
        try { sessionStorage.setItem(pkey, '1'); } catch (e) {}
        var pnote = d.querySelector('[data-plugin-auto-note]'); if (pnote) pnote.hidden = false;
        setTimeout(function () {
          track('plugin_auto_download', { funnel_stage: 'conversion', link_url: pmain });
          w.location.assign(pmain);   // served as application/octet-stream, so the page stays put
        }, 1200);
      }
    }
  }



  /* ---------- first visit: open the page in the visitor's language ----------
     Only on an English page that has language copies, only when the visitor has never picked a language
     (a pick in any language menu is saved as somin_hero_lang and always wins), never for crawlers.
     Browser language first; if that is English or unsupported, the country from a geo-IP lookup
     (get.geojs.io, cached per browser). ?lang=en keeps English and remembers it. */
  /* Anything that must wait for the language decision (holiday-2026.js) listens for 'somin:lang' or reads sominLangSettled. */
  function langSettled() { w.sominLangSettled = true; try { d.dispatchEvent(new Event('somin:lang')); } catch (x) {} }
  var langPending = (function autoLang() {
    var html = d.documentElement;
    if ((html.getAttribute('lang') || 'en').toLowerCase() !== 'en') return;
    var saved = null; try { saved = localStorage.getItem('somin_hero_lang'); } catch (x) {}
    if (/[?&]lang=en(&|$)/.test(w.location.search)) { try { localStorage.setItem('somin_hero_lang', 'en'); } catch (x) {} return; }
    if (saved) return;
    if (navigator.webdriver || /bot|crawl|spider|slurp|preview|lighthouse|headless|facebookexternalhit|embedly|whatsapp|telegram/i.test(navigator.userAgent || '')) return;
    if (d.querySelectorAll('.lang-switch a[lang]').length < 2) return;
    var BROWSER = { 'zh': 'zh-Hans', 'zh-cn': 'zh-Hans', 'zh-sg': 'zh-Hans', 'zh-hans': 'zh-Hans', 'zh-tw': 'zh-Hant', 'zh-hk': 'zh-Hant', 'zh-mo': 'zh-Hant', 'zh-hant': 'zh-Hant',
      ja: 'ja', ko: 'ko', th: 'th', vi: 'vi', id: 'id', 'in': 'id', ms: 'ms', hi: 'hi', fil: 'fil', tl: 'fil', es: 'es', fr: 'fr', de: 'de', pt: 'pt', ar: 'ar', ru: 'ru', en: 'en' };
    var COUNTRY = { CN: 'zh-Hans', TW: 'zh-Hant', HK: 'zh-Hant', MO: 'zh-Hant', JP: 'ja', KR: 'ko', TH: 'th', VN: 'vi', ID: 'id', MY: 'ms', IN: 'hi', PH: 'fil',
      ES: 'es', MX: 'es', AR: 'es', CO: 'es', CL: 'es', PE: 'es', VE: 'es', EC: 'es', GT: 'es', DO: 'es', UY: 'es', PY: 'es', BO: 'es', CR: 'es', PA: 'es', HN: 'es', NI: 'es', SV: 'es',
      FR: 'fr', BE: 'fr', LU: 'fr', MC: 'fr', DE: 'de', AT: 'de', CH: 'de', PT: 'pt', BR: 'pt', AO: 'pt', MZ: 'pt',
      SA: 'ar', AE: 'ar', EG: 'ar', QA: 'ar', KW: 'ar', BH: 'ar', OM: 'ar', JO: 'ar', IQ: 'ar', DZ: 'ar', MA: 'ar', TN: 'ar', LB: 'ar', LY: 'ar',
      RU: 'ru', BY: 'ru', KZ: 'ru', KG: 'ru' };
    var started = Date.now();
    function go(code, source) {   // true when the visitor is being sent to another page
      if (!code || code === 'en' || w.sominHolidayUp) return false;
      var a = d.querySelector('.lang-switch a[lang="' + code + '"]');
      if (!a || a.getAttribute('aria-current')) return false;
      var tp = a.pathname || '';
      if (tp.slice(tp.indexOf('/', 1)) !== w.location.pathname) return false;   // only the same page in that language, never a different page
      track('language_auto', { language: code, source: source });
      w.sominLangRedirect = true;
      if (html.classList.contains('hi-on')) { try { sessionStorage.setItem('somin_lang_go', '1'); } catch (x) {} }   // the intro plays on the page we land on
      w.location.replace(a.href + w.location.search + w.location.hash);
      return true;
    }
    var langs = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    var first = (langs[0] || '').toLowerCase(), b = BROWSER[first] || BROWSER[first.split('-')[0]];
    if (b && b !== 'en') return go(b, 'browser');
    var cc = null; try { cc = localStorage.getItem('somin_geo_country'); } catch (x) {}
    if (cc) return go(COUNTRY[cc], 'country');
    if (!w.fetch) return;
    var ctl = w.AbortController ? new AbortController() : null;
    if (ctl) setTimeout(function () { ctl.abort(); }, 2500);
    fetch('https://get.geojs.io/v1/ip/country', { cache: 'no-store', credentials: 'omit', signal: ctl ? ctl.signal : undefined })
      .then(function (r) { return r.ok ? r.text() : ''; })
      .then(function (t) {
        var c = (t || '').trim().toUpperCase();
        if (!/^[A-Z]{2}$/.test(c)) return false;
        try { localStorage.setItem('somin_geo_country', c); } catch (x) {}
        return Date.now() - started < 4000 && (w.scrollY || 0) < 400 && go(COUNTRY[c], 'country');   // never yank a page someone is already reading
      })
      .catch(function () { return false; })
      .then(function (left) { if (!left) langSettled(); });
    return true;
  })();
  if (!langPending) langSettled();

  /* ---------- language-matched demo videos (<video data-demo-video="KEY">, [data-demo-open="KEY"]) ----------
     One narrated file per language at /assets/video/demo/KEY-<lang>.mp4 (+ .webp poster). The file follows the page
     language (<html lang>) and switches when it changes, in place or by navigation. */
  var DEMO_LANGS = ['en', 'zh-hans', 'zh-hant', 'ja', 'ko', 'th', 'vi', 'id', 'ms', 'hi', 'fil', 'es', 'fr', 'de', 'pt', 'ar', 'ru'];
  var DEMO_UI = { en: ['Close', 'Full screen'], 'zh-hans': ['关闭', '全屏'], 'zh-hant': ['關閉', '全螢幕'], ja: ['閉じる', '全画面'], ko: ['닫기', '전체 화면'],
    th: ['ปิด', 'เต็มจอ'], vi: ['Đóng', 'Toàn màn hình'], id: ['Tutup', 'Layar penuh'], ms: ['Tutup', 'Skrin penuh'], hi: ['बंद करें', 'फ़ुल स्क्रीन'],
    fil: ['Isara', 'Full screen'], es: ['Cerrar', 'Pantalla completa'], fr: ['Fermer', 'Plein écran'], de: ['Schließen', 'Vollbild'],
    pt: ['Fechar', 'Tela cheia'], ar: ['إغلاق', 'ملء الشاشة'], ru: ['Закрыть', 'Во весь экран'] };
  function demoLang() {
    var l = (d.documentElement.getAttribute('lang') || 'en').toLowerCase();
    if (l === 'tl') l = 'fil';
    if (l.indexOf('zh') === 0) return /hant|tw|hk|mo/.test(l) ? 'zh-hant' : 'zh-hans';
    if (DEMO_LANGS.indexOf(l) < 0) l = l.split('-')[0];
    return DEMO_LANGS.indexOf(l) < 0 ? 'en' : l;
  }
  function demoSrc(key, lang, ext) { return '/assets/video/demo/' + key + '-' + lang + '.' + ext; }
  function demoSet(v, key, lang) {
    if (v.__demoLang === lang) return;
    var had = v.__demoLang, playing = had && !v.paused, frac = had && v.duration ? v.currentTime / v.duration : 0;
    v.__demoLang = lang;
    v.poster = demoSrc(key, lang, 'webp');
    v.src = demoSrc(key, lang, 'mp4');
    v.setAttribute('data-lang', lang);
    if (had) {
      v.load();
      if (frac > 0.01) v.addEventListener('loadedmetadata', function once() { v.removeEventListener('loadedmetadata', once); try { v.currentTime = frac * v.duration; } catch (x) {} });
      if (playing) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
    }
  }
  function demoWire(v, key, where) {
    if (v.__demoWired) return; v.__demoWired = true;
    var marks = {};
    v.addEventListener('play', function () { if (!marks.play) { marks.play = 1; track('demo_video_play', { cta_text: key, language: v.__demoLang, cta_location: where, funnel_stage: 'consideration' }); } });
    v.addEventListener('timeupdate', function () {
      if (!v.duration) return; var f = v.currentTime / v.duration;
      if (f >= 0.5 && !marks.half) { marks.half = 1; track('demo_video_progress', { cta_text: key, language: v.__demoLang, percent: 50, cta_location: where }); }
      if (f >= 0.95 && !marks.done) { marks.done = 1; track('demo_video_complete', { cta_text: key, language: v.__demoLang, cta_location: where }); }
    });
  }
  function demoFull(el, v) {
    var rq = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (rq) { var r = rq.call(el); if (r && r.catch) r.catch(function () { if (v.webkitEnterFullscreen) v.webkitEnterFullscreen(); }); }
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();   // iPhone Safari: only the video element can go full screen
  }
  var demoModal = null, demoBack = null;
  function demoOpen(key, btn) {
    var lang = demoLang(), ui = DEMO_UI[lang] || DEMO_UI.en;
    if (!demoModal) {
      demoModal = d.createElement('div');
      demoModal.className = 'dv-modal'; demoModal.hidden = true;
      demoModal.setAttribute('role', 'dialog'); demoModal.setAttribute('aria-modal', 'true');
      demoModal.innerHTML = '<div class="dv-box"><div class="dv-stage"><video class="dv-video" controls playsinline preload="metadata" width="1920" height="1080"></video></div>' +
        '<div class="dv-bar"><button type="button" class="dv-full"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span></span></button>' +
        '<button type="button" class="dv-close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg><span></span></button></div></div>';
      d.body.appendChild(demoModal);
      var mv = demoModal.querySelector('video');
      demoModal.addEventListener('click', function (e) { if (e.target === demoModal) demoClose(); });
      demoModal.querySelector('.dv-close').addEventListener('click', demoClose);
      demoModal.querySelector('.dv-full').addEventListener('click', function () {
        track('demo_video_fullscreen', { cta_text: demoModal.__key, language: mv.__demoLang, cta_location: 'modal' });
        demoFull(demoModal.querySelector('.dv-stage'), mv);
      });
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && demoModal && !demoModal.hidden && !(d.fullscreenElement || d.webkitFullscreenElement)) demoClose(); });
    }
    var v = demoModal.querySelector('video');
    demoModal.__key = key;
    demoModal.setAttribute('aria-label', (btn && (btn.getAttribute('aria-label') || btn.textContent.trim())) || 'Demo video');
    demoModal.querySelector('.dv-close span').textContent = ui[0];
    demoModal.querySelector('.dv-full span').textContent = ui[1];
    demoModal.querySelector('.dv-close').setAttribute('aria-label', ui[0]);
    v.__demoLang = null; demoSet(v, key, lang); demoWire(v, key, 'modal');
    demoBack = btn || null;
    demoModal.hidden = false; d.body.classList.add('dv-open');
    track('demo_video_open', { cta_text: key, language: lang, cta_id: btn ? btn.getAttribute('data-gtm-id') || '' : '', funnel_stage: 'consideration' });
    var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
    demoModal.querySelector('.dv-close').focus({ preventScroll: true });
  }
  function demoClose() {
    if (!demoModal || demoModal.hidden) return;
    var v = demoModal.querySelector('video'); v.pause();
    demoModal.hidden = true; d.body.classList.remove('dv-open');
    if (demoBack) demoBack.focus({ preventScroll: true });
  }
  function demoSync() {
    var lang = demoLang();
    d.querySelectorAll('video[data-demo-video]').forEach(function (v) { var k = v.getAttribute('data-demo-video'); demoSet(v, k, lang); demoWire(v, k, 'inline'); });
    d.querySelectorAll('img[data-demo-poster]').forEach(function (im) { var s = demoSrc(im.getAttribute('data-demo-poster'), lang, 'webp'); if (im.getAttribute('src') !== s) im.src = s; });
    if (demoModal && !demoModal.hidden) {
      var ui = DEMO_UI[lang] || DEMO_UI.en;
      demoSet(demoModal.querySelector('video'), demoModal.__key, lang);
      demoModal.querySelector('.dv-close span').textContent = ui[0]; demoModal.querySelector('.dv-full span').textContent = ui[1];
    }
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-demo-open]') : null;
    if (b) { e.preventDefault(); demoOpen(b.getAttribute('data-demo-open'), b); }
  });
  if (d.querySelector('[data-demo-video], [data-demo-open], [data-demo-poster]')) {
    demoSync();
    if (w.MutationObserver) new MutationObserver(demoSync).observe(d.documentElement, { attributes: true, attributeFilter: ['lang'] });
  }

  /* ---------- footer year ---------- */
  d.querySelectorAll('[data-year]').forEach(function (n) { n.textContent = new Date().getFullYear(); });
})(window, document);
