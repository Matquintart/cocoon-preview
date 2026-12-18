/* Le formulaire de Contact : la SEULE porte d'entree du site (09/12/2026).
 *
 * Mathieu, 09/12 : « il ne faut pas une page estimate… Tout doit passer par la page Contact car je pense
 * que c'est plus simple » ; « il faut que ce soit simple pour eux de nous ecrire ».
 * Repris de estimate.js (07/12 : « garder le controle du lead », « avoir un suivi du lead ») :
 *  - Une demande = un envoi = une ligne dans le Google Sheet.
 *  - Rien n'est demande en plus : la formule vient du bouton clique (?f=), l'origine de ?from=
 *    (la page et le bouton, poses sur chaque lien du site), du referent et des utm_*. Aucun cookie.
 *  - Le lien de l'annonce tape dans la carte « Send us your listing » (bas des pages) arrive ici,
 *    dans le champ VISIBLE du meme nom (?listing=).
 *  - Le titre du formulaire suit le bouton clique.
 *  - « Call me back » coche : le telephone devient obligatoire. Sinon il est facultatif.
 *  - Un champ piege, invisible : un robot qui le remplit n'envoie rien.
 *
 * LEAD_ENDPOINT : l'adresse de l'application web Apps Script (tools/lead-sheet/LISEZMOI.md).
 * VIDE tant que Mathieu ne l'a pas deployee : le formulaire compose alors un e-mail pret a partir
 * dans la messagerie du visiteur, et le DIT. On ne teste jamais l'envoi.
 *
 * Tous les textes sont dans T, FORMULA et HEAD : c'est ce qu'il faudra traduire.
 */
(function () {
  var LEAD_ENDPOINT = '';
  var TO = 'mat@cocoonbarcelona.com';
  // 18/12 : les traductions. Sur une page traduite, build-i18n.py pose window.COCOON_L10N
  // (texte anglais -> texte traduit) ; tout texte AFFICHE passe par t('...').
  // Ce qui part vers le Sheet (FORMULA, subject) reste en anglais : une seule langue a lire.
  var L10N = window.COCOON_L10N || {};
  function t(s) { return L10N[s] || s; }
  var T = {
    errFields: t('Please fill in your name and a valid email.'),
    errPhone: t('Please add your phone number so that we can call you back.'),
    errConsent: t('Please tick the box so that we can use your details.'),
    subject: 'Cocoon · ',
    fail: t('Something went wrong. Please write to us at {to} or on WhatsApp.').replace('{to}', TO),
    // 09/12 (4) (Mathieu : « supprimer within one working day, pour ne pas se donner de contrainte »)
    next: t('We answer every owner personally.'),
    nextEstimate: t('Your free estimate follows within three days.')
  };
  // ce que dit le bouton clique (?f=) ; ecrit en clair dans la demande
  var FORMULA = {full: 'Full service', distribution: 'Distribution only', review: 'Free listing review',
                 lease: 'Fixed-rent lease', longstay: 'Monthly stays', barcelona: 'Barcelona — until 2028, and after'};
  // le titre du formulaire, selon la porte : [titre, ligne dessous]
  var ESTIMATE = t('Our estimate within three days — free.');
  var HEAD = {
    write: [t('Write to us.'), ''],
    estimate: [t('What should your home earn?'), ESTIMATE],
    review: [t('Free listing review.'), t('Our feedback within three days — free.')],
    lease: [t('Fixed-rent lease.'), t('Ask for an offer — no commitment.')]
  };
  // le nom de la formule, tel qu'on l'AFFICHE dans le titre du formulaire
  var FORMULA_SHOWN = {full: t('Full service'), distribution: t('Distribution only'), longstay: t('Monthly stays'),
                       barcelona: t('Barcelona — until 2028, and after')};

  var form = document.getElementById('contactForm');
  if (!form) return;
  var card = document.getElementById('write');
  var thanks = document.getElementById('thanks');
  var status = form.querySelector('.form__status');
  var send = form.querySelector('[type=submit]');
  var q = new URLSearchParams(location.search);
  var el = function (n) { return form.elements[n]; };
  var clip = function (s, n) { return String(s || '').slice(0, n); };

  // ── ce que l'adresse apporte : la porte, la formule, le lien de l'annonce
  var f = q.get('f');
  var mode = f === 'review' || (q.has('listing') && !FORMULA[f]) ? 'review' : f === 'lease' ? 'lease' : FORMULA[f] ? 'formula' : q.has('from') ? 'estimate' : 'write';
  var head = mode === 'formula' ? [(FORMULA_SHOWN[f] || FORMULA[f]) + '.', t('What should your home earn?') + ' ' + ESTIMATE] : HEAD[mode];
  document.getElementById('formTitle').textContent = head[0];
  var sub = document.getElementById('formSub');
  sub.textContent = head[1]; sub.hidden = !head[1];
  el('formula').value = FORMULA[f] || {review: FORMULA.review, estimate: 'Estimate — formula not chosen', write: 'Message'}[mode];
  el('where').value = clip(q.get('where'), 200);
  if (q.get('listing')) el('listing').value = clip(q.get('listing'), 300);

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

  // ── « Call me back » : le telephone devient obligatoire
  var phone = el('phone'), callback = el('callback');
  var phoneLabel = phone.closest('label').querySelector('span'), phoneText = phoneLabel.textContent;
  function syncPhone() {
    phone.required = callback.checked;
    phoneLabel.textContent = callback.checked ? phoneText.replace(/\s*\([^)]*\)\s*$/, '') : phoneText;
  }
  callback.addEventListener('change', syncPhone);
  syncPhone();

  function say(msg) { status.textContent = msg || ''; status.className = 'form__status' + (msg ? ' is-error' : ''); }
  function valid() {
    var bad = [].slice.call(form.querySelectorAll('input, select, textarea')).filter(function (x) { return !x.checkValidity(); })[0];
    if (!bad) return true;
    say(bad.name === 'consent' ? T.errConsent : bad.name === 'phone' ? T.errPhone : T.errFields);
    bad.focus();
    return false;
  }

  // ── ce qui part : chaque champ rempli, une seule fois (jamais le champ piege)
  function data() {
    var d = {stage: 'complete', page: location.pathname.split('/').pop(), lang: document.documentElement.lang || 'en'};
    [].forEach.call(form.elements, function (x) {
      if (!x.name || x.name === 'website' || x.type === 'button' || x.type === 'submit') return;
      if ((x.type === 'radio' || x.type === 'checkbox') && !x.checked) return;
      d[x.name] = x.value.trim();
    });
    return d;
  }
  function post() {
    // 18/12 : on LIT la reponse du Sheet (« ok »). Avant, tout envoi etait compte comme reussi,
    // meme si le script refusait la demande : le visiteur voyait « merci » et la demande etait perdue.
    // text/plain : pas de requete prealable. Si le navigateur ne peut pas lire la reponse (CORS),
    // on renvoie la meme demande sans la lire (no-cors) : l'identifiant evite tout doublon, et
    // une vraie panne de reseau fait echouer cet envoi-la aussi.
    var body = JSON.stringify(data());
    var head = {'Content-Type': 'text/plain;charset=utf-8'};
    return fetch(LEAD_ENDPOINT, {method: 'POST', keepalive: true, headers: head, body: body})
      .then(function (r) { return r.text(); })
      .then(function (txt) { if (txt.trim() !== 'ok') throw new Error('refused'); return true; },
            function () { return fetch(LEAD_ENDPOINT, {method: 'POST', mode: 'no-cors', keepalive: true, headers: head, body: body}).then(function () { return true; }); });
  }

  var sent = false;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sent || !valid()) return;
    say('');
    // le champ piege est rempli : un robot. On remercie, on n'envoie rien.
    if (el('website').value) { done(false); return; }
    sent = true; send.disabled = true;
    if (LEAD_ENDPOINT) {
      post().then(function () { done(false); }, function () { sent = false; send.disabled = false; say(T.fail); });
      return;
    }
    // pas encore de service branche : un e-mail pret a partir, et on le dit
    var d = data(), lines = [];
    Object.keys(d).forEach(function (k) { if (d[k] && k !== 'consent' && k !== 'stage') lines.push(k + ': ' + d[k]); });
    location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(T.subject + (d.formula || '') + ' · ' + (d.name || '')) +
      '&body=' + encodeURIComponent(lines.join('\n'));
    done(true);
  });

  function done(mail) {
    var name = el('name').value.trim().split(/\s+/)[0];
    thanks.querySelector('[data-name]').textContent = name ? ', ' + name : '';
    thanks.querySelector('[data-next]').textContent = mode === 'write' ? T.next : T.nextEstimate;
    thanks.querySelector('[data-mail]').hidden = !mail;
    if (window.cocoonTrack && !el('website').value) window.cocoonTrack('Form sent', {door: mode, from: el('from').value, callback: callback.checked ? 'yes' : 'no', lang: document.documentElement.lang || 'en'});
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus({preventScroll: true});
    if (card.getBoundingClientRect().top < 0) card.scrollIntoView({block: 'start'});
    try { history.replaceState(null, '', location.pathname + location.search + '#thanks'); } catch (e) {}
  }
})();
