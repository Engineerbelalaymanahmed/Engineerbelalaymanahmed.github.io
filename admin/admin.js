/* ==========================================================================
   EBAA — owner console (/admin/)
   Signs in with the owner's own account, then reads and writes only what the
   database lets an owner do: article read totals, testimonials, consultation
   requests, and the Telegram notification setup. Nothing here is public.
   ========================================================================== */
(function () {
  'use strict';

  var CFG = {
    url: 'https://qhtsitayqvambmjckxnj.supabase.co',
    key: 'sb_publishable_6D0273QmH6XwMDDhdg2cmQ_lO5Kgqja'
  };
  var sb = window.supabase.createClient(CFG.url, CFG.key);
  var $ = function (s) { return document.querySelector(s); };

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function status(msg, kind) {
    var n = $('#status');
    n.textContent = msg || '';
    n.className = 'small adm-status' + (kind ? ' ' + kind : '');
  }
  function fmt(d) {
    try {
      return new Date(d).toLocaleString('ar-EG', { dateStyle: 'medium', timeStyle: 'short' });
    } catch (e) { return String(d || ''); }
  }
  function errText(err) {
    var m = (err && (err.message || err.error_description || err.code)) || '';
    if (/not_owner/.test(m)) return 'الحساب ده مش حساب صاحب الموقع.';
    if (/token_invalid/.test(m)) return 'التوكن شكله غلط. خده تاني من BotFather.';
    if (/token_missing/.test(m)) return 'مفيش توكن محفوظ. احفظ التوكن الأول.';
    if (/no_message_found/.test(m)) return 'مفيش رسالة منك للبوت. افتح البوت وابعتله أي رسالة وبعدين اضغط ربط تاني.';
    if (/no_response/.test(m)) return 'لسه مفيش رد من تليجرام. استنى ثانية واضغط ربط تاني.';
    if (/not_linked/.test(m)) return 'الإشعارات مش مربوطة لسه.';
    if (/Invalid login credentials/i.test(m)) return 'الإيميل أو الباسورد غلط.';
    return m || 'حصل خطأ. جرّب تاني.';
  }

  var articles = null;
  function articleTitles() {
    if (articles) return Promise.resolve(articles);
    return fetch('/data/articles.json').then(function (r) { return r.ok ? r.json() : []; })
      .then(function (list) {
        var map = {};
        (list || []).forEach(function (a) {
          var t = (a.langs && (a.langs.ar || a.langs.en)) || {};
          map[a.slug] = t.title || a.slug;
        });
        articles = map;
        return map;
      }).catch(function () { articles = {}; return articles; });
  }

  /* ------------------------------------------------------------------ tabs */
  function showTab(name) {
    var tabs = document.querySelectorAll('.adm-tabs .tab[data-tab]');
    Array.prototype.forEach.call(tabs, function (t) {
      t.setAttribute('aria-selected', t.getAttribute('data-tab') === name ? 'true' : 'false');
    });
    ['views', 'testimonials', 'leads', 'notify'].forEach(function (p) {
      var panel = $('#panel-' + p);
      if (panel) panel.hidden = p !== name;
    });
    if (name === 'views') loadViews();
    if (name === 'testimonials') loadTestimonials();
    if (name === 'leads') loadLeads();
    if (name === 'notify') loadNotify();
  }

  /* ----------------------------------------------------------------- views */
  function loadViews() {
    var body = $('#views-body');
    body.textContent = '…';
    Promise.all([
      sb.from('article_view_totals').select('slug,total,last30').order('total', { ascending: false }).limit(200),
      articleTitles()
    ]).then(function (res) {
      var rows = res[0].data || [], map = res[1];
      if (res[0].error) { body.textContent = errText(res[0].error); return; }
      if (!rows.length) { body.textContent = 'لسه مفيش قراءات مسجلة.'; return; }
      var total = rows.reduce(function (n, r) { return n + (r.total || 0); }, 0);
      var table = el('table', 'adm-table');
      var head = el('tr');
      ['المقال', 'آخر 30 يوم', 'الإجمالي'].forEach(function (h) { head.appendChild(el('th', null, h)); });
      var thead = el('thead'); thead.appendChild(head); table.appendChild(thead);
      var tb = el('tbody');
      rows.forEach(function (r) {
        var tr = el('tr');
        var td = el('td');
        var a = el('a', null, map[r.slug] || r.slug);
        a.href = '/articles/' + r.slug + '/';
        a.target = '_blank'; a.rel = 'noopener';
        td.appendChild(a);
        tr.appendChild(td);
        tr.appendChild(el('td', 'num', String(r.last30 == null ? 0 : r.last30)));
        tr.appendChild(el('td', 'num', String(r.total == null ? 0 : r.total)));
        tb.appendChild(tr);
      });
      table.appendChild(tb);
      body.textContent = '';
      body.appendChild(el('p', 'small mut', 'إجمالي القراءات المسجلة: ' + total));
      body.appendChild(table);
    }).catch(function (e) { body.textContent = errText(e); });
  }

  /* ---------------------------------------------------------- testimonials */
  function loadTestimonials() {
    var body = $('#tst-body');
    body.textContent = '…';
    sb.from('testimonials').select('*').order('created_at', { ascending: false })
      .then(function (r) {
        body.textContent = '';
        if (r.error) { body.textContent = errText(r.error); return; }
        var rows = r.data || [];
        if (!rows.length) { body.appendChild(el('p', 'adm-empty', 'مفيش آراء لسه. القسم في الموقع مخفي لحد ما تضيف أول رأي.')); return; }
        rows.forEach(function (t) {
          var card = el('div', 'adm-item');
          var top = el('div', 'top');
          top.appendChild(el('strong', null, t.author_name));
          if (t.author_role) top.appendChild(el('span', 'mut small', t.author_role));
          top.appendChild(el('span', 'when', fmt(t.created_at)));
          top.appendChild(el('span', 'when', t.published ? '· منشور' : '· مخفي'));
          card.appendChild(top);
          card.appendChild(el('p', null, t.quote_ar || t.quote_en || ''));
          if (t.quote_ar && t.quote_en) card.appendChild(el('p', 'small mut', t.quote_en));
          var acts = el('div', 'acts');
          var toggle = el('button', 'btn', t.published ? 'إخفاء' : 'نشر');
          toggle.type = 'button';
          toggle.addEventListener('click', function () {
            sb.from('testimonials').update({ published: !t.published }).eq('id', t.id)
              .then(function (res) { if (res.error) status(errText(res.error), 'err'); else { status('تم التحديث.', 'ok'); loadTestimonials(); } });
          });
          var del = el('button', 'btn', 'مسح');
          del.type = 'button';
          del.addEventListener('click', function () {
            if (!confirm('تمسح رأي ' + t.author_name + '؟')) return;
            sb.from('testimonials').delete().eq('id', t.id)
              .then(function (res) { if (res.error) status(errText(res.error), 'err'); else { status('تم المسح.', 'ok'); loadTestimonials(); } });
          });
          acts.appendChild(toggle); acts.appendChild(del);
          card.appendChild(acts);
          body.appendChild(card);
        });
      });
  }

  /* ----------------------------------------------------------------- leads */
  function loadLeads() {
    var body = $('#leads-body');
    body.textContent = '…';
    sb.from('consultation_requests').select('*').order('created_at', { ascending: false }).limit(200)
      .then(function (r) {
        body.textContent = '';
        if (r.error) { body.textContent = errText(r.error); return; }
        var rows = r.data || [];
        if (!rows.length) { body.appendChild(el('p', 'adm-empty', 'مفيش طلبات استشارة لسه.')); return; }
        rows.forEach(function (c) {
          var card = el('div', 'adm-item');
          var top = el('div', 'top');
          top.appendChild(el('strong', null, c.name));
          top.appendChild(el('span', 'when', fmt(c.created_at)));
          if (c.status && c.status !== 'new') top.appendChild(el('span', 'when', '· ' + c.status));
          card.appendChild(top);
          var line = el('p', 'small');
          var wa = el('a', null, c.contact);
          wa.href = 'https://wa.me/' + String(c.contact).replace(/[^0-9]/g, '');
          wa.target = '_blank'; wa.rel = 'noopener noreferrer';
          line.appendChild(wa);
          if (c.preferred_time) line.appendChild(document.createTextNode(' · ' + c.preferred_time));
          if (c.page) line.appendChild(document.createTextNode(' · من صفحة ' + c.page));
          card.appendChild(line);
          if (c.business) card.appendChild(el('p', null, c.business));
          var acts = el('div', 'acts');
          if (c.status !== 'done') {
            var done = el('button', 'btn', 'تم الرد');
            done.type = 'button';
            done.addEventListener('click', function () {
              sb.from('consultation_requests').update({ status: 'done' }).eq('id', c.id)
                .then(function (res) { if (res.error) status(errText(res.error), 'err'); else { status('تم.', 'ok'); loadLeads(); } });
            });
            acts.appendChild(done);
          }
          var del = el('button', 'btn', 'مسح');
          del.type = 'button';
          del.addEventListener('click', function () {
            if (!confirm('تمسح طلب ' + c.name + '؟')) return;
            sb.from('consultation_requests').delete().eq('id', c.id)
              .then(function (res) { if (res.error) status(errText(res.error), 'err'); else { status('تم المسح.', 'ok'); loadLeads(); } });
          });
          acts.appendChild(del);
          card.appendChild(acts);
          body.appendChild(card);
        });
      });
  }

  /* ------------------------------------------------------------ notify */
  function loadNotify() {
    var box = $('#nt-status');
    box.textContent = '…';
    sb.rpc('notify_status').then(function (r) {
      if (r.error) { box.textContent = errText(r.error); return; }
      var s = r.data || {};
      if (s.enabled && s.chat_id) {
        box.className = 'adm-state ok';
        box.textContent = 'الإشعارات شغالة على تليجرام. أي أوردر جديد هيوصلك هنا.';
      } else if (s.has_token) {
        box.className = 'adm-state warn';
        box.textContent = 'التوكن محفوظ بس لسه مش مربوط. ابعت رسالة للبوت وبعدين اضغط "ربط الإشعارات".';
      } else {
        box.className = 'adm-state';
        box.textContent = 'الإشعارات مش متظبطة. اتبع الخطوات فوق.';
      }
    });
  }

  /* -------------------------------------------------------------- session */
  function showApp() {
    $('#login').hidden = true;
    $('#app').hidden = false;
    showTab('views');
  }
  function showLogin() {
    $('#app').hidden = true;
    $('#login').hidden = false;
  }

  function boot() {
    if (!window.supabase) { status('مش قادر أحمّل مكتبة الدخول.', 'err'); return; }

    $('#login-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('#login-msg');
      msg.textContent = '…';
      sb.auth.signInWithPassword({
        email: $('#l-email').value.trim(),
        password: $('#l-pass').value
      }).then(function (r) {
        if (r.error) { msg.textContent = errText(r.error); msg.className = 'small'; return; }
        return ownerCheck().then(function (ok) {
          if (!ok) {
            msg.textContent = 'الحساب ده مش حساب صاحب الموقع.';
            sb.auth.signOut();
            return;
          }
          msg.textContent = '';
          showApp();
        });
      }).catch(function (err) { msg.textContent = errText(err); });
    });

    $('#signout').addEventListener('click', function () {
      sb.auth.signOut().then(function () { showLogin(); });
    });

    document.querySelectorAll('.adm-tabs .tab[data-tab]').forEach(function (t) {
      t.addEventListener('click', function () { showTab(t.getAttribute('data-tab')); });
    });

    $('#tst-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('#tst-msg');
      var name = $('#t-name').value.trim();
      var ar = $('#t-ar').value.trim(), en = $('#t-en').value.trim();
      if (name.length < 2) { msg.textContent = 'اكتب اسم العميل.'; return; }
      if (!ar && !en) { msg.textContent = 'اكتب الرأي بالعربي أو بالإنجليزي.'; return; }
      var rate = $('#t-rate').value;
      msg.textContent = '…';
      sb.from('testimonials').insert({
        author_name: name,
        author_role: $('#t-role').value.trim() || null,
        quote_ar: ar || null,
        quote_en: en || null,
        rating: rate ? Number(rate) : null,
        published: $('#t-pub').checked
      }).then(function (r) {
        if (r.error) { msg.textContent = errText(r.error); return; }
        msg.textContent = 'تمت الإضافة.';
        $('#tst-form').reset();
        $('#t-pub').checked = true;
        loadTestimonials();
      });
    });

    $('#nt-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = $('#nt-msg');
      var tok = $('#nt-token').value.trim();
      if (!tok) { msg.textContent = 'الصق التوكن الأول.'; return; }
      msg.textContent = '…';
      sb.rpc('set_telegram_token', { p_token: tok }).then(function (r) {
        if (r.error) { msg.textContent = errText(r.error); return; }
        $('#nt-token').value = '';
        msg.textContent = 'التوكن اتحفظ.';
        loadNotify();
      });
    });

    $('#nt-link').addEventListener('click', function () {
      var msg = $('#nt-msg');
      msg.textContent = 'بنسأل تليجرام…';
      sb.rpc('telegram_ping').then(function (r) {
        if (r.error) { msg.textContent = errText(r.error); return; }
        setTimeout(function () {
          sb.rpc('telegram_link').then(function (r2) {
            if (r2.error) { msg.textContent = errText(r2.error); return; }
            msg.textContent = 'تم الربط.';
            loadNotify();
          });
        }, 2500);
      });
    });

    $('#nt-test').addEventListener('click', function () {
      var msg = $('#nt-msg');
      sb.rpc('telegram_test').then(function (r) {
        msg.textContent = r.error ? errText(r.error) : 'اتبعتت رسالة تجربة على تليجرام.';
      });
    });

    sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) { showLogin(); return; }
      ownerCheck().then(function (ok) { if (ok) showApp(); else showLogin(); });
    });
  }

  // The only accounts allowed in here are the ones whose profile says owner.
  function ownerCheck() {
    return sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) return false;
      return sb.from('profiles').select('role').eq('id', s.user.id).maybeSingle()
        .then(function (p) {
          if (p.error) return false;
          return !!(p.data && p.data.role === 'owner');
        });
    });
  }

  function start() {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
  start();
})();
