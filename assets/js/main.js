// Scroll-nav
window.addEventListener('scroll', function () {
  document.getElementById('nav').classList.toggle('scrolled', window.scrollY > 80);
});

// Mobile menu
var menu = document.getElementById('mobileMenu');
document.getElementById('hamburger').addEventListener('click', function () { menu.classList.toggle('open'); });
document.getElementById('mobileClose').addEventListener('click', function () { menu.classList.remove('open'); });
menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { menu.classList.remove('open'); }); });

// Language toggle (keuze blijft bewaard tussen pagina's via localStorage)
var lang = 'nl';
try { lang = localStorage.getItem('e4-lang') || 'nl'; } catch (e) {}
var langBtn = document.getElementById('langBtn');
function renderLangBtn() {
  var nlClass = lang === 'nl' ? 'active' : 'inactive';
  var enClass = lang === 'en' ? 'active' : 'inactive';
  langBtn.innerHTML = '<span class="' + nlClass + '">NL</span><span class="lang-sep">/</span><span class="' + enClass + '">EN</span>';
}
function setLang(l) {
  lang = l;
  try { localStorage.setItem('e4-lang', l); } catch (e) {}
  document.querySelectorAll('[data-nl]').forEach(function (el) {
    var val = el.getAttribute('data-' + l);
    if (val === null) return;
    // <meta> heeft geen inhoud, daar moet de vertaling in het content-attribuut.
    if (el.tagName === 'META') el.setAttribute('content', val);
    // <title> loopt bewust mee in deze tak: innerHTML op een title zet document.title
    // en vertaalt entiteiten (&amp; wordt &), wat textContent niet doet.
    else el.innerHTML = val;
  });
  document.documentElement.lang = l;
  renderLangBtn();
}
langBtn.addEventListener('click', function () { setLang(lang === 'nl' ? 'en' : 'nl'); });
setLang(lang);

// Formulier: inline verzenden naar Netlify + bevestigingsbericht in beeld
function showFormSuccess(form) {
  var wrap = form.parentNode;
  var msg = wrap.querySelector('.form-success');
  form.style.display = 'none';
  if (msg) { msg.hidden = false; msg.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
}
// Selecteer op het verborgen form-name-veld, niet op data-netlify: zodra
// formulierdetectie in Netlify aanstaat, haalt de buildstap data-netlify en
// netlify-honeypot uit de HTML. Lokaal werkt het dan wel en live niet, en dan
// doet het formulier een gewone POST - de bezoeker verlaat de pagina en ziet
// de bevestiging nooit. Het form-name-veld blijft wel staan.
// Mislukt het verzenden, dan zeggen we dat ook. Eerder verscheen de bevestiging
// altijd, ook bij een fout: de bezoeker dacht dat het bericht was aangekomen en
// wij kregen het nooit. fetch gooit alleen bij een netwerkfout, dus een 404 of
// 500 van Netlify moet apart worden afgevangen via res.ok.
function showFormError(form) {
  var err = form.parentNode.querySelector('.form-error');
  if (!err) {
    err = document.createElement('p');
    err.className = 'form-error';
    err.setAttribute('role', 'alert');
    var mail = '<a href="mailto:info@e4partners.nl">info@e4partners.nl</a>';
    err.setAttribute('data-nl', 'Verzenden is niet gelukt. Probeer het opnieuw of mail ons op ' + mail + '.');
    err.setAttribute('data-en', 'Sending failed. Please try again or email us at ' + mail + '.');
    form.parentNode.insertBefore(err, form.nextSibling);
  }
  err.innerHTML = err.getAttribute('data-' + lang);
  err.hidden = false;
}
document.querySelectorAll('input[name="form-name"]').forEach(function (veld) {
  var form = veld.form || veld.closest('form');
  if (!form) return;
  var knop = form.querySelector('[type="submit"]');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var oud = form.parentNode.querySelector('.form-error');
    if (oud) oud.hidden = true;
    if (knop) knop.disabled = true;
    var body = new URLSearchParams(new FormData(form)).toString();
    fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body })
      .then(function (res) {
        if (!res.ok) throw new Error('status ' + res.status);
        showFormSuccess(form);
      })
      .catch(function () {
        if (knop) knop.disabled = false;
        showFormError(form);
      });
  });
});

// Diensten-accordion (homepage): één rij tegelijk open
document.querySelectorAll('.acc-list').forEach(function (list) {
  var items = list.querySelectorAll('.acc-item');
  // aria-expanded vertelt een schermlezer of een rij open of dicht staat.
  function sync() {
    items.forEach(function (o) {
      var r = o.querySelector('.acc-row');
      if (r) r.setAttribute('aria-expanded', o.classList.contains('open') ? 'true' : 'false');
    });
  }
  items.forEach(function (it, idx) {
    if (idx === 0) it.classList.add('open');
    var row = it.querySelector('.acc-row');
    if (row) row.addEventListener('click', function () {
      var wasOpen = it.classList.contains('open');
      items.forEach(function (o) { o.classList.remove('open'); });
      if (!wasOpen) it.classList.add('open');
      sync();
    });
  });
  sync();
});

// Diensten-matrix (factor-plot): klik een dienst, factoren schuiven mee
(function () {
  var tabs = document.querySelectorAll('.mx-tab');
  if (!tabs.length) return;
  // Factoren: vacaturevolume · integratie · snelheid van impact · continuïteit · kosten per hire
  // Let op: op 'kosten per hire' betekent hoog duurder, niet beter.
  var VALS = { rpo: [75,60,25,90,20], ir: [75,95,80,50,50], ws: [20,10,80,25,80] };
  var markers = document.querySelectorAll('.mx-marker');
  var panels = document.querySelectorAll('.mx-panel');
  function select(k) {
    var v = VALS[k]; if (!v) return;
    markers.forEach(function (m, i) { m.style.left = v[i] + '%'; });
    panels.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-k') === k); });
    tabs.forEach(function (t) { t.classList.toggle('on', t.getAttribute('data-k') === k); });
  }
  tabs.forEach(function (t) { t.addEventListener('click', function () { select(t.getAttribute('data-k')); }); });
  select('rpo'); // matrix opent op de eerste dienst (volgorde: RPO, Interim, W&S)
})();

// Scroll-reveal: elementen faden zacht omhoog zodra ze in beeld komen
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Inhoudsblokken, niet hele secties: .g-sec heeft een eigen achtergrondkleur,
  // dus opacity:0 daarop laat de pagina erdoorheen schijnen (lichte flits op donker).
  // De quote-sectie staat er bewust niet in: die hoort er gewoon te staan.
  // LET OP: zet hier niets in dat verborgen begint en pas later wordt uitgeklapt.
  // .g-acc-body (de accordeonpanelen) stond hier en bleef daardoor op opacity 0:
  // een dichtgeklapt paneel komt nooit in beeld, dus de observer vuurt er nooit op,
  // en wie daarna zo'n dienst openklapte kreeg een leeg vak. De .acc-list eromheen
  // onthult het hele blok al.
  var sel = [
    '.g-head', '.g-block', '.g-person', '.g-services-media',                  // redesign
    '.service-card', '.team-card', '.testi-card', '.case-card', '.stat',      // overige pagina's
    '.info-card', '.detail-text', '.acc-list', '.mx-body', '.contact-form',
    '.about-left', '.cta-left', '.cta-right', '.logos', '.related-services h2'
  ].join(', ');
  var els = [].slice.call(document.querySelectorAll(sel));
  if (!els.length) return;
  els.forEach(function (el) {
    el.classList.add('reveal');
    var sibs = el.parentElement ? [].slice.call(el.parentElement.children) : [];
    var idx = sibs.indexOf(el);
    if (idx > 0) el.style.transitionDelay = Math.min(idx * 80, 320) + 'ms';
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      // Ook tonen als het element al voorbij is gescrold (boven de viewport),
      // anders blijft het permanent onzichtbaar bij snel scrollen of een sprong.
      if (e.isIntersecting || e.boundingClientRect.top < 0) {
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
  els.forEach(function (el) { io.observe(el); });

  // Vangnet, en sloop dit net zomin als de check hierboven. De controle op
  // boundingClientRect.top werkt alleen als de waarnemer uberhaupt meldt. Schiet
  // een element tussen twee metingen door volledig voorbij - snel wielen, de
  // scrollbalk slepen, End indrukken - dan gaat de verhouding van 0 naar 0 zonder
  // de drempel van 0,12 te raken en komt er nooit een melding. Zulke blokken bleven
  // permanent op opacity 0. Deze veeg loopt mee met het scrollen en onthult alsnog
  // alles wat boven de viewport is beland.
  var open = els.slice();
  var gepland = false;
  function veeg() {
    gepland = false;
    for (var i = open.length - 1; i >= 0; i--) {
      var el = open[i];
      if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top >= 0) continue;
      el.classList.add('is-visible');
      io.unobserve(el);
      open.splice(i, 1);
    }
    if (!open.length) window.removeEventListener('scroll', opScroll);
  }
  function opScroll() {
    if (gepland) return;
    gepland = true;
    requestAnimationFrame(veeg);
  }
  window.addEventListener('scroll', opScroll, { passive: true });
})();

// Logostrip: dupliceer de set voor een naadloze marquee-loop
(function () {
  var lm = document.getElementById('logoMarquee');
  if (lm) lm.innerHTML += lm.innerHTML;
})();
