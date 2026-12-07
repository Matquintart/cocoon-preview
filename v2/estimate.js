/* La page d'estimation (07/12/2026, Mathieu : « garder le controle du lead et
 * continuer le process du funnel », « avoir un suivi du lead »).
 *
 * Le formulaire en trois etapes : le bien › la personne › son objectif.
 *  - L'etape 2 (coordonnees + consentement) CREE le lead : une ligne « partial »
 *    dans le Google Sheet, meme si la personne s'arrete la.
 *  - L'envoi de l'etape 3 met la meme ligne a « complete » (meme identifiant).
 *  - Chaque demande porte d'ou elle vient : ?from= (la page et le bouton, poses
 *    sur chaque lien du site), le referent, les utm_*. Aucun cookie.
 *
 * LEAD_ENDPOINT : l'adresse de l'application web Apps Script
 * (tools/lead-sheet/LISEZMOI.md). VIDE tant que Mathieu ne l'a pas deployee :
 * le formulaire compose alors un e-mail pret a partir dans la messagerie du
 * visiteur, et le DIT (comme form.js). On ne teste jamais l'envoi.
 */
(function () {
  var LEAD_ENDPOINT = '';
  var TO = 'hello@cocoonbarcelona.com';
  var T = {
    errFields: 'Please fill in the fields marked above.',
    errConsent: 'Please tick the box so that we can use your details.',
    subject: 'Estimate request · ',
    fail: 'Something went wrong. Please write to us at ' + TO + ' or on WhatsApp.'
  };
  var FORMULA = {full: 'full', distribution: 'distribution', review: 'distribution', lease: 'lease',
                 longstay: 'longstay', barcelona: 'barcelona'};

  var form = document.getElementById('estForm');
  if (!form) return;
  var card = document.getElementById('estimate');
  var thanks = document.getElementById('thanks');
  var steps = [].slice.call(form.querySelectorAll('.est__step'));
  var marks = [].slice.call(card.querySelectorAll('.est__steps li'));
  var status = form.querySelector('.form__status');
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var q = new URLSearchParams(location.search);
  var el = function (n) { return form.elements[n]; };
  var clip = function (s, n) { return String(s || '').slice(0, n); };

  // ── ce que l'adresse apporte
  var f = q.get('f');
  if (FORMULA[f]) el('formula').value = FORMULA[f];
  if (q.get('where')) el('where').value = clip(q.get('where'), 200);
  if (q.get('listing')) {
    el('listing').value = clip(q.get('listing'), 300);
    el('today').value = 'Rented to holiday guests';
  }
  if (f === 'review') document.getElementById('estEyebrow').textContent = 'Free listing review · within 3 days';

  // ── le suivi : identifiant, origine, referent, campagne
  var ref = '';
  try {
    if (document.referrer) {
      var r = new URL(document.referrer);
      ref = r.origin === location.origin ? r.pathname.split('/').pop() || 'index.html' : r.hostname;
    }
  } catch (e) {}
  var from = clip(q.get('from'), 80) || (ref ? 'link@' + ref : 'direct');
  if ((from === 'nav' || from === 'foot') && ref) from += '@' + ref;
  el('lead').value = 'L' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2, 6).toUpperCase();
  el('from').value = from;
  el('referrer').value = clip(ref, 120);
  ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { el(k).value = clip(q.get(k), 80); });
  el('landed').value = new Date().toISOString();

  // ── les etapes
  var now = 0;
  function say(msg) { status.textContent = msg || ''; status.className = 'form__status full' + (msg ? ' is-error' : ''); }
  function show(i, focus) {
    now = i;
    steps.forEach(function (s, k) { s.hidden = k !== i; });
    marks.forEach(function (m, k) {
      m.classList.toggle('is-on', k === i);
      m.classList.toggle('is-done', k < i);
      if (k === i) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current');
    });
    card.style.setProperty('--est-step', i);
    say('');
    if (focus) {
      var first = steps[i].querySelector('input:not([type=hidden]):not([type=radio]), select, textarea');
      if (first) first.focus({preventScroll: true});
      var top = card.getBoundingClientRect().top;
      if (top < 0) card.scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'start'});
    }
  }
  function valid(i) {
    var bad = [].slice.call(steps[i].querySelectorAll('input, select, textarea')).filter(function (x) { return !x.checkValidity(); })[0];
    if (!bad) return true;
    say(bad.name === 'consent' ? T.errConsent : T.errFields);
    bad.focus();
    return false;
  }

  // ── ce qui part : chaque champ rempli, une seule fois
  function data(stage) {
    var d = {stage: stage, page: location.pathname.split('/').pop()};
    [].forEach.call(form.elements, function (x) {
      if (!x.name || x.type === 'button' || x.type === 'submit') return;
      if ((x.type === 'radio' || x.type === 'checkbox') && !x.checked) return;
      if (x.tagName === 'SELECT') d[x.name] = x.options[x.selectedIndex].text;
      else d[x.name] = x.value.trim();
    });
    return d;
  }
  function post(stage) {
    if (!LEAD_ENDPOINT) return Promise.resolve(false);
    // text/plain : pas de requete prealable ; no-cors : Apps Script ne renvoie pas d'en-tete CORS
    return fetch(LEAD_ENDPOINT, {method: 'POST', mode: 'no-cors', keepalive: true,
      headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(data(stage))})
      .then(function () { return true; });
  }

  function next() {
    if (!valid(now)) return;
    // l'etape 2 franchie : le lead existe (« partial »)
    if (now === 1) post('partial').catch(function () {});
    show(now + 1, true);
  }
  form.addEventListener('click', function (e) {
    var b = e.target.closest('[data-next], [data-back]');
    if (!b) return;
    if (b.hasAttribute('data-back')) show(now - 1, true); else next();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    // Entree dans un champ des etapes 1 et 2 : on avance, on n'envoie pas
    if (now < steps.length - 1) { next(); return; }
    if (!valid(now)) return;
    if (LEAD_ENDPOINT) {
      post('complete').then(function () { done(false); }, function () { say(T.fail); });
      return;
    }
    // pas encore de service branche : un e-mail pret a partir, et on le dit
    var d = data('complete'), lines = [];
    Object.keys(d).forEach(function (k) { if (d[k] && k !== 'consent' && k !== 'stage') lines.push(k + ': ' + d[k]); });
    location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(T.subject + (d.formula || '') + ' · ' + (d.where || '')) +
      '&body=' + encodeURIComponent(lines.join('\n'));
    done(true);
  });

  function done(mail) {
    var name = el('name').value.trim().split(/\s+/)[0];
    thanks.querySelector('[data-name]').textContent = name ? ', ' + name : '';
    thanks.querySelector('[data-mail]').hidden = !mail;
    form.hidden = true;
    card.querySelector('.est__steps').hidden = true;
    thanks.hidden = false;
    thanks.focus({preventScroll: true});
    try { history.replaceState(null, '', location.pathname + location.search + '#thanks'); } catch (e) {}
  }

  // ── les boutons du bas de page remontent au formulaire, sur l'etape en cours
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-to-form]');
    if (!a) return;
    e.preventDefault();
    card.scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'center'});
    var first = (thanks.hidden ? steps[now] : thanks).querySelector('input:not([type=hidden]):not([type=radio]), select, a');
    if (first) setTimeout(function () { first.focus({preventScroll: true}); }, calm ? 0 : 600);
  });

  show(0, false);
})();
