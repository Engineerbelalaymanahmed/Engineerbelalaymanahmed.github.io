/* ==========================================================================
   EBAA — site features that talk to the shared Supabase project
   One tag on the page:  <script src="/assets/js/ebaa-db.js" defer></script>
   Three jobs, each mounted only where its element exists:
     [data-ebaa-consult]        the 20-minute consultation booking form
     [data-ebaa-views]          one anonymous read counted per article per session
     [data-ebaa-testimonials]   client testimonials, shown only when some exist
   No cookies, no identifiers, no third-party scripts: the only requests go to
   the project's own REST API with the publishable key, and row-level security
   decides what may happen there.
   ========================================================================== */
(function () {
  'use strict';

  var CFG = {
    url: 'https://qhtsitayqvambmjckxnj.supabase.co',
    key: 'sb_publishable_6D0273QmH6XwMDDhdg2cmQ_lO5Kgqja'
  };
  var LANG = (document.documentElement.lang || 'ar').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en';
  var IS_AR = LANG === 'ar';

  var T = {
    ar: {
      name: 'اسمك',
      namePh: 'الاسم الأول والآخر',
      contact: 'رقم الواتساب',
      contactPh: '01xxxxxxxxx',
      business: 'شغلك في سطر',
      businessPh: 'مثال: محل ملابس في الإسكندرية، عايز أزود مبيعاتي من فيسبوك',
      time: 'الوقت اللي يناسبك',
      anyTime: 'أي وقت',
      morning: 'صباحًا (10 – 12)',
      afternoon: 'بعد الظهر (12 – 4)',
      evening: 'مساءً (4 – 8)',
      send: 'احجز الاستشارة',
      sending: 'بنبعت…',
      ok: 'تم الحجز. هبعتلك رسالة واتساب على الرقم ده لتأكيد الميعاد.',
      okWhats: 'لو مستعجل، كلمني على واتساب دلوقتي',
      errName: 'اكتب اسمك الأول.',
      errContact: 'اكتب رقم واتساب صحيح.',
      errRate: 'وصلنا طلبك قبل كده. استنى شوية أو كلمني على واتساب.',
      errGeneric: 'مش قادرين نبعت الطلب دلوقتي. جرّب تاني أو كلمني على واتساب.',
      note: '20 دقيقة مجانًا، على واتساب أو مكالمة. مفيش التزام ومفيش مكالمات مفاجئة.',
      privacy: 'بياناتك بتوصلني أنا بس، ومش بتتبعت لأي حد تاني.'
    },
    en: {
      name: 'Your name',
      namePh: 'First and last name',
      contact: 'WhatsApp number',
      contactPh: '01xxxxxxxxx',
      business: 'Your business in one line',
      businessPh: 'e.g. a clothing shop in Alexandria, I want more sales from Facebook',
      time: 'When suits you',
      anyTime: 'Any time',
      morning: 'Morning (10 – 12)',
      afternoon: 'Afternoon (12 – 4)',
      evening: 'Evening (4 – 8)',
      send: 'Book the consultation',
      sending: 'Sending...',
      ok: 'Booked. I will message you on WhatsApp to confirm the time.',
      okWhats: 'In a hurry? Message me on WhatsApp now',
      errName: 'Please write your name first.',
      errContact: 'Please write a valid WhatsApp number.',
      errRate: 'We already have your request. Give it a little time, or message me on WhatsApp.',
      errGeneric: 'We cannot send the request right now. Try again, or message me on WhatsApp.',
      note: '20 minutes, free, on WhatsApp or a call. No commitment and no surprise calls.',
      privacy: 'Your details reach me only, and are never passed to anyone else.'
    }
  }[IS_AR ? 'ar' : 'en'];

  var WA = 'https://wa.me/201026531399?text=' + encodeURIComponent(IS_AR
    ? 'مرحبًا، عايز أحجز استشارة 20 دقيقة'
    : 'Hello, I would like to book the 20-minute consultation');

  function headers(extra) {
    var h = { apikey: CFG.key, Authorization: 'Bearer ' + CFG.key };
    if (extra) for (var k in extra) h[k] = extra[k];
    return h;
  }

  function rpc(fn, body) {
    return fetch(CFG.url + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: headers({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(body || {})
    }).then(function (r) {
      if (r.status === 204) return null;
      return r.text().then(function (t) {
        var data = null;
        try { data = t ? JSON.parse(t) : null; } catch (e) { data = null; }
        if (!r.ok) {
          var err = new Error('request_failed');
          err.code = data && data.message ? String(data.message) : 'http_' + r.status;
          throw err;
        }
        return data;
      });
    });
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------------------------------------------------------------- consult */
  function mountConsult(box) {
    if (!box || box.getAttribute('data-ready') === '1') return;
    box.setAttribute('data-ready', '1');
    var started = Date.now();
    var page = box.getAttribute('data-page') || '';

    var form = el('form', 'cons-form');
    form.setAttribute('novalidate', 'novalidate');

    var field = function (labelText, input, hint) {
      var w = el('div', 'fld');
      var lab = el('label', null, labelText);
      var id = 'c-' + Math.random().toString(36).slice(2, 8);
      input.id = id;
      lab.setAttribute('for', id);
      w.appendChild(lab);
      w.appendChild(input);
      if (hint) w.appendChild(el('p', 'small mut', hint));
      return w;
    };

    var name = el('input');
    name.type = 'text'; name.name = 'name'; name.autocomplete = 'name';
    name.placeholder = T.namePh; name.maxLength = 80; name.required = true;

    var contact = el('input');
    contact.type = 'tel'; contact.name = 'contact'; contact.autocomplete = 'tel';
    contact.inputMode = 'tel'; contact.placeholder = T.contactPh; contact.maxLength = 20; contact.required = true;

    var business = el('input');
    business.type = 'text'; business.name = 'business'; business.maxLength = 200;
    business.placeholder = T.businessPh;

    var time = el('select');
    time.name = 'time';
    [['', T.anyTime], ['morning', T.morning], ['afternoon', T.afternoon], ['evening', T.evening]].forEach(function (o) {
      var opt = el('option', null, o[1]);
      opt.value = o[0];
      time.appendChild(opt);
    });

    /* Honeypot: a real person never fills a field they cannot see. */
    var trapWrap = el('div', 'trap');
    trapWrap.setAttribute('aria-hidden', 'true');
    var trap = el('input');
    trap.type = 'text'; trap.name = 'website'; trap.tabIndex = -1; trap.autocomplete = 'off';
    trapWrap.appendChild(trap);

    var msg = el('p', 'msg');
    msg.setAttribute('role', 'status');
    msg.setAttribute('aria-live', 'polite');

    var btn = el('button', 'btn p', T.send);
    btn.type = 'submit';

    form.appendChild(field(T.name, name));
    form.appendChild(field(T.contact, contact));
    form.appendChild(field(T.business, business));
    form.appendChild(field(T.time, time));
    form.appendChild(trapWrap);
    form.appendChild(btn);
    form.appendChild(msg);
    form.appendChild(el('p', 'small mut cons-note', T.note));
    form.appendChild(el('p', 'small mut cons-note', T.privacy));

    function say(text, kind) {
      msg.textContent = text;
      msg.className = 'msg' + (kind ? ' ' + kind : '');
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var n = name.value.trim(), c = contact.value.trim();
      if (n.length < 2) { say(T.errName, 'err'); name.focus(); return; }
      if (!/^[0-9+()\-\s]{8,20}$/.test(c) && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(c)) { say(T.errContact, 'err'); contact.focus(); return; }
      btn.disabled = true;
      say(T.sending, '');
      rpc('request_consultation', {
        p_name: n,
        p_contact: c,
        p_business: business.value.trim(),
        p_time: time.value,
        p_lang: LANG,
        p_page: page,
        p_trap: trap.value,
        p_elapsed_ms: Date.now() - started
      }).then(function () {
        form.innerHTML = '';
        var done = el('div', 'cons-done');
        done.appendChild(el('p', 'cons-ok', T.ok));
        var a = el('a', 'btn', T.okWhats);
        a.href = WA; a.target = '_blank'; a.rel = 'noopener noreferrer';
        done.appendChild(a);
        form.appendChild(done);
      }).catch(function (err) {
        btn.disabled = false;
        var code = err && err.code;
        if (code === 'rate_limited') say(T.errRate, 'err');
        else if (code === 'contact_invalid') say(T.errContact, 'err');
        else if (code === 'name_required') say(T.errName, 'err');
        else say(T.errGeneric, 'err');
      });
    });

    box.appendChild(form);
  }

  /* ------------------------------------------------------------------ views */
  function mountViews(box) {
    if (!box) return;
    var slug = box.getAttribute('data-slug');
    var lang = box.getAttribute('data-lang') || LANG;
    if (!slug || !/^[a-z0-9-]{2,80}$/.test(slug)) return;
    var key = 'ebaa-seen-' + slug + '-' + lang;
    try { if (sessionStorage.getItem(key)) return; } catch (e) {}
    var send = function () {
      try { sessionStorage.setItem(key, '1'); } catch (e) {}
      rpc('track_article_view', { p_slug: slug, p_lang: lang }).catch(function () {});
    };
    var later = function () {
      if (document.visibilityState === 'visible') send();
      else document.addEventListener('visibilitychange', function once() {
        if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', once); send(); }
      });
    };
    setTimeout(later, 3000);
  }

  /* ----------------------------------------------------------- testimonials */
  function mountTestimonials(box) {
    if (!box) return;
    var grid = box.querySelector('[data-ebaa-testimonials-grid]') || box;
    fetch(CFG.url + '/rest/v1/testimonials?select=author_name,author_role,quote_ar,quote_en,rating' +
      '&published=eq.true&order=sort_order.asc,created_at.desc&limit=12', { headers: headers() })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (rows) {
        rows = (rows || []).filter(function (r) {
          return (IS_AR ? r.quote_ar : r.quote_en) || r.quote_ar || r.quote_en;
        });
        if (!rows.length) { if (box.parentNode) box.parentNode.removeChild(box); return; }
        rows.forEach(function (r) {
          var quote = (IS_AR ? (r.quote_ar || r.quote_en) : (r.quote_en || r.quote_ar)) || '';
          var card = el('figure', 'tst');
          var q = el('blockquote', null, quote);
          card.appendChild(q);
          if (r.rating && r.rating > 0) {
            var stars = el('p', 'stars');
            stars.setAttribute('aria-label', String(r.rating) + ' / 5');
            stars.textContent = '★★★★★'.slice(0, Math.max(1, Math.min(5, Number(r.rating))));
            card.appendChild(stars);
          }
          var who = el('figcaption', 'who');
          var av = el('span', 'av', (r.author_name || '?').trim().charAt(0));
          av.setAttribute('aria-hidden', 'true');
          var meta = el('span');
          meta.appendChild(el('strong', null, r.author_name || ''));
          if (r.author_role) meta.appendChild(el('span', 'small mut', r.author_role));
          who.appendChild(av);
          who.appendChild(meta);
          card.appendChild(who);
          grid.appendChild(card);
        });
        box.hidden = false;
      })
      .catch(function () { /* stays hidden */ });
  }

  /* --------------------------------------------------------------- phone nav */
  function mountNav() {
    var bar = document.querySelector('header .bar');
    if (!bar || bar.classList.contains('has-navbtn')) return;
    var nav = bar.querySelector('nav');
    if (!nav) return;
    if (!nav.id) nav.id = 'mainnav';
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'navbtn';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', nav.id);
    btn.appendChild(el('span', 'navbtn-ico', '\u2630'));
    btn.appendChild(el('span', 'navbtn-txt', IS_AR ? '\u0627\u0644\u0642\u0627\u0626\u0645\u0629' : 'Menu'));
    btn.firstChild.setAttribute('aria-hidden', 'true');
    bar.insertBefore(btn, nav);
    bar.classList.add('has-navbtn');
    var setOpen = function (open) {
      bar.setAttribute('data-nav-open', open ? '1' : '0');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    setOpen(false);
    btn.addEventListener('click', function () {
      setOpen(bar.getAttribute('data-nav-open') !== '1');
    });
    nav.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  function boot() {
    var i;
    mountNav();
    var consults = document.querySelectorAll('[data-ebaa-consult]');
    for (i = 0; i < consults.length; i++) mountConsult(consults[i]);
    var views = document.querySelectorAll('[data-ebaa-views]');
    for (i = 0; i < views.length; i++) mountViews(views[i]);
    var tst = document.querySelectorAll('[data-ebaa-testimonials]');
    for (i = 0; i < tst.length; i++) mountTestimonials(tst[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
