/* SOMIN — Christmas / New Year 2026 intro (temporary, home pages only).
   Loaded only while the campaign runs: the inline gate that build.py puts in <head> (holiday_gate) checks the visitor's own
   date (until the end of 2 January 2027, local time) and injects this file. After that nothing loads.
   Full-screen video in English, Taiwanese Mandarin or Russian + "Continue to website". The language follows the page, which
   site.js autoLang has already matched to the visitor (own pick, then browser language, then IP country). */
(function (w, d) {
  'use strict';
  var html = d.documentElement, SRC = '/assets/video/holiday/christmas-2026-', SEEN = 'somin_xmas_seen';
  var VID = { en: 'English', zh: '中文', ru: 'Русский' };
  var LABEL = {
    en: 'SOMIN wishes you a Merry Christmas and a Happy New Year: a 29-second cartoon in which the SOMIN Core turns marketing data into gifts, with greetings in 16 languages',
    zh: 'SOMIN 祝你聖誕快樂、新年快樂:29 秒動畫,SOMIN Core 把行銷數據變成禮物,並以 16 種語言送上祝福',
    ru: 'SOMIN поздравляет с Рождеством и Новым годом: мультфильм на 28 секунд, где SOMIN Core превращает маркетинговые данные в подарки, с поздравлениями на 16 языках'
  };
  /* [continue, tap for sound, mute, play] */
  var UI = {
    en: ['Continue to website', 'Tap for sound', 'Mute', 'Play video'],
    'zh-hans': ['继续访问网站', '点击开启声音', '静音', '播放视频'],
    'zh-hant': ['繼續前往網站', '點一下開啟聲音', '靜音', '播放影片'],
    ja: ['サイトへ進む', 'タップして音声オン', 'ミュート', '動画を再生'],
    ko: ['웹사이트로 계속', '탭하여 소리 켜기', '음소거', '동영상 재생'],
    th: ['ไปยังเว็บไซต์', 'แตะเพื่อเปิดเสียง', 'ปิดเสียง', 'เล่นวิดีโอ'],
    vi: ['Tiếp tục đến trang web', 'Chạm để bật tiếng', 'Tắt tiếng', 'Phát video'],
    id: ['Lanjut ke situs web', 'Ketuk untuk suara', 'Bisukan', 'Putar video'],
    ms: ['Teruskan ke laman web', 'Ketik untuk bunyi', 'Redam', 'Main video'],
    hi: ['वेबसाइट पर जाएँ', 'आवाज़ के लिए टैप करें', 'म्यूट करें', 'वीडियो चलाएँ'],
    fil: ['Magpatuloy sa website', 'I-tap para sa tunog', 'I-mute', 'I-play ang video'],
    es: ['Continuar al sitio web', 'Toca para activar el sonido', 'Silenciar', 'Reproducir vídeo'],
    fr: ['Continuer vers le site', 'Touchez pour activer le son', 'Couper le son', 'Lire la vidéo'],
    de: ['Weiter zur Website', 'Für Ton tippen', 'Stummschalten', 'Video abspielen'],
    pt: ['Continuar para o site', 'Toque para ativar o som', 'Silenciar', 'Reproduzir vídeo'],
    ar: ['المتابعة إلى الموقع', 'اضغط لتشغيل الصوت', 'كتم الصوت', 'تشغيل الفيديو'],
    ru: ['Перейти на сайт', 'Включить звук', 'Выключить звук', 'Смотреть видео']
  };
  var ICON = {
    off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9.5l4 5m0-5l-4 5"/></svg>',
    on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5z"/></svg>'
  };
  var track = function (n, p) { if (w.sominTrack) w.sominTrack(n, p); };
  function el(tag, cls, txt) { var n = d.createElement(tag); if (cls) n.className = cls; if (txt) n.textContent = txt; return n; }
  function drop() { html.classList.remove('hi-on'); }

  function pageLang() {
    var l = (html.getAttribute('lang') || 'en').toLowerCase();
    if (l === 'tl') l = 'fil';
    if (l.indexOf('zh') === 0) return /hant|tw|hk|mo/.test(l) ? 'zh-hant' : 'zh-hans';
    if (!UI[l]) l = l.split('-')[0];
    return UI[l] ? l : 'en';
  }

  function show() {
    if (w.sominHolidayUp || w.sominLangRedirect || !html.classList.contains('hi-on')) return;
    w.sominHolidayUp = true;      // site.js autoLang never redirects once this is set
    var page = pageLang(), vid = page.indexOf('zh') === 0 ? 'zh' : (page === 'ru' ? 'ru' : 'en'), ui = UI[page];
    var reduce = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var root = el('div', 'hi'), bg = el('div', 'hi-bg'), stage = el('div', 'hi-stage'), v = d.createElement('video'), half = false;
    root.id = 'holiday-intro';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('data-nosnippet', '');
    if (page === 'ar') root.setAttribute('dir', 'rtl');

    var langs = el('div', 'hi-langs notranslate'); langs.setAttribute('translate', 'no'); langs.setAttribute('role', 'group'); langs.setAttribute('aria-label', 'Video language');
    Object.keys(VID).forEach(function (k) {
      var b = el('button', '', VID[k]); b.type = 'button'; b.lang = k === 'zh' ? 'zh-Hant' : k; b.setAttribute('data-k', k);
      b.addEventListener('click', function () { if (k !== vid) { track('holiday_video_language', { language: k, from_language: vid }); load(k, true); } });
      langs.appendChild(b);
    });

    v.className = 'hi-video'; v.setAttribute('playsinline', ''); v.playsInline = true; v.preload = 'auto'; v.width = 864; v.height = 1080;
    v.disablePictureInPicture = true;
    var snd = el('button', 'hi-snd'); snd.type = 'button';
    var big = el('button', 'hi-play'); big.type = 'button'; big.innerHTML = ICON.play; big.setAttribute('aria-label', ui[3]); big.hidden = true;
    var go = el('button', 'hi-go', ui[0]); go.type = 'button';
    stage.appendChild(v); stage.appendChild(big); stage.appendChild(snd);
    root.appendChild(bg); root.appendChild(langs); root.appendChild(stage); root.appendChild(go);

    function paintSound() {
      snd.innerHTML = (v.muted ? ICON.off : ICON.on) + '<span></span>';
      snd.lastChild.textContent = v.muted ? ui[1] : '';
      snd.setAttribute('aria-label', v.muted ? ui[1] : ui[2]);
      snd.classList.toggle('is-muted', v.muted);
    }
    function start(sound) {
      big.hidden = true;
      v.muted = !sound; paintSound();
      var p = v.play();
      if (!p || !p.then) return;
      p.then(null, function (e) {
        if (e && e.name === 'AbortError') return;      // the source changed while starting
        if (sound) start(false);                      // the browser blocks sound until a tap: play muted
        else { big.hidden = false; v.poster = SRC + vid + '-end.webp'; }   // autoplay is off altogether (e.g. low-power mode)
      });
    }
    function load(k, user) {
      vid = k; half = false;
      [].forEach.call(langs.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-k') === k ? 'true' : 'false'); });
      bg.style.backgroundImage = 'url(' + SRC + k + '-end.webp)';
      root.setAttribute('aria-label', LABEL[k]);
      v.setAttribute('aria-label', LABEL[k]);
      v.poster = SRC + k + (reduce && !user ? '-end.webp' : '.webp');
      v.src = SRC + k + '.mp4';
      if (reduce && !user) { v.preload = 'none'; big.hidden = false; paintSound(); return; }
      start(user ? true : !v.muted);
    }
    snd.addEventListener('click', function () {
      if (!v.muted) { v.muted = true; paintSound(); return; }
      track('holiday_video_sound', { language: vid });
      if (v.currentTime < 12 || v.ended) { try { v.currentTime = 0; } catch (e) {} }   // hear the song from the start
      start(true);
    });
    big.addEventListener('click', function () { start(true); });
    v.addEventListener('timeupdate', function () { if (!half && v.duration && v.currentTime / v.duration >= .5) { half = true; track('holiday_video_progress', { language: vid, percent: 50 }); } });
    v.addEventListener('ended', function () { big.hidden = false; go.classList.add('is-done'); track('holiday_video_complete', { language: vid }); });
    v.addEventListener('playing', function () { big.hidden = true; });

    var inerted = [];
    function close(how) {
      if (!root.parentNode) return;
      try { sessionStorage.setItem(SEEN, '1'); } catch (e) {}
      track('holiday_video_continue', { cta_text: how, language: vid, seconds: Math.round(v.currentTime || 0) });
      d.removeEventListener('keydown', onKey);
      v.pause();
      inerted.forEach(function (n) { n.inert = false; });
      drop();
      root.classList.add('is-leaving');
      setTimeout(function () { v.removeAttribute('src'); v.load(); root.remove(); }, reduce ? 0 : 380);
      var m = d.getElementById('main');
      if (m) { m.setAttribute('tabindex', '-1'); try { m.focus({ preventScroll: true }); } catch (e) {} }
    }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); close('escape'); } }
    go.addEventListener('click', function () { close('continue_to_website'); });
    d.addEventListener('keydown', onKey);

    [].forEach.call(d.body.children, function (n) { if (n.tagName !== 'SCRIPT' && !n.inert) { n.inert = true; inerted.push(n); } });
    d.body.appendChild(root);
    track('holiday_video_view', { language: vid, page_language: page });
    load(vid, false);
    root.tabIndex = -1;
    try { root.focus({ preventScroll: true }); } catch (e) {}
  }

  /* wait until autoLang has decided (it may redirect to the visitor's language first), at most 3 s */
  function ready() {
    if (w.sominLangSettled) { show(); return; }
    var t = setTimeout(show, 3000);
    d.addEventListener('somin:lang', function () { clearTimeout(t); show(); }, { once: true });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', ready); else ready();
})(window, document);
