/* Password recovery landing page. Supabase puts a recovery token in the URL;
   the client turns it into a session, and this page lets the owner set a new
   password on the site itself. Nothing is stored here beyond the session. */
(function () {
  'use strict';
  var CFG = {
    url: 'https://qhtsitayqvambmjckxnj.supabase.co',
    key: 'sb_publishable_6D0273QmH6XwMDDhdg2cmQ_lO5Kgqja'
  };
  var $ = function (s) { return document.querySelector(s); };
  var state = $('#state'), form = $('#reset-form'), msg = $('#msg'), after = $('#after');

  function say(text, kind) {
    state.textContent = text;
    state.className = 'adm-state' + (kind ? ' ' + kind : '');
  }

  if (!window.supabase) { say('مش قادر أحمّل مكتبة الدخول. جرّب تفتح اللينك تاني.', 'warn'); return; }

  var sb = window.supabase.createClient(CFG.url, CFG.key, {
    auth: { detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }
  });

  var hash = location.hash || '';
  if (/error_description=|otp_expired|access_denied/.test(hash) || /[?&]error=/.test(location.search)) {
    say('اللينك ده انتهت صلاحيته أو اتستخدم قبل كده. اطلب لينك جديد من صفحة "نسيت الباسورد" في البوابة.', 'warn');
    return;
  }

  function ready() {
    state.hidden = true;
    form.hidden = false;
    $('#p1').focus();
  }

  sb.auth.onAuthStateChange(function (event) {
    if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') ready();
  });

  sb.auth.getSession().then(function (r) {
    if (r.data && r.data.session) ready();
    else setTimeout(function () {
      if (form.hidden) {
        say('اللينك مش مفتوح صح. افتحه من الإيميل على نفس المتصفح، أو اطلب لينك جديد من البوابة.', 'warn');
      }
    }, 2500);
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var p1 = $('#p1').value, p2 = $('#p2').value;
    if (p1.length < 8) { msg.textContent = 'الباسورد لازم 8 حروف على الأقل.'; return; }
    if (p1 !== p2) { msg.textContent = 'الباسوردين مش زي بعض.'; return; }
    msg.textContent = 'بنحفظ…';
    sb.auth.updateUser({ password: p1 }).then(function (r) {
      if (r.error) { msg.textContent = 'مش قادر أحفظ الباسورد: ' + (r.error.message || ''); return; }
      form.hidden = true;
      say('تم. الباسورد اتغير.', 'ok');
      after.hidden = false;
      after.innerHTML = 'ادخل دلوقتي من <a href="/portal/#/login">البوابة</a>، أو على طول على <a href="/admin/">لوحة الإدارة</a>.';
    });
  });
})();
