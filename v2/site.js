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
        // 18/12 : sur telephone le menu couvre l'ecran ; la page ne defile pas dessous
        root.classList.toggle('menu-open', open);
        menu.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      menu.addEventListener('click', function () { setMenu(!nav.classList.contains('nav--open')); });
      // si la fenetre s'elargit menu ouvert (telephone tourne), on le referme
      addEventListener('resize', function () { if (innerWidth > 860 && nav.classList.contains('nav--open')) setMenu(false); }, {passive: true});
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
  // ── la mesure d'audience (18/12/2026) : sept gestes, envoyes a l'outil SANS COOKIE s'il est branche
  //    (Plausible ou Umami : voir tools/analytics/LISEZMOI.md). Sans outil, cocoonTrack ne fait rien.
  //    Aucune donnee personnelle : le nom d'un geste, la page, le bouton (?from=), la langue.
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

  // 18/12 : les traductions. Sur une page traduite, build-i18n.py pose window.COCOON_L10N.
  var L10N = window.COCOON_L10N || {};
  var tr = function (s) { return L10N[s] || s; };
  var fmt = function (n, el) {
    var sep = el.getAttribute('data-sep');
    // data-div (26/11) : un chiffre a virgule. « ×2.4 » compte 0 → 24, affiche n / 10
    var div = parseInt(el.getAttribute('data-div') || '1', 10);
    var v = div > 1 ? (n / div).toFixed(String(div).length - 1).replace('.', /^(es|fr|it)/.test(root.lang) ? ',' : '.') : sep !== null ? String(n).replace(/\B(?=(\d{3})+$)/g, sep || ',') : String(n);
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
  //    07/12 (Mathieu, Owners) : data-stage="flow". Les quatre formules COMPLETES
  //    (971 px de haut) ne tiennent pas dans un ecran fige : la bande n'est plus
  //    fixee. Les cartes montent l'une apres l'autre quand leur rangee entre a
  //    l'ecran (data-rise = decalage) ; les photos traversent l'ECRAN comme avant,
  //    mais seulement la ou la bande est visible (elle coupe ce qui depasse), et
  //    passent sous les cartes. p suit la traversee de la bande, du bas au haut.
  var stage = document.querySelector('[data-stage]');
  // 18/12 : sur telephone, pas de scene (les photos passent en bande, les formules s'empilent : CSS)
  if (stage && !calm.matches && 'IntersectionObserver' in window && !matchMedia('(max-width:860px)').matches) {
    var flow = stage.getAttribute('data-stage') === 'flow';
    // 08/12 (2) (Mathieu : « bloquer l'effet avec le titre au dessus ») : le bloc qui se fige est .formats__stick
    // (le titre, les quatre cartes, la phrase Barcelona), et non plus la rangee de cartes seule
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
        // de -0,5 (la bande entre par le bas) a 1,55 (elle sort par le haut) : les
        // departs (data-d) et durees (data-l) de la scene figee servent tels quels
        // 09/12 (2) (Mathieu : « regle bien l'effet pour que quand on passe a la section suivante la transition soit
        // bonne ») : une photo monte 2 a 3 fois plus vite que la page. Si elle part assez tot, le haut de la section
        // suivante ne la rattrape jamais : la DERNIERE part quand le bas de la scene est encore a (sa hauteur + 80 px)
        // sous l'ecran. Les photos continuent ensuite de passer pendant la pause, au-dessus de la section suivante,
        // et aucune n'est coupee par son bord.
        //  Chaque photo compte avec SA hauteur : la pente retenue est celle de la plus exigeante.
        if (!sSlope) sPhotos.forEach(function (el) { sSlope = Math.max(sSlope, (parseFloat(el.dataset.d) + 0.5) / Math.max(1, r.height - el.offsetHeight - 80)); });
        p = -0.5 + sSlope * (vh - r.top);
        // 07/12 (Mathieu : « pas encore visibles, elles apparaissent une par une, sans transparence ») :
        // la progression de la PAUSE (la rangee collee sous le menu) fait monter les cartes, opaques,
        // depuis sous l'ecran, l'une apres l'autre ; avant la pause, elles sont hors de l'ecran.
        var hold = sRow.parentNode, hr = hold.getBoundingClientRect();
        if (!sTall) sStick = parseFloat(getComputedStyle(sRow).top) || sStick;
        var stickTop = sStick;
        // ecran trop bas pour le bloc entier : il ne se fige pas (il defile normalement)
        var tall = sRow.offsetHeight > vh - stickTop - 8;
        if (tall !== sTall) { sTall = tall; stage.classList.toggle('stage--tall', tall); }
        // 07/12 (6) (Mathieu : « la page est quasiment vide… elles doivent venir tres vite, l'une apres
        // l'autre, apres le titre ») : elles montent DES QUE la rangee entre a l'ecran, et sont toutes
        // en place avant qu'elle se pose sous le menu ; la pause garde les photos qui passent dessous.
        // 07/12 (8) : un peu plus lentes et plus espacees ; la derniere se pose au tout debut de la pause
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
        // 08/12 (2) (Mathieu : « amener plus vite le Barcelona 2028 ») : la phrase arrive juste apres la 4e carte
        if (sNote) {
          var n = out3(clamp01((hp - 1.1) / 0.16));
          sNote.style.opacity = n.toFixed(3);
          sNote.style.transform = n >= 1 ? '' : 'translate3d(0,' + ((1 - n) * 18).toFixed(1) + 'px,0)';
        }
        return;
      }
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
    addEventListener('resize', function () { sSlope = 0; if (sNear) sFrame(); }, {passive: true});
    sFrame();
  }

  // ── 09/12 (4) (Mathieu : « le jaune des 3 case studies doit venir de gauche a droite quand la section est en pleine
  //    page pour qu'on voie l'effet ») : le calque jaune part quand toute la section est a l'ecran (ou qu'elle le
  //    remplit), une seule fois. Sans script ou en mouvement reduit, le jaune est la d'emblee.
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

  // ── le panneau d'une formule (Services ; 08/12, 2 ; Mathieu : « mieux un panneau que 4 pages ») : un clic sur
  //    une carte (ou une ancre #full, #distribution, #lease, #monthly, d'ou qu'elle vienne) ouvre la formule
  //    sous la scene, a sa couleur ; une seule a la fois ; « × » ou Echap referme. Sans ce script, les quatre
  //    formules restent visibles, a la suite. La couleur descend (CSS, .is-wiping) ; ici, on ne pose que des etats.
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
    // un lien direct (#lease) : le navigateur cale lui aussi la page sur la formule ; cette marge l'amene au
    // meme endroit que nous, le haut du panneau (offsetTop : sans la translation de l'entree)
    var fMargin = function (one) {
      var y = 0, el = one;
      while (el && el !== fp) { y += el.offsetTop; el = el.offsetParent; }
      one.style.scrollMarginTop = Math.max(0, y - (parseFloat(getComputedStyle(root).scrollPaddingTop) || 0)) + 'px';
    };
    var fTop = function (how) { scrollTo({top: Math.round(fp.getBoundingClientRect().top + pageYOffset), behavior: how}); };
    var fOpen = function (id, o) {
      var one = fOne(id); if (!one) return;
      o = o || {};
      // la couleur d'avant reste dessous pendant que la nouvelle descend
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
    // un lien direct (services.html#lease) : la formule est ouverte a l'arrivee
    var fHash = location.hash.slice(1);
    if (fOne(fHash)) {
      fOpen(fHash, {url: false, jump: true, focus: false});
      // les polices et les images arrivent apres : on recale tant que la personne n'a pas defile elle-meme
      var fMoved = false, fSettle = function () { if (fMoved || fNow !== fHash) return; fMargin(fOne(fHash)); fTop('instant'); };
      ['wheel', 'touchstart', 'keydown', 'mousedown'].forEach(function (ev) { addEventListener(ev, function () { fMoved = true; }, {passive: true, once: true}); });
      addEventListener('load', function () { fSettle(); setTimeout(fSettle, 250); });
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(fSettle);
    }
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
    // 07/12 (Mathieu : « la page doit devenir rouge une fois que la crique disparait ») :
    // data-tint-after="<selecteur>" retient le rouge tant que cet element est encore a l'ecran
    // (sous le menu). Sur la home : la photo de la crique.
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
    var waMin = (wa.hasAttribute('data-mini') || matchMedia('(max-width:860px)').matches) && !!waMini,   /* 18/12 : sur telephone, la pastille d'emblee (la carte couvrait un tiers de l'ecran) */
       waPast = false, waReady = false, waY = 0, waT = 0, waVis = false;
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
      cdEl.d.textContent = Math.floor(left / 86400).toLocaleString(document.documentElement.lang || 'en');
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
      btn.querySelector('span').textContent = on ? tr('Play') : tr('Pause');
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
