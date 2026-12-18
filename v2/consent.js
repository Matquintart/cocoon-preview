/* Consentement aux cookies — une seule source pour toutes les pages.
 *
 * Regle (Mathieu, 02/11/2026) : du tracage viendra, donc une vraie banniere.
 * Refuser doit etre aussi facile qu'accepter : deux pilules identiques, jamais
 * un « Accept » colore face a un lien gris. Rien de mesurant n'est charge avant
 * un « Accept » explicite. Le choix est garde dans le navigateur (stockage
 * strictement necessaire, exempte de consentement).
 *
 * Pour brancher un outil de mesure le jour venu : l'ajouter dans loadAnalytics()
 * et NULLE PART AILLEURS. Changer CONSENT_KEY redemande le choix a tout le monde
 * (a faire si la liste des outils change).
 *
 * Toute page qui inclut ce fichier recoit la banniere ; tout element portant
 * data-consent-open la rouvre.
 */
(function () {
  var CONSENT_KEY = 'cocoon-consent-v1';

  function loadAnalytics() {
    // le portillon. Aucun outil n'est branche a ce jour (02/11/2026).
  }

  function read() { try { return JSON.parse(localStorage.getItem(CONSENT_KEY)); } catch (e) { return null; } }
  function write(ok) {
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify({analytics: ok, at: new Date().toISOString()})); } catch (e) {}
  }

  // en bas a droite, petite : elle ne doit masquer ni « List your property »
  // ni la ligne des destinations du hero.
  var css = '' +
    '.consent{position:fixed;right:clamp(1rem,2.4vw,2rem);bottom:clamp(1rem,2.4vw,2rem);z-index:60;' +
    'width:min(380px,calc(100vw - 2rem));padding:1.35rem 1.4rem 1.25rem;color:#F7F4EE;' +
    'background:rgba(15,14,12,.88);-webkit-backdrop-filter:blur(14px) saturate(140%);backdrop-filter:blur(14px) saturate(140%);' +
    'border:1px solid rgba(247,244,238,.16);box-shadow:0 30px 60px -30px rgba(0,0,0,.7),0 2px 8px rgba(0,0,0,.25);' +
    'opacity:0;transform:translateY(14px);pointer-events:none;transition:opacity .5s cubic-bezier(.22,1,.36,1),transform .5s cubic-bezier(.22,1,.36,1)}' +
    '.consent.is-open{opacity:1;transform:none;pointer-events:auto}' +
    '.consent[hidden]{display:none}' +
    '.consent__title{margin:0 0 .5rem;font:600 .95rem/1.3 "Outfit",sans-serif;letter-spacing:-.01em}' +
    '.consent__text{margin:0 0 1.1rem;color:rgba(247,244,238,.70);font:500 .88rem/1.55 "Instrument Sans",sans-serif}' +
    '.consent__text a{border-bottom:1px solid currentColor;color:inherit;text-decoration:none}' +
    '.consent__text a:hover,.consent__text a:focus-visible{color:#F7F4EE;outline:none}' +
    '.consent__acts{display:grid;grid-template-columns:1fr 1fr;gap:.6rem}' +
    '.consent__btn{display:inline-flex;align-items:center;justify-content:center;padding:.8rem 1rem;border-radius:999px;' +
    'border:1px solid rgba(247,244,238,.45);background:none;color:#F7F4EE;cursor:pointer;' +
    'font:600 .8125rem/1 "Outfit",sans-serif;letter-spacing:.12em;text-transform:uppercase;min-height:2.75rem;' +
    'transition:background-color .4s cubic-bezier(.22,1,.36,1),color .4s cubic-bezier(.22,1,.36,1),transform .4s cubic-bezier(.22,1,.36,1)}' +
    '.consent__btn:hover,.consent__btn:focus-visible{background:#F7F4EE;color:#0F0E0C;border-color:#F7F4EE}' +
    '.consent__btn:focus-visible{outline:2px solid #F7F4EE;outline-offset:3px}' +
    '.consent__btn:active{transform:translateY(1px)}' +
    '@media (prefers-reduced-motion:reduce){.consent{transition:none}}';

  var policy = document.documentElement.getAttribute('data-legal') || 'legal.html';
  // 18/12 : les traductions (window.COCOON_L10N, pose par build-i18n.py sur les pages traduites)
  var L10N = window.COCOON_L10N || {};
  function t(s) { return L10N[s] || s; }
  var html = '' +
    '<p class="consent__title" id="consentTitle">' + t('Cookies') + '</p>' +
    '<p class="consent__text" id="consentText">' + t('We’d like to measure how this site is used, to improve it. Analytics cookies are only set if you accept.') +
    ' <a href="' + policy + '#cookies">' + t('Learn more') + '</a></p>' +
    '<div class="consent__acts">' +
    '<button class="consent__btn" type="button" data-consent="reject">' + t('Decline') + '</button>' +
    '<button class="consent__btn" type="button" data-consent="accept">' + t('Accept') + '</button>' +
    '</div>';

  function init() {
    var style = document.createElement('style'); style.textContent = css; document.head.appendChild(style);
    var box = document.createElement('div');
    box.className = 'consent'; box.id = 'consent'; box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-labelledby', 'consentTitle');
    box.setAttribute('aria-describedby', 'consentText');
    box.innerHTML = html;
    document.body.appendChild(box);

    function open() { box.hidden = false; requestAnimationFrame(function () { box.classList.add('is-open'); }); }
    function close() { box.classList.remove('is-open'); setTimeout(function () { box.hidden = true; }, 500); }

    box.querySelectorAll('[data-consent]').forEach(function (b) {
      b.addEventListener('click', function () {
        var ok = b.getAttribute('data-consent') === 'accept';
        write(ok); close();
        if (ok) loadAnalytics();
      });
    });
    document.querySelectorAll('[data-consent-open]').forEach(function (b) { b.addEventListener('click', open); });

    var prior = read();
    if (prior === null) setTimeout(open, 1400);
    else if (prior.analytics) loadAnalytics();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
