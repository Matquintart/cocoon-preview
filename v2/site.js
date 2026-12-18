(function () {
  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  var nav = document.getElementById('nav');
  if (nav) {
    var bands = [].slice.call(document.querySelectorAll('[data-nav]'));
    var pending = false;
    var update = function () {
      pending = false;
      var mid = nav.getBoundingClientRect().height / 2, theme = 'dark';
      for (var i = 0; i < bands.length; i++) {
        var r = bands[i].getBoundingClientRect();
        if (r.top <= mid && r.bottom > mid) { theme = bands[i].getAttribute('data-nav'); break; }
      }
      nav.classList.toggle('nav--light', theme === 'light' || theme === 'sky');
      nav.classList.toggle('nav--dark', theme !== 'light' && theme !== 'sky');
      nav.classList.toggle('nav--sky', theme === 'sky');
      nav.classList.toggle('nav--terra', theme === 'terra');
      nav.classList.toggle('is-scrolled', window.scrollY > 8);
      if (hasBar) document.body.classList.toggle('bar-gone', window.scrollY > 8);
    };
    var hasBar = document.body.classList.contains('has-bar');
    var request = function () { if (!pending) { pending = true; requestAnimationFrame(update); } };
    update();
    addEventListener('scroll', request, {passive: true});
    addEventListener('resize', request, {passive: true});
    addEventListener('load', request);
    if ('ResizeObserver' in window) new ResizeObserver(request).observe(document.body);

    var rule = document.getElementById('ruleLogo');
    var placeRule = function () {
      if (!rule) return;
      var box = nav.getBoundingClientRect(), logo = nav.querySelector('.nav__logo').getBoundingClientRect();
      rule.style.left = Math.round(logo.right - box.left + parseFloat(getComputedStyle(nav).paddingLeft) * 0.5) + 'px';
    };
    placeRule();
    addEventListener('resize', placeRule, {passive: true});

    var menu = nav.querySelector('.nav__menu');
    if (menu) {
      var setMenu = function (open) {
        nav.classList.toggle('nav--open', open);
        root.classList.toggle('menu-open', open);
        menu.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      menu.addEventListener('click', function () { setMenu(!nav.classList.contains('nav--open')); });
      addEventListener('resize', function () { if (innerWidth > 860 && nav.classList.contains('nav--open')) setMenu(false); }, {passive: true});
      nav.querySelectorAll('.nav__links a').forEach(function (a) {
        a.addEventListener('click', function () { setMenu(false); });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('nav--open')) { setMenu(false); menu.focus(); }
      });
    }
  }

  setTimeout(function () { root.classList.add('revealed'); }, 2400);

  window.cocoonTrack = function (name, props) {
    try {
      if (window.plausible) window.plausible(name, {props: props || {}});
      else if (window.umami && window.umami.track) window.umami.track(name, props || {});
    } catch (e) {}
  };
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a, [data-open]');
    if (!a) return;
    var href = a.getAttribute('href') || '', page = location.pathname.split('/').pop() || 'index.html', lang = root.lang || 'en';
    if (a.hasAttribute('data-open')) window.cocoonTrack('Formula opened', {formula: a.getAttribute('data-open'), lang: lang});
    else if (/^https:\/\/(wa\.me|api\.whatsapp\.com)/.test(href)) window.cocoonTrack('WhatsApp', {page: page, lang: lang});
    else if (/^tel:/.test(href)) window.cocoonTrack('Phone', {page: page, lang: lang});
    else if (/^mailto:/.test(href)) window.cocoonTrack('Email', {page: page, lang: lang});
    else if (/contact\.html/.test(href)) window.cocoonTrack('CTA', {from: (href.match(/[?&]from=([^&#]+)/) || [])[1] || 'link', page: page, lang: lang});
  }, true);
  document.addEventListener('submit', function (e) {
    if (e.target.matches && e.target.matches('form.capture')) window.cocoonTrack('Listing card', {page: location.pathname.split('/').pop() || 'index.html', lang: root.lang || 'en'});
  }, true);

  var L10N = window.COCOON_L10N || {};
  var tr = function (s) { return L10N[s] || s; };
  var fmt = function (n, el) {
    var sep = el.getAttribute('data-sep');
    var div = parseInt(el.getAttribute('data-div') || '1', 10);
    var v = div > 1 ? (n / div).toFixed(String(div).length - 1).replace('.', /^(es|fr|it)/.test(root.lang) ? ',' : '.') : sep !== null ? String(n).replace(/\B(?=(\d{3})+$)/g, sep || ',') : String(n);
    return (el.getAttribute('data-prefix') || '') + v + (el.getAttribute('data-suffix') || '');
  };
  var run = function (el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var target = parseInt(el.getAttribute('data-count'), 10);
    var from = el.hasAttribute('data-from') ? parseInt(el.getAttribute('data-from'), 10) : 0;
    var roll = el.hasAttribute('data-roll');
    var digits = String(target).length;
    var t0 = null, dur = 1400;                         // 20/11 : 1,4 s, des l'arrivee a l'ecran
    (function frame(t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);                 // sortie douce
      if (roll && k < 1) {
        var out = '';
        for (var i = 0; i < digits; i++) {
          out += e > (i + 1) / (digits + 0.6) ? String(target)[i] : String(Math.floor(Math.random() * 10));
        }
        el.textContent = out;
      } else {
        el.textContent = fmt(roll ? target : Math.round(from + (target - from) * e), el);
      }
      if (k < 1) requestAnimationFrame(frame); else el.textContent = fmt(target, el);
    })(performance.now());
  };
  if ('IntersectionObserver' in window && !calm.matches) {
    var once = function (opts, fn) {
      return new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (e) { if (e.isIntersecting) { fn(e.target); obs.unobserve(e.target); } });
      }, opts);
    };
    var early = once({rootMargin: '0px 0px 150% 0px', threshold: 0}, function (el) { el.classList.add('is-in'); });
    var moment = once({threshold: 0.15}, function (el) { el.classList.add('is-in'); });
    var count = once({threshold: 0.6}, run);
    document.querySelectorAll('[data-reveal]').forEach(function (el) { (el.hasAttribute('data-moment') ? moment : early).observe(el); });
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var from = el.hasAttribute('data-from') ? parseInt(el.getAttribute('data-from'), 10) : 0;
      el.textContent = fmt(from, el);
      count.observe(el);
    });
    root.classList.add('js-ok');
  } else {
    document.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }
  if (calm.matches) {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      el.dataset.done = '1'; el.textContent = fmt(parseInt(el.getAttribute('data-count'), 10), el);
    });
  }

  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var out3 = function (t) { return 1 - Math.pow(1 - t, 3); };

  var stage = document.querySelector('[data-stage]');
  if (stage && !calm.matches && 'IntersectionObserver' in window && !matchMedia('(max-width:860px)').matches) {
    var flow = stage.getAttribute('data-stage') === 'flow';
    var sRow = flow && (stage.querySelector('.formats__stick') || stage.querySelector('.formats'));
    var sNote = flow && stage.querySelector('[data-note]');
    var sStick = 0, sTall = false, sSlope = 0;
    stage.classList.add(flow ? 'stage--flow' : 'stage--live');
    var sPhotos = [].slice.call(stage.querySelectorAll('.sp'));
    var sCards = [].slice.call(stage.querySelectorAll('[data-rise]'));
    var sGo = stage.querySelector('.owners__go');
    var sNear = false, sTick = false;
    var sFrame = function () {
      sTick = false;
      var r = stage.getBoundingClientRect(), vh = window.innerHeight;
      var span = Math.max(1, r.height - vh);
      var p = clamp01(-r.top / span);
      if (flow) {
        if (!sSlope) sPhotos.forEach(function (el) { sSlope = Math.max(sSlope, (parseFloat(el.dataset.d) + 0.5) / Math.max(1, r.height - el.offsetHeight - 80)); });
        p = -0.5 + sSlope * (vh - r.top);
        var hold = sRow.parentNode, hr = hold.getBoundingClientRect();
        if (!sTall) sStick = parseFloat(getComputedStyle(sRow).top) || sStick;
        var stickTop = sStick;
        var tall = sRow.offsetHeight > vh - stickTop - 8;
        if (tall !== sTall) { sTall = tall; stage.classList.toggle('stage--tall', tall); }
        var hp = Math.min(2, Math.max(0, (vh - hr.top) / Math.max(1, vh - stickTop)));
        sPhotos.forEach(function (el) {
          var t = clamp01((p - parseFloat(el.dataset.d)) / parseFloat(el.dataset.l));
          var h = el.offsetHeight;
          var y = (1 - t) * (vh + 40) + t * (-h - 40) - r.top;
          var rot = (parseFloat(el.dataset.r) || 0) * (1 - t);
          el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
        });
        sCards.forEach(function (el, k) {
          var t = out3(clamp01((hp - 0.04 - k * 0.21) / 0.42));
          el.style.transform = t >= 1 ? '' : 'translate3d(0,' + ((1 - t) * (vh + 40)).toFixed(1) + 'px,0)';
        });
        if (sNote) {
          var n = out3(clamp01((hp - 1.1) / 0.16));
          sNote.style.opacity = n.toFixed(3);
          sNote.style.transform = n >= 1 ? '' : 'translate3d(0,' + ((1 - n) * 18).toFixed(1) + 'px,0)';
        }
        return;
      }
      var pe = Math.min(1, Math.max(-vh / span, -r.top / span));
      sPhotos.forEach(function (el) {
        var t = clamp01((p - parseFloat(el.dataset.d)) / parseFloat(el.dataset.l));
        var h = el.offsetHeight;
        var y = (1 - t) * (vh + 40) + t * (-h - 40);
        var rot = (parseFloat(el.dataset.r) || 0) * (1 - t);
        el.style.transform = 'translate3d(0,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
      });
      sCards.forEach(function (el) {
        var t = out3(clamp01((pe - parseFloat(el.dataset.rise)) / 0.4));
        el.style.transform = 'translate3d(0,' + ((1 - t) * 30).toFixed(2) + 'vh,0)';
        el.style.opacity = t.toFixed(3);
      });
      if (sGo) {
        var g = out3(clamp01((p - 0.667) / 0.167));
        sGo.style.transform = 'translate3d(0,' + ((1 - g) * 18).toFixed(1) + 'px,0)';
        sGo.style.opacity = g.toFixed(3);
      }
    };
    new IntersectionObserver(function (es, obs) {
      if (!es[0].isIntersecting) return;
      stage.querySelectorAll('img[loading="lazy"]').forEach(function (i) { i.loading = 'eager'; });
      obs.disconnect();
    }, {rootMargin: '100% 0px 100% 0px'}).observe(stage);
    new IntersectionObserver(function (es) {
      sNear = es[0].isIntersecting; if (sNear) sFrame();
    }, {rootMargin: '120px 0px 120px 0px'}).observe(stage);
    addEventListener('scroll', function () {
      if (sNear && !sTick) { sTick = true; requestAnimationFrame(sFrame); }
    }, {passive: true});
    addEventListener('resize', function () { sSlope = 0; if (sNear) sFrame(); }, {passive: true});
    sFrame();
  }

  var c3 = document.querySelector('.cases3'), c3w = c3 && c3.querySelector('.cases3__wash');
  if (c3w && !calm.matches && 'IntersectionObserver' in window) {
    c3.classList.add('cases3--js');
    var c3io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var full = e.intersectionRatio >= 0.95 || e.intersectionRect.height >= window.innerHeight * 0.9;
        if (full) { c3w.classList.add('is-in'); c3io.disconnect(); }
      });
    }, {threshold: [0, 0.25, 0.5, 0.75, 0.9, 0.95, 1]});
    c3io.observe(c3);
  }

  var fp = document.querySelector('.fpanel');
  if (fp) {
    var fOnes = [].slice.call(fp.querySelectorAll('.fone'));
    var fTabs = [].slice.call(fp.querySelectorAll('[role="tab"]'));
    var fCards = [].slice.call(document.querySelectorAll('[data-open]'));
    var fNav = {terra: 'terra', sky: 'sky', sun: 'light', ink: 'dark'};
    var fNow = null, fFrom = null;
    var fOne = function (id) { var el = id && document.getElementById(id); return el && fOnes.indexOf(el) >= 0 ? el : null; };
    var fState = function (id) {
      fTabs.forEach(function (t) { var on = t.getAttribute('aria-controls') === id; t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on || !id ? 0 : -1; });
      fCards.forEach(function (c) { var on = c.getAttribute('data-open') === id; c.classList.toggle('is-on', on); c.setAttribute('aria-expanded', on ? 'true' : 'false'); });
    };
    var fMargin = function (one) {
      var y = 0, el = one;
      while (el && el !== fp) { y += el.offsetTop; el = el.offsetParent; }
      one.style.scrollMarginTop = Math.max(0, y - (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0)) + 'px';
    };
    var fTop = function (how) { scrollTo({top: Math.round(fp.getBoundingClientRect().top + pageYOffset), behavior: how}); };
    var fOpen = function (id, o) {
      var one = fOne(id); if (!one) return;
      o = o || {};
      var prev = fNow ? getComputedStyle(fp).getPropertyValue('--fp-bg').trim() : '';
      if (prev) fp.style.setProperty('--fp-prev', prev); else fp.style.removeProperty('--fp-prev');
      var tone = one.getAttribute('data-tone');
      fp.hidden = false;
      fOnes.forEach(function (a) { a.hidden = a !== one; });
      fp.setAttribute('data-tone', tone);
      fp.setAttribute('data-nav', fNav[tone] || 'light');
      fState(id); fNow = id;
      fMargin(one);
      if (!calm.matches) { fp.classList.remove('is-wiping'); void fp.offsetWidth; fp.classList.add('is-wiping'); }
      if (o.url !== false && history.replaceState) history.replaceState(null, '', '#' + id);
      if (o.scroll !== false) fTop(o.jump || calm.matches ? 'instant' : 'smooth');
      if (o.focus !== false) one.focus({preventScroll: true});
      dispatchEvent(new Event('scroll'));
    };
    var fClose = function () {
      if (!fNow) return;
      fp.hidden = true; fOnes.forEach(function (a) { a.hidden = true; });
      fp.removeAttribute('data-tone'); fp.setAttribute('data-nav', 'light'); fp.classList.remove('is-wiping');
      fState(null); fNow = null;
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
      var back = fFrom || fCards[0];
      if (back) { back.scrollIntoView({block: 'center', behavior: 'instant'}); back.focus({preventScroll: true}); }
      dispatchEvent(new Event('scroll'));
    };
    fp.classList.add('fpanel--js'); fp.hidden = true;
    fOnes.forEach(function (a) { a.hidden = true; });
    fState(null);
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      var id = a && a.getAttribute('href').slice(1);
      if (!fOne(id)) return;
      e.preventDefault();
      var tab = a.getAttribute('role') === 'tab';
      if (!tab) fFrom = a.hasAttribute('data-open') ? a : fFrom;
      fOpen(id, {scroll: !tab, focus: !tab});
    });
    fp.querySelector('.fpanel__x').addEventListener('click', fClose);
    fp.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { fClose(); return; }
      var i = fTabs.indexOf(e.target);
      if (i < 0 || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
      e.preventDefault();
      var t = fTabs[(i + (e.key === 'ArrowRight' ? 1 : fTabs.length - 1)) % fTabs.length];
      fOpen(t.getAttribute('aria-controls'), {scroll: false, focus: false}); t.focus();
    });
    addEventListener('hashchange', function () { var id = location.hash.slice(1); if (fOne(id) && id !== fNow) fOpen(id, {url: false}); });
    var fHash = location.hash.slice(1);
    if (fOne(fHash)) {
      fOpen(fHash, {url: false, jump: true, focus: false});
      var fMoved = false, fSettle = function () { if (fMoved || fNow !== fHash) return; fMargin(fOne(fHash)); fTop('instant'); };
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { addEventListener(ev, function () { fMoved = true; }, {passive: true, once: true}); });
      addEventListener('load', function () { fSettle(); setTimeout(fSettle, 250); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fSettle);
    }
  }

  var tintEls = [].slice.call(document.querySelectorAll('[data-tint]'));
  if (tintEls.length && 'IntersectionObserver' in window) {
    var tinted = new Set();
    var navEl = document.getElementById('nav');
    var gone = function (el) {
      var sel = el.getAttribute('data-tint-after'), a = sel && document.querySelector(sel);
      return !a || a.getBoundingClientRect().bottom <= (navEl ? navEl.getBoundingClientRect().bottom : 0);
    };
    var tApply = function () {
      var ink = false, red = false;
      tinted.forEach(function (el) { if (el.getAttribute('data-tint') === 'ink') ink = true; else if (gone(el)) red = true; });
      document.body.classList.toggle('is-tinted', red);
      document.body.classList.toggle('is-inked', ink);
    };
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) tinted.add(e.target); else tinted.delete(e.target); });
      tApply();
    }, {rootMargin: '-46% 0px -46% 0px'});
    tintEls.forEach(function (el) { tio.observe(el); });
    if (tintEls.some(function (el) { return el.hasAttribute('data-tint-after'); })) {
      var tTick = false;
      addEventListener('scroll', function () { if (tinted.size && !tTick) { tTick = true; requestAnimationFrame(function () { tTick = false; tApply(); }); } }, {passive: true});
    }
  }

  var bar = document.getElementById('bcnbar');
  if (bar) {
    bar.querySelector('.bcnbar__x').addEventListener('click', function () {
      document.documentElement.classList.add('bar-off');
    });
  }

  var WHATSAPP = '34935005058';
  document.querySelectorAll('[data-wa], a[href^="https://wa.me/"]').forEach(function (a) { a.href = 'https://wa.me/' + WHATSAPP; });
  var wa = document.getElementById('wacard'), waMini = document.getElementById('wamini');
  if (wa) {
    var waMin = (wa.hasAttribute('data-mini') || matchMedia('(max-width:860px)').matches) && !!waMini,   /* 18/12 : sur telephone, la pastille d'emblee (la carte couvrait un tiers de l'ecran) */
       waPast = false, waReady = false, waY = 0, waT = 0, waVis = false;
    var waAfter = wa.dataset.showAfter && document.querySelector(wa.dataset.showAfter), waBefore = !!waAfter;
    var waConsent = function () { var c = document.getElementById('consent'); return !!c && !c.hidden; };
    var waShow = function () {
      var vis = waReady && !waPast && !waBefore && !waConsent();
      if (vis && !waVis) { waT = Date.now(); waY = window.scrollY; }
      waVis = vis;
      wa.classList.toggle('is-on', vis && !waMin);
      wa.classList.toggle('is-off', waReady && !(vis && !waMin));
      if (waMini) {
        waMini.classList.toggle('is-on', vis && waMin);
        waMini.setAttribute('aria-expanded', String(vis && !waMin));
        waMini.tabIndex = vis && waMin ? 0 : -1;
      }
    };
    var waFold = function () { waMin = true; waShow(); };
    wa.hidden = false;
    if (waMini) waMini.hidden = false;
    setTimeout(function () { waReady = true; waShow(); }, calm.matches ? 0 : +(wa.dataset.delay || 4000));
    if (waAfter && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { waBefore = e.isIntersecting; waShow(); });
      }, {threshold: 0, rootMargin: '0px 0px -100% 0px'}).observe(waAfter);
    } else waBefore = false;
    wa.querySelector('.wacard__x').addEventListener('click', function () { waFold(); if (waMini) waMini.focus(); });
    window.addEventListener('scroll', function () {
      if (!waVis || waMin) return;
      if (Date.now() - waT < 1500) { waY = window.scrollY; return; }
      if (Math.abs(window.scrollY - waY) > 160) waFold();
    }, {passive: true});
    if (waMini) waMini.addEventListener('click', function () { waMin = false; waY = window.scrollY; waT = Date.now(); waShow(); });
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('[data-consent], [data-consent-open]')) setTimeout(waShow, 600);
    });
    var waStop = wa.dataset.hideAt && document.querySelector(wa.dataset.hideAt);
    if (waStop && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { waPast = e.isIntersecting || e.boundingClientRect.top < 0; waShow(); });
      }).observe(waStop);
    }
  }

  var cd = document.querySelector('.countdown[data-until]');
  if (cd) {
    var until = new Date(cd.getAttribute('data-until')).getTime();
    var cdEl = {};
    ['d', 'h', 'm', 's'].forEach(function (k) { cdEl[k] = cd.querySelector('[data-cd="' + k + '"]'); });
    if (calm.matches) ['h', 'm', 's'].forEach(function (k) { cdEl[k].parentNode.hidden = true; });
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var tick = function () {
      var left = Math.max(0, Math.floor((until - Date.now()) / 1000));
      cdEl.d.textContent = Math.floor(left / 86400).toLocaleString(document.documentElement.lang || 'en');
      cdEl.h.textContent = pad(Math.floor(left % 86400 / 3600));
      cdEl.m.textContent = pad(Math.floor(left % 3600 / 60));
      cdEl.s.textContent = pad(left % 60);
    };
    tick();
    if (!calm.matches) setInterval(tick, 1000);
  }

  document.querySelectorAll('.ribbon').forEach(function (rb) {
    var btn = rb.querySelector('.ribbon__pause');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var on = !rb.classList.contains('is-paused');
      rb.classList.toggle('is-paused', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.querySelector('span').textContent = on ? tr('Play') : tr('Pause');
    });
  });

  var cases = document.getElementById('cases');
  if (cases) {
    var tabs = [].slice.call(cases.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
    var ind = cases.querySelector('.cases__ind');
    var list = cases.querySelector('[role="tablist"]');
    cases.classList.add('cases--tabs');
    list.hidden = false;
    var place = function (t) {
      if (!ind) return;
      ind.style.transform = 'translateX(' + t.offsetLeft + 'px) scaleX(' + (t.offsetWidth / 100).toFixed(4) + ')';
    };
    var select = function (i, focus) {
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        panels[k].classList.toggle('is-on', on);
        panels[k].setAttribute('aria-hidden', on ? 'false' : 'true');
        if (on) panels[k].removeAttribute('inert'); else panels[k].setAttribute('inert', '');
      });
      place(tabs[i]);
      if (focus) tabs[i].focus();
    };
    var toTop = function () {
      var r = cases.getBoundingClientRect(), nav = document.getElementById('nav');
      var off = nav ? nav.offsetHeight : 0;
      if (r.top < off) window.scrollTo(0, Math.round(r.top + window.pageYOffset - off));
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(i, false); toTop(); });
      t.addEventListener('keydown', function (e) {
        var k = {ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1}[e.key];
        if (k === undefined) return;
        e.preventDefault();
        select((k + tabs.length) % tabs.length, true);
      });
    });
    var start = Math.max(0, panels.findIndex(function (p) { return p && '#' + p.id === location.hash; }));
    select(start, false);
    addEventListener('hashchange', function () {
      var k = panels.findIndex(function (p) { return p && '#' + p.id === location.hash; });
      if (k > -1) select(k, false);
    });
    addEventListener('resize', function () { place(tabs[tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; })]); }, {passive: true});
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { select(tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; }), false); });
  }
})();
