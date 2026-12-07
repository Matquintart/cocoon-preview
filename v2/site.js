/* Comportements communs a toutes les pages (02/11/2026) : la nav (verre,
   theme et menu mobile), les revelations au defilement, les compteurs, et
   depuis le 12/11 : le trait de marqueur du hero, la scene Owners (photos qui
   traversent, cartes qui montent), le moment de couleur et le bouton du ruban
   d'avis. Le formulaire vit dans form.js.
   Charge en defer : le DOM est complet quand il s'execute. Ce qui est propre
   a une page (diaporama, formulaire) reste dans la page. */
(function () {
  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');

  // ── nav. Transparente en haut de page, verre des le premier defilement —
  //    au-dessus du hero compris, comme chez Vita. Et le theme de la bande qui
  //    passe sous la barre : texte Bone sur photo et Ink, texte Ink sur Bone.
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
      // 18/11, nuit : sur une bande OCRE (les grandes phrases, le haut de
      // Results), le bouton ocre et le lien de la page en cours disparaissaient
      nav.classList.toggle('nav--terra', theme === 'terra');
      nav.classList.toggle('is-scrolled', window.scrollY > 8);
      // la banniere Barcelona 2028 de la home s'efface des qu'on descend
      if (hasBar) document.body.classList.toggle('bar-gone', window.scrollY > 8);
    };
    var hasBar = document.body.classList.contains('has-bar');
    var request = function () { if (!pending) { pending = true; requestAnimationFrame(update); } };
    update();
    addEventListener('scroll', request, {passive: true});
    addEventListener('resize', request, {passive: true});
    // 19/11 : une image paresseuse qui se charge decale les bandes sans aucun
    // defilement ; le theme du menu se recale aussi quand la page change de taille
    addEventListener('load', request);
    if ('ResizeObserver' in window) new ResizeObserver(request).observe(document.body);

    // le filet vertical se cale juste apres le logo
    var rule = document.getElementById('ruleLogo');
    var placeRule = function () {
      if (!rule) return;
      var box = nav.getBoundingClientRect(), logo = nav.querySelector('.nav__logo').getBoundingClientRect();
      rule.style.left = Math.round(logo.right - box.left + parseFloat(getComputedStyle(nav).paddingLeft) * 0.5) + 'px';
    };
    placeRule();
    addEventListener('resize', placeRule, {passive: true});

    // le menu du mobile : sous 860 px, les liens passent dans un panneau
    var menu = nav.querySelector('.nav__menu');
    if (menu) {
      var setMenu = function (open) {
        nav.classList.toggle('nav--open', open);
        menu.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      menu.addEventListener('click', function () { setMenu(!nav.classList.contains('nav--open')); });
      nav.querySelectorAll('.nav__links a').forEach(function (a) {
        a.addEventListener('click', function () { setMenu(false); });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('nav--open')) { setMenu(false); menu.focus(); }
      });
    }
  }

  // ── les apparitions du hero sont figees une fois jouees
  setTimeout(function () { root.classList.add('revealed'); }, 2400);

  // ── les chiffres montent, une seule fois, a l'entree dans le champ.
  //    2006 est une DATE : la faire compter depuis zero n'aurait aucun sens,
  //    ses quatre chiffres roulent et se fixent. Les autres comptent vraiment.
  var fmt = function (n, el) {
    var sep = el.getAttribute('data-sep');
    // data-div (26/11) : un chiffre a virgule. « ×2.4 » compte 0 → 24, affiche n / 10
    var div = parseInt(el.getAttribute('data-div') || '1', 10);
    var v = div > 1 ? (n / div).toFixed(String(div).length - 1) : sep !== null ? String(n).replace(/\B(?=(\d{3})+$)/g, sep || ',') : String(n);
    return (el.getAttribute('data-prefix') || '') + v + (el.getAttribute('data-suffix') || '');
  };
  var run = function (el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    var target = parseInt(el.getAttribute('data-count'), 10);
    // data-from : le point de depart (12/11). « Top 5% » descend de 100 a 5 :
    // on grimpe dans le classement.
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
          // chaque chiffre se fixe l'un apres l'autre, de gauche a droite
          out += e > (i + 1) / (digits + 0.6) ? String(target)[i] : String(Math.floor(Math.random() * 10));
        }
        el.textContent = out;
      } else {
        el.textContent = fmt(roll ? target : Math.round(from + (target - from) * e), el);
      }
      if (k < 1) requestAnimationFrame(frame); else el.textContent = fmt(target, el);
    })(performance.now());
  };
  // ── la dynamique (20/11, Mathieu : « les transitions tardent », « il ne faut
  //    pas tout animer ») : le contenu courant [data-reveal] est DEJA LA quand on
  //    arrive (il se revele un ecran a l'avance) ; seuls les MOMENTS [data-moment]
  //    (methode, post-its, pancartes, chiffres en images) jouent a l'ecran ; les
  //    compteurs comptent quand ils sont visibles. Controle : tools/check-reveal.mjs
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
    // les chiffres partent de leur point de depart (0, ou data-from), a l'ecran
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var from = el.hasAttribute('data-from') ? parseInt(el.getAttribute('data-from'), 10) : 0;
      el.textContent = fmt(from, el);
      count.observe(el);
    });
    // le filet des 4 s (dans chaque page) ne joue que si ce script n'a pas tourne
    root.classList.add('js-ok');
  } else {
    document.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.add('is-in'); });
  }
  if (calm.matches) {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      el.dataset.done = '1'; el.textContent = fmt(parseInt(el.getAttribute('data-count'), 10), el);
    });
  }
  // v5 (12/11) : PLUS de filet qui lance les compteurs a 4,1 s. Il les faisait
  // compter hors de l'ecran : un visiteur qui lisait le hero plus de 4 s ne les
  // voyait jamais bouger (Mathieu : « les chiffres doivent etre animes »).
  // Le HTML porte deja les valeurs finales : sans IntersectionObserver ou en
  // reduced-motion, elles restent simplement affichees.

  var clamp01 = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var out3 = function (t) { return 1 - Math.pow(1 - t, 3); };

  // ── la scene Owners de la home (12/11 ; reference CoverManager, zone
  //    « Solicita una demo »). La bande reste fixe (sticky) pendant ~0,9 ecran
  //    de defilement (1,5 jusqu'au 12/11 ; Mathieu : « un petit peu long ») ;
  //    p va de 0 (elle se fixe) a 1 (elle repart). Les temps ont ete
  //    multiplies par 5/3 : le debut se passe comme avant, la fin est coupee.
  //    - chaque photo a son depart (data-d) et sa duree (data-l), en part de
  //      p : elle part sous l'ecran et le traverse ; une petite rotation
  //      (data-r, en degres) se redresse en montant ;
  //    - chaque carte monte a sa place a partir de data-rise ;
  //    - « Find your formula » arrive en dernier.
  //    transform et opacity seulement, un rAF, et seulement quand la bande est
  //    pres de l'ecran. En reduced-motion (ou sans IntersectionObserver), rien
  //    n'est fixe : .stage--live n'est pas pose, la CSS montre tout, immobile.
  var stage = document.querySelector('[data-stage]');
  if (stage && !calm.matches && 'IntersectionObserver' in window) {
    stage.classList.add('stage--live');
    var sPhotos = [].slice.call(stage.querySelectorAll('.sp'));
    var sCards = [].slice.call(stage.querySelectorAll('[data-rise]'));
    var sGo = stage.querySelector('.owners__go');
    var sNear = false, sTick = false;
    var sFrame = function () {
      sTick = false;
      var r = stage.getBoundingClientRect(), vh = window.innerHeight;
      var span = Math.max(1, r.height - vh);
      var p = clamp01(-r.top / span);
      // 20/11 (Mathieu : « figees quand on arrive ») : les cartes suivent une
      // progression qui commence DES L'ENTREE de la bande par le bas de l'ecran
      // (pe < 0 tant qu'elle n'est pas collee en haut) ; les photos gardent p.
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
    // les photos sont dans une boite qui coupe ce qui depasse : le chargement
    // paresseux du navigateur ne les verrait qu'au dernier moment. On les
    // demande un ecran avant que la bande arrive.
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
    addEventListener('resize', function () { if (sNear) sFrame(); }, {passive: true});
    sFrame();
  }

  // ── le moment rouge (v5 ; reference Index Ventures) : quand la bande des
  //    proprietaires passe au milieu de l'ecran, TOUTE LA PAGE devient rouge
  //    (body.is-tinted allume le calque fixe .tint), et redevient claire en
  //    sortant. Seule l'opacite du calque change (CSS).
  var tintEls = [].slice.call(document.querySelectorAll('[data-tint]'));
  if (tintEls.length && 'IntersectionObserver' in window) {
    // 20/11 : data-tint="ink" fait passer la page au NOIR (Barcelona 2028, les
    // slogans) : body.is-inked ; sans valeur, c'est le rouge de la home.
    var tinted = new Set();
    var tio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) tinted.add(e.target); else tinted.delete(e.target); });
      var ink = false, red = false;
      tinted.forEach(function (el) { if (el.getAttribute('data-tint') === 'ink') ink = true; else red = true; });
      document.body.classList.toggle('is-tinted', red);
      document.body.classList.toggle('is-inked', ink);
    }, {rootMargin: '-46% 0px -46% 0px'});
    tintEls.forEach(function (el) { tio.observe(el); });
  }

  // ── la banniere Barcelona 2028 de la home (13/11, soir) : son bouton la ferme
  //    le temps de la visite (13/11, nuit : sessionStorage ; elle revient a la
  //    visite suivante). 19/11 : plus de memoire du tout, sur toutes les pages.
  //    18/11, tard (Mathieu : « le menu ne doit pas descendre ») : plus
  //    d'entree glissee ; banniere et menu sont a leur place des le chargement.
  var bar = document.getElementById('bcnbar');
  if (bar) {
    bar.querySelector('.bcnbar__x').addEventListener('click', function () {
      // 19/11 : rien n'est memorise ; elle revient au chargement suivant
      document.documentElement.classList.add('bar-off');
    });
  }

  // ── WhatsApp (19/11) : le numero, a UN SEUL endroit. Aujourd'hui le fixe de
  //    l'agence ; Mathieu va creer un numero WhatsApp : le remplacer ICI (format
  //    international sans + ni espaces). Tous les liens [data-wa] le reprennent.
  var WHATSAPP = '34935005058';
  document.querySelectorAll('[data-wa], a[href^="https://wa.me/"]').forEach(function (a) { a.href = 'https://wa.me/' + WHATSAPP; });
  //    la carte WhatsApp de Contact glisse depuis le bas a droite apres 4 s ;
  //    la croix la cache pour la page en cours (rien n'est memorise)
  //    21/11 (soir) : data-hide-at="#direct" (Barcelona 2028) la retire quand ce bloc,
  //    qui a deja WhatsApp, arrive a l'ecran ou est depasse ; elle revient si l'on remonte
  //    26/11 (Mathieu) : sur toutes les pages (partial wacard). Elle se replie en
  //    pastille (#wamini) au premier defilement apres son arrivee, ou par la croix ;
  //    un clic sur la pastille la rouvre.
  var wa = document.getElementById('wacard'), waMini = document.getElementById('wamini');
  if (wa) {
    var waMin = wa.hasAttribute('data-mini') && !!waMini, waPast = false, waReady = false, waY = 0, waT = 0, waVis = false;
    var waAfter = wa.dataset.showAfter && document.querySelector(wa.dataset.showAfter), waBefore = !!waAfter;
    //    ni tant que le bandeau des cookies est ouvert : il est au meme endroit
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
    //    07/12 (Mathieu) : sur Contact, elle s ouvre presque tout de suite (data-delay, en ms)
    setTimeout(function () { waReady = true; waShow(); }, calm.matches ? 0 : +(wa.dataset.delay || 4000));
    //    la home : la carte attend que le hero (et son bouton pause) soit passe
    if (waAfter && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { waBefore = e.isIntersecting; waShow(); });
      }, {threshold: 0, rootMargin: '0px 0px -100% 0px'}).observe(waAfter);
    } else waBefore = false;
    wa.querySelector('.wacard__x').addEventListener('click', function () { waFold(); if (waMini) waMini.focus(); });
    window.addEventListener('scroll', function () {
      //    pas dans la seconde et demie qui suit son arrivee : elle ne clignote pas
      if (!waVis || waMin) return;
      if (Date.now() - waT < 1500) { waY = window.scrollY; return; }
      if (Math.abs(window.scrollY - waY) > 160) waFold();
    }, {passive: true});
    if (waMini) waMini.addEventListener('click', function () { waMin = false; waY = window.scrollY; waT = Date.now(); waShow(); });
    //    le bandeau des cookies se ferme en 0,5 s (consent.js) : la carte arrive ensuite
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

  // ── le decompte de Barcelona 2028 (20/11) : la date n'est ecrite qu'une fois,
  //    dans data-until (fin des licences : decret-loi 3/2023, en vigueur le
  //    9/11/2023, cinq ans). Seul le texte change, chaque seconde. En mouvement
  //    reduit : les jours seulement, sans tic-tac.
  var cd = document.querySelector('.countdown[data-until]');
  if (cd) {
    var until = new Date(cd.getAttribute('data-until')).getTime();
    var cdEl = {};
    ['d', 'h', 'm', 's'].forEach(function (k) { cdEl[k] = cd.querySelector('[data-cd="' + k + '"]'); });
    if (calm.matches) ['h', 'm', 's'].forEach(function (k) { cdEl[k].parentNode.hidden = true; });
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var tick = function () {
      var left = Math.max(0, Math.floor((until - Date.now()) / 1000));
      cdEl.d.textContent = Math.floor(left / 86400).toLocaleString('en');
      cdEl.h.textContent = pad(Math.floor(left % 86400 / 3600));
      cdEl.m.textContent = pad(Math.floor(left % 3600 / 60));
      cdEl.s.textContent = pad(left % 60);
    };
    tick();
    if (!calm.matches) setInterval(tick, 1000);
  }

  // ── le ruban d'avis (Results, depuis le 13/11 au soir) : son bouton pause. Le
  //    survol et le focus le mettent aussi en pause (CSS).
  document.querySelectorAll('.ribbon').forEach(function (rb) {
    var btn = rb.querySelector('.ribbon__pause');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var on = !rb.classList.contains('is-paused');
      rb.classList.toggle('is-paused', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.querySelector('span').textContent = on ? 'Play' : 'Pause';
    });
  });

  // ── Results : les cas en onglets (13/11, Mathieu : « des boutons CASE STUDY
  //    1 2 3 dans le meme espace »). Sans JS, la classe .cases--tabs n'est pas
  //    posee : les trois cas restent l'un sous l'autre et les onglets caches.
  //    Clavier : fleches gauche/droite, Debut/Fin. L'ancre (#terrace, #artdeco,
  //    #calm, visees par la home) ouvre le bon cas. Un filet glisse sous
  //    l'onglet actif (transform seulement).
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
    // 13/11, soir (Mathieu : « on n'arrive pas a cliquer les boutons en lisant
    // le cas ») : la barre des onglets est collante (CSS) ; au changement de
    // cas, on revient en haut du cas si on etait plus bas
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
    // 13/11, nuit : les lignes de la carte de chaleur menent a leur cas (#terrace…)
    addEventListener('hashchange', function () {
      var k = panels.findIndex(function (p) { return p && '#' + p.id === location.hash; });
      if (k > -1) select(k, false);
    });
    addEventListener('resize', function () { place(tabs[tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; })]); }, {passive: true});
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { select(tabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; }), false); });
  }
})();
