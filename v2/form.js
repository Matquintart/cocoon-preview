/* Le formulaire, commun a toutes les pages (04/11/2026).
 *
 * Un seul formulaire, plusieurs portes : « List your property » (nav),
 * « What could your home earn? » (hero), chaque formule (Owners), la bande
 * « Barcelona, until 2028 and after » et la carte « Already renting it out? »
 * (« Already on Airbnb? » jusqu'au 12/11).
 * Tout lien portant data-ask ouvre la fenetre ; sans JS (ou sans <dialog>),
 * le meme lien mene a contact.html pre-rempli.
 *
 *   data-ask   = list | estimate | full | distribution | lease | review |
 *                barcelona | longstay
 *   data-where = le lieu a pre-remplir (« Barcelona »)
 *
 * Deux portes DORMANTES depuis le 10/11/2026, sans aucun bouton qui y mene :
 * « dest » (une page de campagne par destination) et « guest » (un voyageur
 * qui cherche un sejour long). Elles restent pour le jour ou ces pages
 * reviennent ; l'archive est dans Cocoon/archives/site-retire-2026-11-10/.
 *
 * Le point d'arrivee est ICI et nulle part ailleurs. VIDE tant qu'aucun
 * service n'est branche : le formulaire compose alors un e-mail pret a partir
 * dans la messagerie du visiteur, et le DIT — la v1 affichait « Sent ✓ » sans
 * rien envoyer, on ne refait pas ca. Pour recevoir directement : creer une cle
 * sur web3forms.com (gratuit, une adresse e-mail suffit), mettre ici
 * 'https://api.web3forms.com/submit' et la cle dans FORM_KEY.
 *
 * Tous les textes sont dans T : c'est ce qu'il faudra traduire.
 */
(function () {
  var FORM_ENDPOINT = '';
  var FORM_KEY = '';
  var TO = 'hello@cocoonbarcelona.com';

  var T = {
    close: 'Close',
    eyebrow: {owner: 'Owners', guest: 'Long stays · Barcelona'},
    title: {
      list: 'List your property',
      estimate: 'What could your home earn?',
      lease: 'Ask for a lease offer',
      full: 'Request a proposal',
      distribution: 'Get a free listing review',
      review: 'Get a free listing review',
      barcelona: 'Your home in Barcelona',
      longstay: 'Rent your home by the month',
      dest: 'Own a home in {where}?',
      guest: 'Find me a long stay'
    },
    lede: {
      owner: 'Tell us about your home, and we’ll tell you what it could earn. No commitment.',
      guest: 'Tell us your dates — we’ll find you a home in Barcelona.'
    },
    formula: 'Formula',
    // la commission d'abord, le loyer fixe ensuite (Mathieu, 10/11)
    formulas: [['unsure', 'Not sure yet'], ['full', 'Full service'], ['distribution', 'Distribution only'],
               ['lease', 'Fixed-rent lease'], ['longstay', 'Stays of a month or more'],
               ['barcelona', 'Barcelona — until 2028, and after']],
    where: 'Where is your home?', wherePh: 'City, neighbourhood or address',
    // 12/11 (Mathieu) : pas seulement Airbnb — le bien peut etre sur Booking.com
    listing: 'Your listing link (optional)', listingPh: 'Airbnb, Booking.com…',
    when: 'When would you like to start?', whens: ['This season', 'Next season', 'Just exploring'],
    arrival: 'Arrival', length: 'Length of stay', lengths: ['1 month', '2 months', '3 months'],
    guests: 'Guests', guestsOpts: ['1', '2', '3', '4 or more'],
    budget: 'Budget per month (optional)', budgetPh: 'e.g. €2,500',
    name: 'Name', email: 'Email', phone: 'Phone (optional)', message: 'Anything else? (optional)',
    consent: 'I agree that Cocoon Holidays SL uses these details to answer me.', privacy: 'Privacy policy',
    send: 'Send',
    errConsent: 'Please tick the box so we can answer you.',
    errFields: 'Please fill in your name and a valid email.',
    ok: 'Thank you — your message has reached us.',
    fail: 'Something went wrong. Please write to ' + TO + '.',
    mailto: 'Your email app should open with your message ready to send. If nothing happens, write to ' + TO + '.',
    subject: 'Cocoon — '
  };

  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)');
  var fine = matchMedia('(pointer: fine)');
  var policy = root.getAttribute('data-legal') || 'legal.html';

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c];
    });
  }

  // ── l'envoi, pour tout form[data-send] : la fenetre ET la page Contact
  function labelOf(el) {
    var l = el.closest('label'), s = l && l.querySelector('span');
    return (s ? s.textContent : el.name).replace(/\s*\(optional\)\s*$/i, '');
  }
  function valueOf(el) {
    return el.tagName === 'SELECT' ? el.options[el.selectedIndex].text : el.value.trim();
  }
  function subjectOf(form) {
    var get = function (n) { var el = form.elements[n]; return el && el.value ? valueOf(el) : ''; };
    if (form.getAttribute('data-mode') === 'guest') return 'Long stay Barcelona · ' + [get('arrival'), get('length')].filter(Boolean).join(' · ');
    if (form.getAttribute('data-mode') === 'owner') return 'Owner · ' + [get('formula'), get('where')].filter(Boolean).join(' · ');
    return get('intent') || 'Enquiry';
  }
  function send(form) {
    var status = form.querySelector('.form__status');
    var say = function (msg, kind) { status.textContent = msg; status.className = 'form__status' + (kind ? ' is-' + kind : ''); };
    if (!form.checkValidity()) {
      var bad = form.querySelector(':invalid');
      say(bad && bad.name === 'consent' ? T.errConsent : T.errFields, 'error');
      if (bad) bad.focus();
      return;
    }
    var subject = T.subject + subjectOf(form);
    if (FORM_ENDPOINT) {
      var d = new FormData(form);
      d.append('access_key', FORM_KEY);
      d.append('subject', subject);
      fetch(FORM_ENDPOINT, {method: 'POST', body: d, headers: {Accept: 'application/json'}})
        .then(function (r) { if (!r.ok) throw r; form.reset(); say(T.ok, 'ok'); })
        .catch(function () { say(T.fail, 'error'); });
      return;
    }
    var lines = [];
    [].forEach.call(form.elements, function (el) {
      if (!el.name || el.name === 'consent' || el.type === 'hidden' || el.type === 'submit') return;
      // 26/11 : une case non cochee (« Call me back ») ne s'ecrit pas
      if (el.type === 'checkbox' && !el.checked) return;
      var v = valueOf(el);
      if (v) lines.push(labelOf(el) + ': ' + v);
    });
    location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\n'));
    say(T.mailto, 'ok');
  }
  document.addEventListener('submit', function (e) {
    if (!e.target.hasAttribute('data-send')) return;
    e.preventDefault();
    send(e.target);
  });

  // ── la fenetre
  var supported = typeof HTMLDialogElement === 'function' && 'showModal' in HTMLDialogElement.prototype;
  if (!supported) return;
  var dlg, form, trigger;

  function field(label, control, full) {
    return '<label' + (full ? ' class="full"' : '') + '><span class="smallcaps">' + label + '</span>' + control + '</label>';
  }
  function select(name, items, value) {
    return '<select name="' + name + '">' + items.map(function (it) {
      var v = Array.isArray(it) ? it[0] : it, t = Array.isArray(it) ? it[1] : it;
      return '<option value="' + esc(v) + '"' + (v === value ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('') + '</select>';
  }
  // nom, e-mail, puis ce que la variante ajoute, puis le consentement et l'envoi
  function tail(extra) {
    return field(T.name, '<input type="text" name="name" autocomplete="name" required>') +
      field(T.email, '<input type="email" name="email" autocomplete="email" required>') + (extra || '') +
      '<label class="form__consent full"><input type="checkbox" name="consent" required><span>' + T.consent +
      ' <a href="' + policy + '#privacy">' + T.privacy + '</a></span></label>' +
      '<div class="form__send"><button class="pill pill--main" type="submit">' + T.send +
      ' <svg viewBox="0 0 16 10" aria-hidden="true"><use href="#arrow"/></svg></button>' +
      '<p class="form__status" role="status" aria-live="polite"></p></div>';
  }
  function ownerFields(kind, where, listing) {
    var formula = {lease: 'lease', full: 'full', longstay: 'longstay', barcelona: 'barcelona',
                   distribution: 'distribution', review: 'distribution'}[kind] || 'unsure';
    return field(T.formula, select('formula', T.formulas, formula), true) +
      field(T.where, '<input type="text" name="where" value="' + esc(where) + '" placeholder="' + T.wherePh + '" autocomplete="street-address">', true) +
      field(T.listing, '<input type="text" name="listing" value="' + esc(listing) + '" placeholder="' + T.listingPh + '" inputmode="url">', true) +
      tail(field(T.phone, '<input type="tel" name="phone" autocomplete="tel">') +
        field(T.when, select('when', T.whens, '')) +
        field(T.message, '<textarea name="message" rows="3"></textarea>', true));
  }
  function guestFields() {
    var months = [], d = new Date();
    for (var i = 0; i < 12; i++) {
      var m = new Date(d.getFullYear(), d.getMonth() + i, 1);
      months.push([m.getFullYear() + '-' + ('0' + (m.getMonth() + 1)).slice(-2), m.toLocaleString('en-GB', {month: 'long', year: 'numeric'})]);
    }
    return field(T.arrival, select('arrival', months, months[1][0])) +
      field(T.length, select('length', T.lengths, T.lengths[0])) +
      field(T.guests, select('guests', T.guestsOpts, '2')) +
      field(T.budget, '<input type="text" name="budget" placeholder="' + T.budgetPh + '">') +
      tail(field(T.message, '<textarea name="message" rows="3"></textarea>', true));
  }

  function build() {
    dlg = document.createElement('dialog');
    dlg.className = 'ask'; dlg.id = 'ask';
    dlg.setAttribute('aria-labelledby', 'askTitle');
    dlg.innerHTML = '<div class="ask__panel">' +
      '<button class="ask__close" type="button" aria-label="' + T.close + '"><span aria-hidden="true"></span></button>' +
      '<p class="eyebrow" id="askEyebrow"></p>' +
      '<h2 class="ask__title" id="askTitle"></h2>' +
      '<p class="ask__lede" id="askLede"></p>' +
      '<form class="form" novalidate data-send></form>' +
      '</div>';
    document.body.appendChild(dlg);
    form = dlg.querySelector('form');
    dlg.querySelector('.ask__close').addEventListener('click', close);
    // Echap passe par « cancel » : on garde la sortie animee
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });
    // la fenetre couvre tout l'ecran : un clic qui la touche elle, et non le
    // panneau, est un clic sur le fond
    dlg.addEventListener('click', function (e) { if (e.target === dlg) close(); });
    dlg.addEventListener('close', function () {
      root.classList.remove('ask-open');
      if (trigger && trigger.focus) trigger.focus();
    });
  }
  function open(kind, where, listing, el) {
    if (!dlg) build();
    trigger = el;
    var guest = kind === 'guest';
    dlg.querySelector('#askEyebrow').textContent = guest ? T.eyebrow.guest : T.eyebrow.owner;
    dlg.querySelector('#askTitle').textContent = kind === 'dest' && where
      ? T.title.dest.replace('{where}', where) : (T.title[kind] || T.title.list);
    dlg.querySelector('#askLede').textContent = guest ? T.lede.guest : T.lede.owner;
    form.setAttribute('data-mode', guest ? 'guest' : 'owner');
    form.innerHTML = guest ? guestFields() : ownerFields(kind, where || '', listing || '');
    root.classList.add('ask-open');
    dlg.showModal();
    requestAnimationFrame(function () { dlg.classList.add('is-open'); });
    var first = form.querySelector('[name=where]:placeholder-shown, [name=name]');
    if (fine.matches && first) first.focus();
    else { var t = dlg.querySelector('#askTitle'); t.setAttribute('tabindex', '-1'); t.focus(); }
  }
  function close() {
    dlg.classList.remove('is-open');
    var done = function () { if (dlg.open) dlg.close(); };
    if (calm.matches) done(); else setTimeout(done, 280);
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-ask]');
    if (!a) return;
    e.preventDefault();
    open(a.getAttribute('data-ask'), a.getAttribute('data-where') || '', '', a);
  });
  // la carte « Already on Airbnb? » : un vrai formulaire GET, intercepte ici
  document.addEventListener('submit', function (e) {
    var f = e.target;
    if (!f.hasAttribute('data-ask-form')) return;
    e.preventDefault();
    var input = f.querySelector('input[name=listing]');
    open(f.getAttribute('data-ask-form'), '', input ? input.value.trim() : '', f.querySelector('button') || f);
  });
})();
