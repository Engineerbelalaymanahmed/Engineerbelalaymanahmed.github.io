/* ==========================================================================
   EBAA — comments for article pages
   One tag on the page:
     <div id="ebaa-comments" data-slug="my-article" data-title="عنوان المقال"></div>
     <script src="/portal/assets/js/comments.js" defer></script>
   Reads the shared Supabase project. Every comment shows immediately.
   Spam protection lives in the database (add_comment), never in the reader's way.
   ========================================================================== */
(function () {
  'use strict';

  var SELF = document.currentScript;
  var BASE = SELF ? SELF.src.replace(/\/assets\/js\/comments\.js.*$/, '/') : '/portal/';
  var API = { url: '', key: '' };
  var T = {
    title: 'التعليقات',
    empty: 'لسه مفيش تعليقات. كن أول واحد يعلّق.',
    name: 'اسمك',
    email: 'إيميلك (اختياري)',
    body: 'اكتب تعليقك',
    send: 'أرسل التعليق',
    sending: 'بنرسل…',
    sent: 'تعليقك اتنشر. شكرًا!',
    err_name: 'اكتب اسمك الأول.',
    err_body: 'اكتب تعليقك الأول.',
    err_rate: 'استنى شوية قبل ما تعلّق تاني.',
    err_spam: 'التعليق ده اترفض. جرّب من غير لينكات كتير.',
    err_generic: 'مش قادرين نبعت التعليق دلوقتي. جرّب تاني.',
    just_now: 'الآن',
    minute: 'دقيقة',
    hour: 'ساعة',
    day: 'يوم',
    ago: 'من'
  };

  var T_EN = {
    title: 'Comments',
    empty: 'No comments yet. Be the first to comment.',
    name: 'Your name',
    email: 'Your email (optional)',
    body: 'Write your comment',
    send: 'Post comment',
    sending: 'Sending...',
    sent: 'Your comment is live. Thank you!',
    err_name: 'Please write your name first.',
    err_body: 'Please write your comment first.',
    err_rate: 'Give it a moment before commenting again.',
    err_spam: 'That comment was rejected. Try again without several links.',
    err_generic: 'We cannot send the comment right now. Try again.',
    just_now: 'just now',
    minute: 'min',
    hour: 'hour',
    day: 'day',
    ago: ''
  };

  var LANG = (document.documentElement.lang || 'ar').toLowerCase();
  var IS_AR = LANG.indexOf('ar') === 0;
  if (!IS_AR) { for (var key in T_EN) T[key] = T_EN[key]; }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  function ago(iso) {
    var d = new Date(iso), now = Date.now(), diff = Math.max(0, now - d.getTime()) / 1000;
    var fmt = function (n, unit) { return IS_AR ? (T.ago + ' ' + n + ' ' + unit) : (n + ' ' + unit + ' ago'); };
    if (diff < 60) return T.just_now;
    if (diff < 3600) return fmt(Math.floor(diff / 60), T.minute);
    if (diff < 86400) return fmt(Math.floor(diff / 3600), T.hour);
    if (diff < 86400 * 30) return fmt(Math.floor(diff / 86400), T.day);
    try {
      return d.toLocaleDateString(IS_AR ? 'ar-EG' : 'en-GB', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) { return d.toISOString().slice(0, 10); }
  }

  var CSS = [
    '.ebc{--ebc-bg:#191919;--ebc-fg:#F2EFE7;--ebc-mut:#AAA69D;--ebc-gold:#B58A45;--ebc-line:#30302D;',
    'font-family:Tajawal,system-ui,-apple-system,"Segoe UI",sans-serif;direction:rtl;text-align:right;color:var(--ebc-fg);margin:48px 0 8px}',
    '.ebc *{box-sizing:border-box}',
    '.ebc h3{font-size:20px;margin:0 0 4px;font-weight:700}',
    '.ebc .ebc-count{color:var(--ebc-mut);font-size:13px;margin:0 0 20px}',
    '.ebc .ebc-list{display:flex;flex-direction:column;gap:12px;margin-bottom:28px}',
    '.ebc .ebc-item{background:var(--ebc-bg);border:1px solid var(--ebc-line);border-radius:14px;padding:14px 16px}',
    '.ebc .ebc-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin-bottom:6px}',
    '.ebc .ebc-name{font-weight:700;font-size:15px}',
    '.ebc .ebc-when{color:var(--ebc-mut);font-size:12px}',
    '.ebc .ebc-body{font-size:15px;line-height:1.8;white-space:pre-wrap;word-break:break-word;margin:0}',
    '.ebc .ebc-empty{color:var(--ebc-mut);font-size:14px;margin:0 0 24px}',
    '.ebc form{position:relative;display:flex;flex-direction:column;gap:10px;background:var(--ebc-bg);border:1px solid var(--ebc-line);border-radius:14px;padding:16px}',
    '.ebc label{font-size:13px;color:var(--ebc-mut);display:block;margin-bottom:6px}',
    '.ebc input,.ebc textarea{width:100%;background:#111;border:1px solid var(--ebc-line);border-radius:10px;color:var(--ebc-fg);',
    'font:inherit;font-size:15px;padding:11px 13px;outline:none}',
    '.ebc input:focus,.ebc textarea:focus{border-color:var(--ebc-gold)}',
    '.ebc textarea{min-height:110px;resize:vertical}',
    '.ebc .ebc-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '@media(max-width:560px){.ebc .ebc-row{grid-template-columns:1fr}}',
    '.ebc button{align-self:flex-start;background:var(--ebc-gold);color:#161513;border:0;border-radius:10px;',
    'font:inherit;font-weight:700;font-size:15px;padding:11px 22px;cursor:pointer}',
    '.ebc button[disabled]{opacity:.6;cursor:default}',
    '.ebc .ebc-msg{font-size:13px;margin:2px 0 0;min-height:18px}',
    '.ebc .ebc-msg.ok{color:#7BC47F}',
    '.ebc .ebc-msg.err{color:#E0766B}',
    '.ebc .ebc-trap{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;',
    'clip:rect(0 0 0 0);white-space:nowrap;border:0;opacity:0}'
  ].join('');

  function slugFor(host) {
    var s = host.getAttribute('data-slug');
    if (s && s !== 'auto') return s;
    var p = location.pathname.replace(/\/+$/, '');
    var parts = p.split('/');
    var last = parts[parts.length - 1] || 'home';
    return last.replace(/\.html?$/i, '') || 'home';
  }

  function mount(host) {
    var slug = slugFor(host);
    var title = host.getAttribute('data-title') || (document.title || '').slice(0, 200);

    /* The widget CSS lives in assets/css/main.css, so the article CSP needs no
       style hash and no inline style is ever injected. */

    host.className = 'ebc';
    host.innerHTML =
      '<h3>' + esc(T.title) + '</h3>' +
      '<p class="ebc-count" data-role="count"></p>' +
      '<div class="ebc-list" data-role="list"></div>' +
      '<form data-role="form" novalidate>' +
        '<div class="ebc-row">' +
          '<div><label for="ebc-name">' + esc(T.name) + '</label>' +
            '<input id="ebc-name" name="name" autocomplete="name" maxlength="60" required></div>' +
          '<div><label for="ebc-email">' + esc(T.email) + '</label>' +
            '<input id="ebc-email" name="email" type="email" autocomplete="email" dir="ltr" maxlength="120"></div>' +
        '</div>' +
        '<div><label for="ebc-body">' + esc(T.body) + '</label>' +
          '<textarea id="ebc-body" name="body" maxlength="2000" required></textarea></div>' +
        '<input class="ebc-trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<button type="submit">' + esc(T.send) + '</button>' +
        '<p class="ebc-msg" data-role="msg" role="status"></p>' +
      '</form>';

    var listEl = host.querySelector('[data-role="list"]');
    var countEl = host.querySelector('[data-role="count"]');
    var form = host.querySelector('[data-role="form"]');
    var msgEl = host.querySelector('[data-role="msg"]');
    var btn = form.querySelector('button');
    var client = null;

    function say(text, kind) {
      msgEl.textContent = text || '';
      msgEl.className = 'ebc-msg' + (kind ? ' ' + kind : '');
    }

    function render(rows) {
      countEl.textContent = rows.length
        ? rows.length + (rows.length === 1 ? ' تعليق' : ' تعليقات')
        : '';
      if (!rows.length) {
        listEl.innerHTML = '<p class="ebc-empty">' + esc(T.empty) + '</p>';
        return;
      }
      listEl.innerHTML = rows.map(function (c) {
        return '<article class="ebc-item"><div class="ebc-head">' +
          '<span class="ebc-name">' + esc(c.author_name) + '</span>' +
          '<span class="ebc-when">' + esc(ago(c.created_at)) + '</span></div>' +
          '<p class="ebc-body">' + esc(c.body) + '</p></article>';
      }).join('');
    }

    function fetchComments() {
      return client.from('comments')
        .select('id,author_name,body,created_at')
        .eq('article_slug', slug)
        .order('created_at', { ascending: true })
        .limit(200)
        .then(function (r) {
          if (r.error) throw r.error;
          render(r.data || []);
        });
    }

    // Loading never shows an error. A reader who has not done anything yet
    // should see the article and a quiet comment box, nothing else. If the
    // fetch fails we retry in the background and say nothing.
    function loadQuietly() {
      fetchComments().catch(function () {
        setTimeout(function () {
          fetchComments().catch(function () {
            setTimeout(function () { fetchComments().catch(function () {}); }, 6000);
          });
        }, 2500);
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.name.value.trim();
      var body = form.body.value.trim();
      if (name.length < 2) { say(T.err_name, 'err'); form.name.focus(); return; }
      if (body.length < 3) { say(T.err_body, 'err'); form.body.focus(); return; }
      btn.disabled = true;
      say(T.sending, '');
      client.rpc('add_comment', {
        p_slug: slug, p_title: title, p_name: name,
        p_email: form.email.value.trim(), p_body: body, p_trap: form.website.value
      }).then(function (r) {
        if (r.error) {
          var m = String(r.error.message || '');
          if (m.indexOf('rate_limited') >= 0) throw new Error('rate');
          if (m.indexOf('spam') >= 0) throw new Error('spam');
          throw new Error('generic');
        }
        form.body.value = '';
        say(T.sent, 'ok');
        return fetchComments();
      }).catch(function (err) {
        var k = err && err.message;
        say(k === 'rate' ? T.err_rate : k === 'spam' ? T.err_spam : T.err_generic, 'err');
      }).then(function () {
        btn.disabled = false;
      });
    });

    function start() {
      client = window.supabase.createClient(API.url, API.key);
      loadQuietly();
      // a deleted comment disappears from the page without a reload
      setInterval(function () { fetchComments().catch(function () {}); }, 45000);
    }

    if (window.EBAA_CONFIG && window.EBAA_CONFIG.supabaseUrl) {
      API.url = window.EBAA_CONFIG.supabaseUrl;
      API.key = window.EBAA_CONFIG.supabaseAnonKey;
    }
    var ready = Promise.resolve();
    if (!window.supabase) ready = loadScript(BASE + 'assets/vendor/supabase.js');
    if (!API.url) {
      ready = ready.then(function () {
        return new Promise(function (resolve) {
          var c = document.createElement('script');
          c.src = BASE + 'assets/js/config.js';
          c.onload = function () { API.url = window.EBAA_CONFIG.supabaseUrl; API.key = window.EBAA_CONFIG.supabaseAnonKey; resolve(); };
          c.onerror = resolve;
          document.head.appendChild(c);
        });
      });
    }
    ready.then(start).catch(function () {
      // the widget stays silent; a failed submit is the only thing that speaks
      if (btn) btn.disabled = false;
    });
  }

  function boot() {
    var hosts = document.querySelectorAll('#ebaa-comments, [data-ebaa-comments]');
    Array.prototype.forEach.call(hosts, mount);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
