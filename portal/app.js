/* ==========================================================================
   EBAA client portal — app.js
   Static, dependency-free. One data-access boundary (dataAccess) so the demo
   store below can be swapped for Supabase without touching the views.
   ========================================================================== */
(function () {
'use strict';

/* ------------------------------------------------------------------ setup - */
var CONFIG = window.EBAA_CONFIG || {};
var BACKEND = !!(CONFIG.supabaseUrl && CONFIG.supabaseAnonKey);   // false => demo store
var CAT = window.EBAA_CATALOG || { packages: [], services: [], categories: [] };
var STATUSES = ['new', 'reviewing', 'in_progress', 'ready_for_review', 'completed', 'cancelled'];
var FLOW = ['new', 'reviewing', 'in_progress', 'ready_for_review', 'completed'];
var PAY = {
  vodafone: '01026531399',
  instapay: '@belalaymanahmed',
  whatsapp: '+20 102 653 1399',
  email: 'engineerbelalaymanahmed@gmail.com'
};

var state = {
  lang: (function () { var q = ''; try { q = new URLSearchParams(location.search).get('lang') || ''; } catch (e) { } if (q === 'en' || q === 'ar') { try { localStorage.setItem('ebaa.lang', q); } catch (e) { } return q; } return localStorage.getItem('ebaa.lang') || 'ar'; })(),
  user: null,
  q: '',
  cat: 'all',
  model: 'all',
  adminStatus: 'all',
  files: [],        // pending attachments on the order form
  route: null
};

/* ------------------------------------------------------------------ utils - */
function $(sel, root) { return (root || document).querySelector(sel); }
function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function fmtDate(iso) {
  if (!iso) return '—';
  var d = new Date(iso);
  if (isNaN(d)) return '—';
  try {
    return d.toLocaleDateString(state.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB',
      { day: 'numeric', month: 'short', year: 'numeric' });
  } catch (e) { return d.toISOString().slice(0, 10); }
}
function fmtDateTime(iso) {
  if (!iso) return '—';
  var d = new Date(iso);
  try {
    return d.toLocaleString(state.lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB',
      { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch (e) { return iso; }
}
function fmtBytes(b) {
  if (!b) return '0 KB';
  if (b < 1024 * 1024) return Math.max(1, Math.round(b / 1024)) + ' KB';
  return (b / (1024 * 1024)).toFixed(1) + ' MB';
}
function todayISO() { return new Date().toISOString().slice(0, 10); }
/* Locale-proof date entry: the client types day/month/year, we store ISO. */
function parseDateInput(v) {
  v = String(v || '').trim();
  if (!v) return { ok: true, iso: null };
  var m = v.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
  if (!m) return { ok: false };
  var d = +m[1], mo = +m[2], y = +m[3];
  if (y < 100) y += 2000;
  var dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return { ok: false };
  return { ok: true, iso: y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0') };
}
function uid(p) { return (p || 'id') + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function initials(name) {
  var p = String(name || '').trim().split(/\s+/).slice(0, 2);
  return p.map(function (w) { return w[0] || ''; }).join('') || 'EB';
}
function toast(msg, isErr) {
  var host = $('#toasts');
  if (!host) return;
  var t = document.createElement('div');
  t.className = 'toast' + (isErr ? ' err' : '');
  t.textContent = msg;
  host.appendChild(t);
  setTimeout(function () { t.remove(); }, 3600);
}

/* -------------------------------------------------------------------- i18n - */
var I18N = {
  ar: {
    brand_sub: 'لوحة العملاء', nav_home: 'لوحة التحكم', nav_catalog: 'الخدمات', nav_orders: 'طلباتي',
    nav_account: 'حسابي', nav_all_orders: 'الطلبات', signout: 'تسجيل الخروج', lang_btn: 'EN',
    login_title: 'تسجيل الدخول', login_lead: 'سجّل دخولك عشان تتابع طلباتك أو تطلب خدمة جديدة.',
    email: 'الإيميل', password: 'كلمة المرور', name: 'الاسم بالكامل', phone: 'رقم الموبايل',
    business: 'اسم النشاط التجاري', business_hint: 'اختياري، لو بتطلب لشركة أو محل.',
    login_btn: 'دخول', no_account: 'معندكش حساب؟', register_link: 'اعمل حساب جديد',
    register_title: 'حساب جديد', register_lead: 'دقيقة واحدة وتقدر تطلب أي خدمة وتتابعها من هنا.',
    register_btn: 'إنشاء الحساب', have_account: 'عندك حساب بالفعل؟', login_link: 'ادخل من هنا',
    demo_title: 'دخول سريع للتجربة',
    login_demo_hint: 'الحساب ده بيدخل على لوحة صاحب العمل، ومنها تقدر تحمّل بيانات تجريبية عشان تشوف شكل الطلبات.', demo_client: 'عميل', demo_owner: 'صاحب العمل',
    quick_login: 'دخول سريع', auth_claim: 'شغلك مع EBAA واضح من أول طلب لحد التسليم.',
    auth_claim_sub: 'اختار الخدمة، اكتب المطلوب، ارفع ملفاتك، وتابع كل خطوة، من غير مكالمات ولا رسائل تايهة على واتساب.',
    auth_p1: 'الباقات والخدمات بأسعارها المعلنة، والسعر النهائي بيتأكد بعد مراجعة التفاصيل.',
    auth_p2: 'ملفاتك وبريفك في مكان واحد بدل ما يكونوا مبعترين على واتساب.',
    auth_p3: 'بنحدّث حالة الطلب أول بأول، وتعرف وصل لفين.',
    welcome: 'أهلًا', welcome_sub: 'دي نظرة سريعة على شغلك مع EBAA.',
    new_order: 'اطلب خدمة', browse: 'تصفح الخدمات',
    kpi_open: 'طلبات مفتوحة', kpi_active: 'قيد التنفيذ', kpi_done: 'مكتملة', kpi_total: 'إجمالي الطلبات',
    recent_orders: 'أحدث الطلبات', view_all: 'عرض الكل', no_orders_yet: 'لسه مفيش طلبات',
    no_orders_sub: 'اختار الخدمة اللي محتاجها وابعت أول طلب.',
    how_title: 'بنشتغل إزاي', how_1: 'اختار الخدمة أو الباقة', how_1s: 'كل خدمة سعرها مكتوب، ومدتها معلنة أو بتتحدد بعد المراجعة.',
    how_2: 'ابعت البريف والملفات', how_2s: 'اكتب المطلوب بالتفصيل وارفع أي ملفات ليها علاقة بالطلب.',
    how_3: 'تابع الحالة لحد التسليم', how_3s: 'كل تغيير في الطلب بيظهر هنا فورًا.',
    catalog_title: 'الخدمات والباقات', catalog_sub: 'أسعار كل الخدمات والباقات قدامك، من غير ما تسأل.',
    search_ph: 'ابحث عن خدمة…', all_cats: 'كل الأقسام', all_models: 'كل طرق التسعير',
    count_of: 'من', order_btn: 'اطلب', details: 'التفاصيل', packages: 'الباقات',
    no_results: 'مفيش نتائج مطابقة', no_results_sub: 'جرّب كلمة تانية أو شيل الفلاتر.',
    reset_filters: 'مسح الفلاتر', delivery_unknown: 'بتتحدد بعد مراجعة الطلب', delivery: 'مدة التنفيذ',
    delivery_days: 'يوم عمل', model_once: 'مرة واحدة', model_monthly: 'شهري', model_percent: '% من ميزانية الإعلان', model_project: 'بالمشروع',
    includes: 'بتشمل', notes: 'ملاحظات', request_service: 'اطلب الخدمة دي',
    new_order_title: 'طلب جديد', new_order_sub: 'كل اللي محتاجينه منك موجود هنا.',
    selected_item: 'الخدمة المطلوبة', change_item: 'تغيير', brief: 'احكيلنا عن المطلوب',
    brief_hint: 'اكتب هدفك والجمهور والتفاصيل المهمة. كل ما كانت أوضح، التنفيذ هيبقى أسرع.',
    brief_err: 'اكتب تفاصيل الطلب قبل ما تبعته.', deadline: 'الموعد المطلوب للتسليم',
    deadline_hint: 'اختياري — لو عندك تاريخ محدد.', deadline_err: 'التاريخ لازم يكون النهاردة أو بعد كده.',
    channel: 'طريقة التواصل المفضلة', ch_whatsapp: 'واتساب', ch_phone: 'مكالمة هاتفية', ch_email: 'إيميل',
    ad_budget: 'الميزانية الإعلانية المتوقعة (جنيه)', ad_budget_hint: 'دي ميزانية الإعلان نفسها، مش أتعاب الإدارة.',
    files: 'ملفات مرفقة', files_hint: 'صور أو PDF أو ZIP، بحد أقصى 10 ميجا للملف و25 ميجا للطلب كله.',
    add_files: 'إضافة ملفات', remove: 'حذف', file_err: 'الملف ده مش مدعوم، أو أكبر من 10 ميجا، أو الطلب كله عدّى 25 ميجا.',
    submit_order: 'إرسال الطلب', cancel: 'إلغاء',
    order_ok_title: 'طلبك وصل بنجاح', order_ok_sub: 'هنراجع طلبك، ولو محتاجين توضيح هنكلمك قبل تأكيد التنفيذ والسعر النهائي.',
    order_no: 'رقم الطلب', view_order: 'عرض الطلب', back_catalog: 'رجوع للخدمات',
    orders_title: 'طلباتي', orders_sub: 'كل طلب بحالته وآخر تحديث عليه.',
    order_title: 'تفاصيل الطلب', status: 'الحالة', submitted: 'تاريخ الإرسال', price: 'السعر',
    timeline: 'مراحل الطلب', your_brief: 'البريف اللي بعته', attachments: 'الملفات',
    notes_title: 'ملاحظات', add_note: 'أضف ملاحظة', note_ph: 'اكتب ملاحظتك هنا…', send: 'إرسال',
    no_notes: 'مفيش ملاحظات لسه.', payment_title: 'الدفع', payment_sub: 'الدفع بعد تأكيد تفاصيل الطلب، وطرق الدفع المتاحة:',
    payment_note: 'ابعت إيصال الدفع على واتساب مع رقم الطلب.',
    cancel_request: 'إلغاء الطلب', cancel_requested: 'وصلنا طلب الإلغاء، ومستنيين المراجعة.',
    account_title: 'حسابي', account_sub: 'بياناتك بتظهر للمهندس بلال في الطلبات.',
    save: 'حفظ التعديلات', saved: 'تم الحفظ', language: 'اللغة', account_saved: 'تم تحديث بياناتك.',
    admin_title: 'لوحة التحكم', admin_sub: 'كل طلبات العملاء وحالتها.',
    admin_all: 'كل الطلبات', admin_none: 'مفيش طلبات بالحالة دي.',
    advance_to: 'انقله لـ', change_status: 'تحديث الحالة', status_note: 'ملاحظة للعميل (اختياري)', update: 'تحديث',
    owner_only: 'الصفحة دي لصاحب العمل بس.', client_info: 'بيانات العميل', open_order: 'فتح الطلب',
    nav_comments: 'التعليقات', comments_title: 'تعليقات المقالات',
    comments_sub: 'كل تعليق اتنشر على الموقع. اضغط «حذف» عشان تشيله نهائي.',
    comments_none: 'مفيش تعليقات لسه.', comments_new: 'جديد', comment_delete: 'حذف',
    comment_deleted: 'التعليق اتحذف.', comment_deleted_undo: 'تم الحذف نهائي.',
    set_delivery: 'مدة التنفيذ (أيام)', set_delivery_btn: 'حفظ المدة', delivery_saved: 'تم حفظ مدة التنفيذ.',
    not_found: 'الصفحة غير موجودة', not_found_sub: 'الرابط ده مش موجود أو اتشال. ارجع من القايمة.',
    load_err_title: 'الصفحة محتاجة تحديث', retry: 'جرّب تاني',
    load_err_sub: 'حصلت مشكلة وإحنا بنحمّل البيانات. جرّب تاني، ولو اتكررت كلّمنا على واتساب.',
    back_home: 'رجوع للوحة التحكم', required: 'الخانة دي مطلوبة', email_err: 'اكتب إيميل صحيح',
    pass_err: 'كلمة المرور لازم 6 حروف أو أرقام على الأقل', login_err: 'الإيميل أو كلمة المرور مش صح',
    email_taken: 'الإيميل ده متسجّل قبل كده، جرّب تسجّل دخول.', saved_order: 'تم إرسال الطلب',
    status_new: 'جديد', status_reviewing: 'قيد المراجعة', status_in_progress: 'قيد التنفيذ',
    status_ready_for_review: 'جاهز للمراجعة', status_completed: 'مكتمل', status_cancelled: 'ملغي',
    st_new_d: 'وصلنا طلبك وسجّلناه.', st_reviewing_d: 'بنراجع التفاصيل ونحدد السعر النهائي.',
    st_in_progress_d: 'بدأنا الشغل على طلبك.', st_ready_for_review_d: 'الشغل جاهز لمراجعتك.',
    st_completed_d: 'سلّمنا الشغل والطلب خلص.', st_cancelled_d: 'الطلب اتلغى.',
    of: 'من', order: 'طلب', orders: 'طلبات', cancelled_by_client: 'العميل طلب إلغاء الطلب ده',
    rate_limit_msg: 'مش قادرين نبعت إيميلات دلوقتي. جرّب تاني بعد شوية، أو كلّمنا على واتساب ونعملك الحساب على طول.',
    signup_failed_msg: 'حصلت مشكلة وإحنا بنعمل الحساب. جرّب تاني، ولو اتكررت كلّمنا على واتساب.',
    forgot_link: 'نسيت كلمة المرور؟', forgot_title: 'استرجاع كلمة المرور',
    forgot_lead: 'اكتب إيميلك وهنبعتلك لينك تعيّن بيه كلمة مرور جديدة.',
    forgot_btn: 'ابعت اللينك', forgot_sent: 'بعتنالك لينك على إيميلك. بص في الرسائل (وكمان Spam).',
    back_to_login: 'رجوع لتسجيل الدخول',
    public_lead: 'اختار الخدمة اللي محتاجها، شوف سعرها ومدتها، وابعت طلبك في دقيقة.',
    public_cta: 'اعمل حساب واطلب', login_cta: 'تسجيل الدخول',
    deadline_ph: 'يوم/شهر/سنة، مثال: 15/01/2027', deadline_fmt: 'اكتب التاريخ بصيغة يوم/شهر/سنة، أو سيبه فاضي.',
    demo_badge: 'بيانات تجريبية', demo_banner: 'دي بيانات تجريبية عشان تشوف شكل اللوحة. امسحها قبل ما تبدأ شغل حقيقي.',
    seed_demo: 'حمّل بيانات تجريبية', clear_demo: 'امسح البيانات التجريبية', demo_loaded: 'تم تحميل البيانات التجريبية',
    demo_cleared: 'تم مسح البيانات التجريبية', site_link: 'الموقع الرئيسي',
    cloud_down: 'مش قادرين نوصل للسيرفر دلوقتي. اللوحة شغالة على جهازك بس، وأي طلب بتعمله هنا مش بيوصل. جرّب تحديث الصفحة، أو كلّمنا على واتساب.',
    confirm_email: 'بعتنالك رسالة تأكيد على إيميلك. فعّل الحساب الأول وبعدين ادخل.',
    no_orders_owner: 'مفيش طلبات لسه', no_orders_owner_sub: 'لما عميل يبعت طلب، هيظهر هنا فورًا. وتقدر تحمّل بيانات تجريبية عشان تشوف الشكل.'
  },
  en: {
    brand_sub: 'Client portal', nav_home: 'Dashboard', nav_catalog: 'Services', nav_orders: 'My orders',
    nav_account: 'Account', nav_all_orders: 'Orders', signout: 'Sign out', lang_btn: 'ع',
    login_title: 'Sign in', login_lead: 'Sign in to follow your orders or request a new service.',
    email: 'Email', password: 'Password', name: 'Full name', phone: 'Phone',
    business: 'Business name', business_hint: 'Optional — if you work for a company or a shop.',
    login_btn: 'Sign in', no_account: 'No account yet?', register_link: 'Create one',
    register_title: 'Create account', register_lead: 'One minute, then you can order and track everything here.',
    register_btn: 'Create account', have_account: 'Already have an account?', login_link: 'Sign in',
    demo_title: 'Demo accounts', demo_client: 'Client', demo_owner: 'Owner',
    quick_login: 'Quick sign-in', auth_claim: 'Your work with EBAA, clear from first request to delivery.',
    auth_claim_sub: 'Pick the service, write the brief, upload your files, and follow every step.',
    auth_p1: 'Packages and services with their prices, no haggling.',
    auth_p2: 'Briefs and files in one place, not scattered on WhatsApp.',
    auth_p3: 'The status updates as work moves, so you always know where things stand.',
    welcome: 'Welcome', welcome_sub: 'A quick look at your work with EBAA.',
    new_order: 'Request a service', browse: 'Browse services',
    kpi_open: 'Open orders', kpi_active: 'In progress', kpi_done: 'Completed', kpi_total: 'Total orders',
    recent_orders: 'Recent orders', view_all: 'View all', no_orders_yet: 'No orders yet',
    no_orders_sub: 'Pick what you need from the catalog and send your first request.',
    how_title: 'How it works', how_1: 'Choose a service', how_1s: 'Every service shows its price and delivery.',
    how_2: 'Send the brief and files', how_2s: 'Describe what you need and attach anything relevant.',
    how_3: 'Track it to delivery', how_3s: 'Every change shows up here immediately.',
    catalog_title: 'Services and packages', catalog_sub: '61 services in 7 sections and 6 ready packages, every price up front.',
    search_ph: 'Search services…', all_cats: 'All sections', all_models: 'All pricing',
    count_of: 'of', order_btn: 'Request', details: 'Details', packages: 'Packages',
    no_results: 'Nothing matches', no_results_sub: 'Try another word or clear the filters.',
    reset_filters: 'Clear filters', delivery_unknown: 'Confirmed after review', delivery: 'Delivery',
    delivery_days: 'working days', model_once: 'One-time', model_monthly: 'Monthly', model_percent: '% of ad spend', model_project: 'Per project',
    includes: 'Includes', notes: 'Notes', request_service: 'Request this service',
    new_order_title: 'New order', new_order_sub: 'Everything we need from you is on this form.',
    selected_item: 'Requested service', change_item: 'Change', brief: 'Tell us what you need',
    brief_hint: 'Your goal, your audience and the details that matter.',
    brief_err: 'Please describe the work first.', deadline: 'Desired deadline',
    deadline_hint: 'Optional — if you have a date in mind.', deadline_err: 'The date must be today or later.',
    channel: 'Preferred contact', ch_whatsapp: 'WhatsApp', ch_phone: 'Phone call', ch_email: 'Email',
    ad_budget: 'Expected ad budget (EGP)', ad_budget_hint: 'This is the ad spend itself, not the management fee.',
    files: 'Attachments', files_hint: 'Images, PDF or ZIP — 10 MB per file, 25 MB per order.',
    add_files: 'Add files', remove: 'Remove', file_err: 'Unsupported type or over the size limit.',
    submit_order: 'Send request', cancel: 'Cancel',
    order_ok_title: 'Your request is in', order_ok_sub: 'We will review the details and come back to you if anything needs clarifying before confirming scope and final price.',
    order_no: 'Order number', view_order: 'View order', back_catalog: 'Back to catalog',
    orders_title: 'My orders', orders_sub: 'Every order with its status and latest update.',
    order_title: 'Order details', status: 'Status', submitted: 'Submitted', price: 'Price',
    timeline: 'Progress', your_brief: 'Your brief', attachments: 'Files',
    notes_title: 'Notes', add_note: 'Add a note', note_ph: 'Write your note…', send: 'Send',
    no_notes: 'No notes yet.', payment_title: 'Payment', payment_sub: 'Payment is due after the scope is confirmed. Available methods:',
    payment_note: 'Send the receipt on WhatsApp with your order number.',
    cancel_request: 'Request cancellation', cancel_requested: 'Cancellation requested and awaiting review.',
    account_title: 'Account', account_sub: 'These details appear on your orders.',
    save: 'Save changes', saved: 'Saved', language: 'Language', account_saved: 'Your details were updated.',
    admin_title: 'Dashboard', admin_sub: 'All client orders and their status.',
    admin_all: 'All orders', admin_none: 'No orders in this status.',
    advance_to: 'Move to', change_status: 'Update status', status_note: 'Note for the client (optional)', update: 'Update',
    owner_only: 'This page is for the owner.', client_info: 'Client', open_order: 'Open order',
    nav_comments: 'Comments', comments_title: 'Article comments',
    comments_sub: 'Every comment published on the site. Tap delete to remove it for good.',
    comments_none: 'No comments yet.', comments_new: 'new', comment_delete: 'Delete',
    comment_deleted: 'Comment deleted.', comment_deleted_undo: 'Deleted for good.',
    set_delivery: 'Delivery (days)', set_delivery_btn: 'Save', delivery_saved: 'Delivery time saved.',
    not_found: 'Page not found', not_found_sub: 'This link does not exist. Go back to the dashboard.',
    load_err_title: 'This page needs a refresh', retry: 'Try again',
    load_err_sub: 'Something went wrong while loading the data. Try again, and message us on WhatsApp if it keeps happening.',
    back_home: 'Back to dashboard', required: 'This field is required', email_err: 'Enter a valid email',
    pass_err: 'At least 6 characters', login_err: 'Wrong email or password',
    email_taken: 'That email is already registered.', saved_order: 'Request sent',
    status_new: 'New', status_reviewing: 'Reviewing', status_in_progress: 'In progress',
    status_ready_for_review: 'Ready for review', status_completed: 'Completed', status_cancelled: 'Cancelled',
    st_new_d: 'We received and logged your request.', st_reviewing_d: 'Reviewing details and confirming the final price.',
    st_in_progress_d: 'Work has started on the order.', st_ready_for_review_d: 'Work is ready for your review.',
    st_completed_d: 'Delivered and closed.', st_cancelled_d: 'The order was cancelled.',
    of: 'of', order: 'order', orders: 'orders',  cancelled_by_client: 'Client requested cancellation',
    rate_limit_msg: 'We cannot send emails right now. Try again in a bit, or message us on WhatsApp and we will set the account up for you.',
    signup_failed_msg: 'Something went wrong creating the account. Try again, and message us on WhatsApp if it keeps happening.',
    forgot_link: 'Forgot your password?', forgot_title: 'Reset your password',
    forgot_lead: 'Enter your email and we will send you a link to set a new password.',
    forgot_btn: 'Send the link', forgot_sent: 'We sent a link to your email. Check your inbox and spam.',
    back_to_login: 'Back to sign in',
    public_lead: 'Pick what you need, see the price and timeline, and send your request in a minute.',
    public_cta: 'Create an account and order', login_cta: 'Sign in',
    deadline_ph: 'day/month/year — e.g. 15/01/2027', deadline_fmt: 'Use day/month/year, or leave it empty.',
    demo_badge: 'Sample data', demo_banner: 'This is sample data so you can see the panel working. Clear it before real use.',
    seed_demo: 'Load sample data', clear_demo: 'Clear sample data', demo_loaded: 'Sample data loaded',
    demo_cleared: 'Sample data cleared', site_link: 'Main site',
    cloud_down: 'The database is unreachable right now, so the panel is running in local demo mode. Try reloading in a moment.',
    confirm_email: 'We sent a confirmation email. Confirm it first, then sign in.',
    no_orders_owner: 'No orders yet', no_orders_owner_sub: 'Orders appear here the moment a client sends one. You can load sample data to see the shape.'
  }
};
function nextHash() {
  var m = (location.hash || '').match(/[?&]next=([^&]+)/);
  if (!m) return '';
  try { var h = decodeURIComponent(m[1]); return /^#\//.test(h) ? h : ''; } catch (e) { return ''; }
}
function t(k) {
  var d = I18N[state.lang] || I18N.ar;
  return d[k] != null ? d[k] : (I18N.ar[k] != null ? I18N.ar[k] : k);
}
function L(item, field) { return item[field + '_' + state.lang] || item[field + '_ar'] || item[field + '_en'] || ''; }

/* ---------------------------------------------------------------- catalog - */
var CATALOG = (function () {
  var items = [];
  (CAT.services || []).forEach(function (s) {
    items.push({
      id: s.id, type: 'service', no: s.no, cat: s.cat, model: s.model,
      name_ar: s.name_ar, name_en: s.name_en, desc_ar: s.desc_ar, desc_en: s.desc_en,
      price_ar: s.price_ar, price_en: s.price_en, notes_ar: s.notes_ar || [], notes_en: s.notes_en || [],
      delivery_days: s.delivery_days == null ? null : s.delivery_days, image: ''
    });
  });
  (CAT.packages || []).forEach(function (p) {
    items.push({
      id: p.id, type: 'package', no: null, cat: 'packages', model: p.family === 'operations' ? 'monthly' : 'once',
      name_ar: p.name, name_en: p.name,
      desc_ar: (p.features_ar || []).slice(0, 3).join(' · '), desc_en: (p.features_en || []).slice(0, 3).join(' · '),
      price_ar: p.price_ar, price_en: p.price_en, notes_ar: p.notes_ar || [], notes_en: p.notes_en || [],
      delivery_days: p.delivery_days == null ? null : p.delivery_days, image: p.image || '',
      features_ar: p.features_ar || [], features_en: p.features_en || [], bill_ar: p.bill_ar, bill_en: p.bill_en
    });
  });
  var byId = {};
  items.forEach(function (i) { byId[i.id] = i; });
  return {
    items: items,
    get: function (id) { return byId[id] || null; },
    services: items.filter(function (i) { return i.type === 'service'; }),
    packages: items.filter(function (i) { return i.type === 'package'; }),
    categories: CAT.categories || [],
    search: function (q, cat, model) {
      var needle = String(q || '').trim().toLowerCase();
      return items.filter(function (i) {
        if (cat !== 'all' && i.cat !== cat) return false;
        if (model !== 'all' && i.model !== model) return false;
        if (!needle) return true;
        var hay = [i.name_ar, i.name_en, i.desc_ar, i.desc_en, i.price_ar, i.price_en].join(' ').toLowerCase();
        return hay.indexOf(needle) !== -1;
      });
    }
  };
})();

/* ------------------------------------------------------------ local store - */
var LS = {
  get: function (k, d) {
    try { var v = localStorage.getItem('ebaa.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; }
  },
  set: function (k, v) { try { localStorage.setItem('ebaa.' + k, JSON.stringify(v)); } catch (e) {} },
  del: function (k) { try { localStorage.removeItem('ebaa.' + k); } catch (e) {} }
};

/* ------------------------------------------------------------- file store - */
/* Demo mode keeps attachment bytes in IndexedDB. Supabase mode swaps this for
   Storage uploads inside dataAccess.uploadFiles. */
var FileStore = {
  db: null,
  open: function () {
    var self = this;
    if (self.db) return Promise.resolve(self.db);
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error('no-idb'));
      var req = indexedDB.open('ebaa-files', 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('files')) {
          var os = db.createObjectStore('files', { keyPath: 'id' });
          os.createIndex('order_id', 'order_id', { unique: false });
        }
      };
      req.onsuccess = function () { self.db = req.result; resolve(self.db); };
      req.onerror = function () { reject(req.error); };
    });
  },
  put: function (rec) {
    return this.open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').put(rec);
        tx.oncomplete = function () { resolve(rec); };
        tx.onerror = function () { reject(tx.error); };
      });
    });
  },
  get: function (id) {
    return this.open().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('files', 'readonly');
        var r = tx.objectStore('files').get(id);
        r.onsuccess = function () { resolve(r.result); };
        r.onerror = function () { reject(r.error); };
      });
    });
  }
};

/* ------------------------------------------------------------------- auth - */
function hashPass(p) {
  if (window.crypto && crypto.subtle && crypto.subtle.digest) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('ebaa::' + p)).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return ('0' + b.toString(16)).slice(-2);
      }).join('');
    });
  }
  return Promise.resolve('plain:' + p); // http://LAN fallback; GitHub Pages is https
}

var SEED = {
  users: [
    { id: 'u-owner', email: 'owner@ebaa.demo', pass: 'demo-owner-only', full_name: 'صاحب العمل (تجريبي)',
      phone: '', business: 'EBAA', role: 'owner', created_at: '2026-12-20T09:00:00.000Z' },
    { id: 'u-client', email: 'client@ebaa.demo', pass: 'demo-client-only', full_name: 'عميل تجريبي',
      phone: '', business: 'حلويات نور', role: 'client', created_at: '2026-12-21T11:20:00.000Z' }
  ],
  orders: [
    { id: 'o-seed-1', order_no: 'EB-2026-0001', user_id: 'u-client', item_id: 'svc-10', item_type: 'service',
      item_name_ar: 'تصميم الهوية البصرية', item_name_en: 'Brand Identity Design', price_ar: 'تبدأ من 5,250 جنيه',
      pricing_model: 'once', brief: 'محتاجة هوية كاملة لمحل الحلويات: لوجو، ألوان، وخطوط، وتطبيقات على الأكياس والعلب وحساب الإنستجرام. الاسم «حلويات نور» والجمهور عائلات في الإسكندرية.',
      deadline: '2026-12-30', contact_channel: 'whatsapp', ad_budget: null, status: 'in_progress',
      cancel_requested: false, created_at: '2026-12-22T10:15:00.000Z', updated_at: '2026-12-23T14:05:00.000Z',
      files: [{ id: 'f-1', name: 'نور-لوجو-قديم.png', mime: 'image/png', bytes: 184320 }],
      notes: [{ id: 'n-1', author_role: 'owner', body: 'استلمت البريف والملفات. هبدأ بالتلات اتجاهات وأبعتهملك قبل التنفيذ النهائي.', at: '2026-12-22T16:40:00.000Z' }],
      events: [
        { status: 'new', note: '', at: '2026-12-22T10:15:00.000Z' },
        { status: 'reviewing', note: 'مراجعة البريف والملفات', at: '2026-12-22T16:40:00.000Z' },
        { status: 'in_progress', note: 'بدء العمل على الاتجاهات', at: '2026-12-23T14:05:00.000Z' }
      ] },
    { id: 'o-seed-2', order_no: 'EB-2026-0002', user_id: 'u-client', item_id: 'svc-13', item_type: 'service',
      item_name_ar: 'تصميم سوشيال ميديا', item_name_en: 'Social Media Design', price_ar: 'تبدأ من 150 جنيه للتصميم',
      pricing_model: 'project', brief: 'محتاجة 8 تصميمات لشهر يناير: 4 عروض و4 منشورات عن المنتجات الجديدة.',
      deadline: '2027-01-05', contact_channel: 'whatsapp', ad_budget: null, status: 'new',
      cancel_requested: false, created_at: '2026-12-23T20:30:00.000Z', updated_at: '2026-12-23T20:30:00.000Z',
      files: [], notes: [],
      events: [{ status: 'new', note: '', at: '2026-12-23T20:30:00.000Z' }] },
    { id: 'o-seed-3', order_no: 'EB-2026-0003', user_id: 'u-client', item_id: 'svc-09', item_type: 'service',
      item_name_ar: 'تصميم لوجو', item_name_en: 'Logo Design', price_ar: 'تبدأ من 1,200 جنيه',
      pricing_model: 'once', brief: 'لوجو بسيط لمشروع صغير في مجال الحلويات المنزلية.',
      deadline: '2026-12-18', contact_channel: 'email', ad_budget: null, status: 'completed',
      cancel_requested: false, created_at: '2026-12-10T09:00:00.000Z', updated_at: '2026-12-17T12:00:00.000Z',
      files: [], notes: [{ id: 'n-2', author_role: 'owner', body: 'الملفات النهائية جاهزة بكل الصيغ. شكرًا يا نورا.', at: '2026-12-17T12:00:00.000Z' }],
      events: [
        { status: 'new', note: '', at: '2026-12-10T09:00:00.000Z' },
        { status: 'reviewing', note: '', at: '2026-12-10T15:00:00.000Z' },
        { status: 'in_progress', note: '', at: '2026-12-11T10:00:00.000Z' },
        { status: 'ready_for_review', note: '', at: '2026-12-16T18:00:00.000Z' },
        { status: 'completed', note: 'تم التسليم', at: '2026-12-17T12:00:00.000Z' }
      ] }
  ]
};

SEED.orders.forEach(function (o) { o.demo = true; });

/* Demo accounts exist only in memory for this page load. A password hash is
   never written to the browser: localStorage holds orders and the session id,
   nothing that can be used to recover or verify a password offline. */
var demoUsers = null, demoHashes = null;
function demoUsersReady() {
  if (!demoHashes) {
    demoHashes = Promise.all(SEED.users.map(function (u) { return hashPass(u.pass); })).then(function (hs) {
      demoUsers = SEED.users.map(function (u, i) {
        return { id: u.id, email: u.email, pass_hash: hs[i], full_name: u.full_name, phone: u.phone,
          business: u.business, role: u.role, created_at: u.created_at };
      });
      return demoUsers;
    });
  }
  return demoHashes;
}
function usersList() { return demoUsers || []; }

function seedIfEmpty() {
  LS.del('users');                     // remove any older demo record with a stored hash
  if (LS.get('seeded', false)) return demoUsersReady();
  LS.set('orders', []);
  LS.set('counter', 0);
  LS.set('seeded', true);
  return demoUsersReady();
}

/* Sample data is never mixed into a clean first run: the owner loads it with one
   tap, every order it creates carries demo:true, and it can be cleared again. */
function loadDemo() {
  return demoUsersReady().then(function () {
    var orders = LS.get('orders', []);
    SEED.orders.forEach(function (o) {
      if (!orders.some(function (x) { return x.id === o.id; })) orders.push(o);
    });
    LS.set('orders', orders);
    LS.set('counter', Math.max(LS.get('counter', 0), 3));
    LS.set('demo', true);
    return true;
  });
}
function clearDemo() {
  var orders = LS.get('orders', []).filter(function (o) { return !o.demo; });
  LS.set('orders', orders); LS.set('demo', false);
  return Promise.resolve(true);
}

/* ------------------------------------------------------------ data access - */
/* The views call only these functions. Replacing this object with a Supabase
   implementation (see supabase/schema.sql) is the whole backend swap. */
var demoStore = {
  listServices: function () { return Promise.resolve(CATALOG.items); },

  currentUser: function () {
    var uidSession = LS.get('session', null);
    if (!uidSession) return null;
    var users = usersList();
    var u = users.filter(function (x) { return x.id === uidSession.id; })[0];
    if (!u) return null;
    return { id: u.id, email: u.email, full_name: u.full_name, phone: u.phone, business: u.business, role: u.role };
  },

  signUp: function (payload) {
    var users = usersList();
    if (users.some(function (u) { return u.email.toLowerCase() === payload.email.toLowerCase(); })) {
      return Promise.reject(new Error('email_taken'));
    }
    return hashPass(payload.password).then(function (h) {
      var u = { id: uid('u'), email: payload.email, pass_hash: h, full_name: payload.full_name,
        phone: payload.phone || '', business: payload.business || '', role: 'client',
        created_at: new Date().toISOString() };
      users.push(u); LS.set('session', { id: u.id });
      return { id: u.id, email: u.email, full_name: u.full_name, phone: u.phone, business: u.business, role: u.role };
    });
  },

  signIn: function (email, password) {
    var users = usersList();
    var u = users.filter(function (x) { return x.email.toLowerCase() === String(email).toLowerCase(); })[0];
    if (!u) return Promise.reject(new Error('login_err'));
    return hashPass(password).then(function (h) {
      if (h !== u.pass_hash) throw new Error('login_err');
      LS.set('session', { id: u.id });
      return { id: u.id, email: u.email, full_name: u.full_name, phone: u.phone, business: u.business, role: u.role };
    });
  },

  signOut: function () { LS.del('session'); return Promise.resolve(); },

  updateProfile: function (patch) {
    var users = usersList();
    var i = users.findIndex(function (u) { return u.id === state.user.id; });
    if (i < 0) return Promise.reject(new Error('no_user'));
    ['full_name', 'phone', 'business'].forEach(function (k) { if (patch[k] != null) users[i][k] = patch[k]; });
    return Promise.resolve(Object.assign({}, state.user, patch));
  },

  listMyOrders: function () {
    var orders = LS.get('orders', []);
    return Promise.resolve(orders.filter(function (o) { return o.user_id === state.user.id; })
      .sort(function (a, b) { return b.created_at.localeCompare(a.created_at); }));
  },

  listAllOrders: function () {
    var orders = LS.get('orders', []);
    var users = usersList();
    var byId = {}; users.forEach(function (u) { byId[u.id] = u; });
    return Promise.resolve(orders.map(function (o) {
      var c = byId[o.user_id] || {};
      return Object.assign({}, o, { client: { full_name: c.full_name, email: c.email, phone: c.phone, business: c.business } });
    }).sort(function (a, b) { return b.created_at.localeCompare(a.created_at); }));
  },

  getOrder: function (id) {
    var orders = LS.get('orders', []);
    var o = orders.filter(function (x) { return x.id === id || x.order_no === id; })[0];
    if (!o) return Promise.resolve(null);
    var isOwner = state.user && state.user.role === 'owner';
    if (!isOwner && o.user_id !== (state.user && state.user.id)) return Promise.resolve(null); // ownership check
    if (isOwner) {
      var u = usersList().filter(function (x) { return x.id === o.user_id; })[0] || {};
      o = Object.assign({}, o, { client: { full_name: u.full_name, email: u.email, phone: u.phone, business: u.business } });
    }
    return Promise.resolve(o);
  },

  createOrder: function (payload) {
    var orders = LS.get('orders', []);
    var n = LS.get('counter', 3) + 1;
    var year = new Date().getFullYear();
    var order = {
      id: uid('o'), order_no: 'EB-' + year + '-' + String(n).padStart(4, '0'),
      user_id: state.user.id, item_id: payload.item_id, item_type: payload.item_type,
      item_name_ar: payload.item_name_ar, item_name_en: payload.item_name_en, price_ar: payload.price_ar,
      pricing_model: payload.pricing_model, brief: payload.brief, deadline: payload.deadline || null,
      contact_channel: payload.contact_channel, ad_budget: payload.ad_budget || null,
      status: 'new', cancel_requested: false, files: [], notes: [],
      events: [{ status: 'new', note: '', at: new Date().toISOString() }],
      created_at: new Date().toISOString(), updated_at: new Date().toISOString()
    };
    orders.push(order); LS.set('orders', orders); LS.set('counter', n);
    return Promise.resolve(order);
  },

  addOrderNote: function (orderId, body) {
    var orders = LS.get('orders', []);
    var o = orders.filter(function (x) { return x.id === orderId; })[0];
    if (!o) return Promise.reject(new Error('no_order'));
    o.notes = o.notes || [];
    o.notes.push({ id: uid('n'), author_role: state.user.role === 'owner' ? 'owner' : 'client', body: body, at: new Date().toISOString() });
    o.updated_at = new Date().toISOString();
    LS.set('orders', orders);
    return Promise.resolve(o);
  },

  setOrderStatus: function (orderId, status, note) {
    if (state.user.role !== 'owner') return Promise.reject(new Error('forbidden'));
    var orders = LS.get('orders', []);
    var o = orders.filter(function (x) { return x.id === orderId; })[0];
    if (!o) return Promise.reject(new Error('no_order'));
    o.status = status; o.updated_at = new Date().toISOString();
    o.events = o.events || [];
    o.events.push({ status: status, note: note || '', at: o.updated_at });
    if (note) { o.notes = o.notes || []; o.notes.push({ id: uid('n'), author_role: 'owner', body: note, at: o.updated_at }); }
    LS.set('orders', orders);
    return Promise.resolve(o);
  },

  requestCancel: function (orderId) {
    var orders = LS.get('orders', []);
    var o = orders.filter(function (x) { return x.id === orderId; })[0];
    if (!o || o.user_id !== state.user.id) return Promise.reject(new Error('no_order'));
    o.cancel_requested = true; o.updated_at = new Date().toISOString();
    o.events = o.events || [];
    o.events.push({ status: o.status, note: t('cancelled_by_client'), at: o.updated_at });
    LS.set('orders', orders);
    return Promise.resolve(o);
  },

  setServiceDeliveryDays: function (serviceId, days) {
    var map = LS.get('delivery', {});
    map[serviceId] = days == null || days === '' ? null : Number(days);
    LS.set('delivery', map);
    var it = CATALOG.get(serviceId);
    if (it) it.delivery_days = map[serviceId];
    return Promise.resolve(map[serviceId]);
  },

  uploadFiles: function (orderId, files) {
    if (!files || !files.length) return Promise.resolve([]);
    var meta = [];
    return files.reduce(function (chain, f) {
      return chain.then(function () {
        var rec = { id: uid('f'), order_id: orderId, name: f.name, mime: f.type, bytes: f.size, blob: f };
        return FileStore.put(rec).then(function () {
          meta.push({ id: rec.id, name: rec.name, mime: rec.mime, bytes: rec.bytes });
        });
      });
    }, Promise.resolve()).then(function () {
      var orders = LS.get('orders', []);
      var o = orders.filter(function (x) { return x.id === orderId; })[0];
      if (o) { o.files = (o.files || []).concat(meta); LS.set('orders', orders); }
      return meta;
    });
  },

  getOrderFiles: function (orderId) { return Promise.resolve([]); },

  seedDemo: function () { return loadDemo(); },
  clearDemo: function () { return clearDemo(); },
  listComments: function () { return Promise.resolve([]); },
  deleteComment: function () { return Promise.reject(new Error('demo_unavailable')); },
  resetPassword: function () { return Promise.reject(new Error('demo_unavailable')); },
  isDemo: function () { return !!LS.get('demo', false); },

  deliveryDays: function (serviceId) {
    var map = LS.get('delivery', {});
    return Object.prototype.hasOwnProperty.call(map, serviceId) ? map[serviceId] : null;
  }
};

/* ------------------------------------------------------------------ icons - */
var ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5.5 9.5V21h13V9.5"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1.2"/><circle cx="3.5" cy="12" r="1.2"/><circle cx="3.5" cy="18" r="1.2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/>',
  check: '<path d="m4 12.5 5 5L20 6.5"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3.5 2"/>',
  file: '<path d="M13 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z"/><path d="M13 3v6h6"/>',
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  back: '<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  shield: '<path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/>',
  chart: '<path d="M4 20V9M10 20V4M16 20v-7M22 20H2"/>',
  box: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9"/>',
  upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6 8.5-6"/>',
  phone: '<path d="M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4 5.2 2 2 0 0 1 6 3z"/>',
  wa: '<path d="M20 12a8 8 0 0 1-11.9 7L4 20l1.1-4A8 8 0 1 1 20 12z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5A2.5 2.5 0 0 0 12.5 3H6a2 2 0 0 0-2 2v8"/>',
  edit: '<path d="M4 20h4l10-10-4-4L4 16z"/><path d="m14 6 4 4"/>',
  eye: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.5"/>',
  chat: '<path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H7l-4 3v-6.5A8.5 8.5 0 0 1 11.5 3h1A8.5 8.5 0 0 1 21 11.5z"/>'
};
function ico(name, cls) {
  return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
}

/* ----------------------------------------------------------------- layout - */
function navItems() {
  if (!state.user) {
    return [
      { href: '#/catalog', label: t('nav_catalog'), icon: 'grid' },
      { href: '#/login', label: t('login_cta'), icon: 'user' }
    ];
  }
  if (state.user.role === 'owner') {
    return [
      { href: '#/dashboard', label: t('nav_home'), icon: 'home' },
      { href: '#/admin/orders', label: t('nav_all_orders'), icon: 'list' },
      { href: '#/admin/comments', label: t('nav_comments'), icon: 'chat' },
      { href: '#/catalog', label: t('nav_catalog'), icon: 'grid' },
      { href: '#/account', label: t('nav_account'), icon: 'user' }
    ];
  }
  return [
    { href: '#/dashboard', label: t('nav_home'), icon: 'home' },
    { href: '#/catalog', label: t('nav_catalog'), icon: 'grid' },
    { href: '#/orders', label: t('nav_orders'), icon: 'list' },
    { href: '#/account', label: t('nav_account'), icon: 'user' }
  ];
}
function isActive(href) {
  var h = location.hash || '#/dashboard';
  if (href === '#/dashboard') return h === '#/dashboard' || h === '#/' || h === '';
  return h.indexOf(href) === 0;
}
function brandBlock() {
  return '<a class="brand" href="' + (state.user ? '#/dashboard' : '#/catalog') + '" aria-label="EBAA">' +
    '<span class="brand-mark" aria-hidden="true">Q</span>' +
    '<span class="brand-txt"><span class="brand-name">EBAA</span>' +
    '<span class="brand-sub">' + esc(t('brand_sub')) + '</span></span></a>';
}
function layout(body) {
  if (cloudDown && state.user) body = '<div class="note" style="margin-bottom:16px">' + ico('eye') + '<span>' + esc(t('cloud_down')) + '</span></div>' + body;
  var nav = navItems().map(function (n) {
    return '<a class="nav-item" href="' + n.href + '"' + (isActive(n.href) ? ' aria-current="page"' : '') + '>' +
      ico(n.icon) + '<span>' + esc(n.label) + '</span></a>';
  }).join('');
  var bn = navItems().map(function (n) {
    return '<a class="bn-item" href="' + n.href + '"' + (isActive(n.href) ? ' aria-current="page"' : '') + '>' +
      ico(n.icon) + '<span>' + esc(n.label) + '</span></a>';
  }).join('');
  return '<div class="shell">' +
    '<aside class="sidebar">' + brandBlock() +
      '<nav class="nav" aria-label="main">' + nav + '</nav>' +
      '<a class="nav-item" href="https://engineerbelalaymanahmed.github.io/" target="_blank" rel="noopener" style="margin-top:auto">' +
        ico('arrow') + '<span>' + esc(t('site_link')) + '</span></a>' +
      '<div class="sidebar-foot">' +
        '<button class="btn quiet sm" data-act="lang" type="button" aria-label="language">' + esc(t('lang_btn')) + '</button>' +
        (state.user
          ? '<div class="who"><span class="avatar">' + esc(initials(state.user.full_name)) + '</span>' +
            '<span class="who-txt"><span class="who-name">' + esc(state.user.full_name) + '</span>' +
            '<span class="who-mail">' + esc(state.user.email) + '</span></span></div>' +
            '<button class="btn ghost sm block" data-act="signout" type="button">' + ico('logout') + esc(t('signout')) + '</button>'
          : '<a class="btn primary sm block" href="#/login">' + ico('user') + esc(t('login_cta')) + '</a>' +
            '<a class="btn ghost sm block" href="#/register" style="margin-top:6px">' + esc(t('register_btn')) + '</a>') +
      '</div></aside>' +
    '<div class="main"><header class="topbar">' + brandBlock() +
      '<span class="row" style="gap:6px">' +
      '<a class="btn quiet sm site-link" href="https://engineerbelalaymanahmed.github.io/" target="_blank" rel="noopener">' +
        esc(t('site_link')) + '</a>' +
      '<button class="btn quiet sm" data-act="lang" type="button" aria-label="language">' + esc(t('lang_btn')) + '</button></span></header>' +
      '<main class="content" id="main">' + body + '</main></div>' +
    '<nav class="bottom-nav" aria-label="main">' + bn + '</nav></div>';
}
function pageHead(eyebrow, title, sub, actions) {
  return '<div class="page-head"><div><div class="page-eyebrow">' + esc(eyebrow) + '</div>' +
    '<h1 class="page-title">' + esc(title) + '</h1>' +
    (sub ? '<p class="page-sub">' + esc(sub) + '</p>' : '') + '</div>' +
    (actions ? '<div class="head-actions">' + actions + '</div>' : '') + '</div>';
}
function orderHref(id) {
  if (!state.user) return '#/register?next=' + encodeURIComponent('#/order/new/' + id);
  return '#/order/new/' + id;
}
function statusChip(s) { return '<span class="status ' + s + '">' + esc(t('status_' + s)) + '</span>'; }
function modelLabel(m) { return t('model_' + m); }
function daysLabel(n) {
  if (n === 1) return t('delivery_days');
  if (n === 2) return 'يومين عمل';
  if (n >= 3 && n <= 10) return n + ' أيام عمل';
  return n + ' ' + t('delivery_days');
}
function deliveryText(item) {
  var d = dataAccess.deliveryDays(item.id);
  if (d === null || d === undefined || d === '') d = item.delivery_days;
  return (d ? daysLabel(Number(d)) : t('delivery_unknown'));
}

/* ------------------------------------------------------------------ views - */
function authShell(inner) {
  return '<div class="auth"><section class="auth-brand">' + brandBlock() +
    '<div><h2 class="auth-claim">' + esc(t('auth_claim')) + '</h2>' +
      '<p class="page-sub" style="margin-top:12px">' + esc(t('auth_claim_sub')) + '</p>' +
      '<div class="auth-points">' +
        ['auth_p1', 'auth_p2', 'auth_p3'].map(function (k) {
          return '<div class="auth-point">' + ico('check') + '<span>' + esc(t(k)) + '</span></div>';
        }).join('') +
      '</div></div>' +
    '<p class="auth-foot">EBAA — ' + esc(PAY.email) + '</p></section>' +
    '<section class="auth-panel"><div class="auth-form">' +
      (cloudDown ? '<div class="note" style="margin-bottom:16px">' + ico('eye') + '<span>' + esc(t('cloud_down')) + '</span></div>' : '') +
      inner + '</div></section></div>';
}
function demoBox() {
  if (BACKEND && !cloudDown) return '';
  return '<div class="demo-box"><h4>' + esc(t('demo_title')) + '</h4>' +
    '<div class="demo-row"><span>' + esc(t('demo_owner')) + '</span><b>owner@ebaa.demo · demo-owner-only</b></div>' +
    '<div class="row" style="margin-top:10px">' +
      '<button class="btn ghost sm" type="button" data-act="quick" data-email="owner@ebaa.demo">' +
      esc(t('quick_login')) + '</button></div>' +
    '<p class="xs mut" style="margin-top:10px">' + esc(t('login_demo_hint')) + '</p></div>';
}
function viewLogin() {
  return authShell(
    '<h1>' + esc(t('login_title')) + '</h1><p class="lead">' + esc(t('login_lead')) + '</p>' +
    '<form id="login-form" novalidate>' +
      '<div class="field" data-f="email"><label for="li-email">' + esc(t('email')) + '</label>' +
        '<input class="input" id="li-email" name="email" type="email" autocomplete="email" dir="ltr" required>' +
        '<span class="err">' + esc(t('email_err')) + '</span></div>' +
      '<div class="field" data-f="password"><label for="li-pass">' + esc(t('password')) + '</label>' +
        '<input class="input" id="li-pass" name="password" type="password" autocomplete="current-password" required>' +
        '<span class="err">' + esc(t('pass_err')) + '</span></div>' +
      '<button class="btn primary block" type="submit">' + esc(t('login_btn')) + '</button>' +
    '</form>' +
    '<p class="auth-switch"><a href="#/forgot">' + esc(t('forgot_link')) + '</a></p>' +
    '<p class="auth-switch">' + esc(t('no_account')) + ' <a href="#/register">' + esc(t('register_link')) + '</a></p>' +
    demoBox());
}
function viewRegister() {
  return authShell(
    '<h1>' + esc(t('register_title')) + '</h1><p class="lead">' + esc(t('register_lead')) + '</p>' +
    '<form id="register-form" novalidate>' +
      '<div class="field" data-f="full_name"><label for="rg-name">' + esc(t('name')) + '</label>' +
        '<input class="input" id="rg-name" name="full_name" autocomplete="name" required>' +
        '<span class="err">' + esc(t('required')) + '</span></div>' +
      '<div class="form-grid">' +
        '<div class="field" data-f="email"><label for="rg-email">' + esc(t('email')) + '</label>' +
          '<input class="input" id="rg-email" name="email" type="email" autocomplete="email" dir="ltr" required>' +
          '<span class="err">' + esc(t('email_err')) + '</span></div>' +
        '<div class="field" data-f="phone"><label for="rg-phone">' + esc(t('phone')) + '</label>' +
          '<input class="input" id="rg-phone" name="phone" inputmode="tel" dir="ltr" placeholder="01xxxxxxxxx">' +
          '<span class="err">' + esc(t('required')) + '</span></div>' +
      '</div>' +
      '<div class="field" data-f="business"><label for="rg-biz">' + esc(t('business')) + '</label>' +
        '<input class="input" id="rg-biz" name="business"><span class="hint">' + esc(t('business_hint')) + '</span></div>' +
      '<div class="field" data-f="password"><label for="rg-pass">' + esc(t('password')) + '</label>' +
        '<input class="input" id="rg-pass" name="password" type="password" autocomplete="new-password" required>' +
        '<span class="err">' + esc(t('pass_err')) + '</span></div>' +
      '<button class="btn primary block" type="submit">' + esc(t('register_btn')) + '</button>' +
    '</form>' +
    '<p class="auth-switch">' + esc(t('have_account')) + ' <a href="#/login">' + esc(t('login_link')) + '</a></p>');
}

function viewForgot() {
  return authShell(
    '<h1>' + esc(t('forgot_title')) + '</h1><p class="lead">' + esc(t('forgot_lead')) + '</p>' +
    '<form id="forgot-form" novalidate>' +
      '<div class="field" data-f="email"><label for="fg-email">' + esc(t('email')) + '</label>' +
        '<input class="input" id="fg-email" name="email" type="email" autocomplete="email" dir="ltr" required>' +
        '<span class="err">' + esc(t('email_err')) + '</span></div>' +
      '<button class="btn primary block" type="submit">' + esc(t('forgot_btn')) + '</button>' +
    '</form>' +
    '<p class="auth-switch"><a href="#/login">' + esc(t('back_to_login')) + '</a></p>');
}
function orderRow(o) {
  return '<a class="list-item" href="#/orders/' + o.id + '">' +
    '<div class="li-main"><div class="li-title">' + esc(L(o, 'item_name') || o.item_name_ar) + '</div>' +
      '<div class="li-sub num">' + esc(o.order_no) + ' · ' + esc(fmtDate(o.created_at)) + '</div></div>' +
    statusChip(o.status) + ico('back') + '</a>';
}

function viewDashboard() {
  var isOwner = state.user.role === 'owner';
  if (isOwner) return viewAdmin();
  return dataAccess.listMyOrders().then(function (orders) {
    var open = orders.filter(function (o) { return ['new', 'reviewing', 'in_progress', 'ready_for_review'].indexOf(o.status) >= 0; }).length;
    var active = orders.filter(function (o) { return o.status === 'in_progress'; }).length;
    var done = orders.filter(function (o) { return o.status === 'completed'; }).length;
    var kpis = '<div class="kpis">' +
      [['kpi_open', open], ['kpi_active', active], ['kpi_done', done], ['kpi_total', orders.length]].map(function (k) {
        return '<div class="kpi"><div class="kpi-n">' + k[1] + '</div><div class="kpi-l">' + esc(t(k[0])) + '</div></div>';
      }).join('') + '</div>';
    var recent = orders.slice(0, 4);
    return pageHead('EBAA', t('welcome') + ' ' + state.user.full_name.split(' ')[0], t('welcome_sub'),
      '<a class="btn primary" href="#/catalog">' + ico('plus') + esc(t('new_order')) + '</a>') +
      kpis +
      '<div class="grid k2" style="margin-top:24px">' +
        '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('recent_orders')) + '</h2>' +
          '<a class="btn quiet sm" href="#/orders">' + esc(t('view_all')) + '</a></div>' +
          (recent.length ? '<div class="list">' + recent.map(orderRow).join('') + '</div>' :
            '<div class="empty"><h3>' + esc(t('no_orders_yet')) + '</h3><p>' + esc(t('no_orders_sub')) + '</p>' +
            '<a class="btn primary" href="#/catalog">' + esc(t('browse')) + '</a></div>') + '</section>' +
        '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('how_title')) + '</h2></div>' +
          '<div class="stack">' +
          [['how_1', 'how_1s'], ['how_2', 'how_2s'], ['how_3', 'how_3s']].map(function (p, i) {
            return '<div class="row" style="align-items:flex-start;gap:12px">' +
              '<span class="pill gold num">' + (i + 1) + '</span>' +
              '<span><b class="small">' + esc(t(p[0])) + '</b><br><span class="small mut">' + esc(t(p[1])) + '</span></span></div>';
          }).join('') + '</div></section>' +
      '</div>';
  });
}

function svcCard(item) {
  return '<article class="svc-card">' +
    '<div class="svc-top"><h3 class="svc-name">' + esc(L(item, 'name')) + '</h3>' +
      (item.no ? '<span class="svc-no num">' + item.no + '</span>' : '') + '</div>' +
    '<p class="svc-desc">' + esc(L(item, 'desc')) + '</p>' +
    '<div class="svc-price">' + esc(L(item, 'price')) + '</div>' +
    '<div class="svc-foot"><span class="pill">' + esc(modelLabel(item.model)) + '</span>' +
      '<span class="xs mut">' + ico('clock') + ' ' + esc(deliveryText(item)) + '</span></div>' +
    '<div class="row" style="gap:8px">' +
      '<a class="btn sm primary" href="' + orderHref(item.id) + '">' + esc(t('order_btn')) + '</a>' +
      '<a class="btn sm ghost" href="#/catalog/' + item.id + '">' + esc(t('details')) + '</a></div>' +
    '</article>';
}
function pkgCard(item) {
  return '<article class="card pkg-card">' +
    (item.image ? '<div class="pkg-img"><img src="' + esc(item.image) + '" alt="' + esc(item.name_en) + '" width="1254" height="1254"></div>' : '') +
    '<div class="pkg-body"><div class="svc-top"><h3 class="svc-name">' + esc(item.name_en) + '</h3>' +
      '<span class="pill gold">' + esc(modelLabel(item.model)) + '</span></div>' +
    '<div class="pkg-price num">' + esc(L(item, 'price')) + '</div>' +
    '<ul class="feat">' + (state.lang === 'ar' ? item.features_ar : item.features_en).slice(0, 5).map(function (f) {
      return '<li>' + esc(f) + '</li>';
    }).join('') + '</ul>' +
    '<div class="row" style="gap:8px;margin-top:auto">' +
      '<a class="btn sm primary" href="' + orderHref(item.id) + '">' + esc(t('order_btn')) + '</a>' +
      '<a class="btn sm ghost" href="#/catalog/' + item.id + '">' + esc(t('details')) + '</a></div></div></article>';
}
function publicBanner() {
  if (state.user) return '';
  return '<div class="card" style="margin-bottom:18px;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap">' +
    '<div><h3 style="margin:0 0 4px">' + esc(t('catalog_title')) + '</h3>' +
    '<p class="xs mut" style="margin:0">' + esc(t('public_lead')) + '</p></div>' +
    '<div class="row" style="gap:8px">' +
    '<a class="btn primary" href="#/register">' + esc(t('public_cta')) + '</a>' +
    '<a class="btn ghost" href="#/login">' + esc(t('login_cta')) + '</a></div></div>';
}
function catalogResults() {
  var list = CATALOG.search(state.q, state.cat, state.model);
  var pkgs = list.filter(function (i) { return i.type === 'package'; });
  var svcs = list.filter(function (i) { return i.type === 'service'; });
  var html = '';
  if (pkgs.length) {
    html += '<div class="cat-head"><h2>' + esc(t('packages')) + '</h2><span class="n num">' + pkgs.length + '</span></div>' +
      '<div class="grid k3">' + pkgs.map(pkgCard).join('') + '</div>';
  }
  if (svcs.length) {
    CATALOG.categories.forEach(function (c) {
      var group = svcs.filter(function (s) { return s.cat === c.id; });
      if (!group.length) return;
      html += '<div class="cat-head"><h2>' + esc(c.no + '. ' + (state.lang === 'ar' ? c.name_ar : c.name_en)) + '</h2>' +
        '<span class="n num">' + group.length + '</span></div>' +
        '<div class="grid k3">' + group.map(svcCard).join('') + '</div>';
    });
  }
  if (!list.length) {
    html = '<div class="empty">' + ico('search') + '<h3>' + esc(t('no_results')) + '</h3>' +
      '<p>' + esc(t('no_results_sub')) + '</p>' +
      '<button class="btn ghost" type="button" data-act="reset-filters">' + esc(t('reset_filters')) + '</button></div>';
  }
  var count = document.getElementById('cat-count');
  if (count) count.textContent = list.length + ' ' + t('count_of') + ' ' + CATALOG.items.length;
  return html;
}
function viewCatalog() {
  var chips = '<button class="chip" type="button" data-act="cat" data-cat="all" aria-pressed="' + (state.cat === 'all') + '">' +
      esc(t('all_cats')) + '</button>' +
    CATALOG.categories.map(function (c) {
      return '<button class="chip" type="button" data-act="cat" data-cat="' + c.id + '" aria-pressed="' + (state.cat === c.id) + '">' +
        esc(state.lang === 'ar' ? c.name_ar : c.name_en) + ' <span class="n num">' + c.count + '</span></button>';
    }).join('');
  var models = [['all', t('all_models')], ['once', t('model_once')], ['monthly', t('model_monthly')],
    ['percent', t('model_percent')], ['project', t('model_project')]].map(function (m) {
    return '<option value="' + m[0] + '"' + (state.model === m[0] ? ' selected' : '') + '>' + esc(m[1]) + '</option>';
  }).join('');
  var nSvc = CATALOG.services.length, nPkg = CATALOG.packages.length, nCat = CATALOG.categories.length;
  var sub = state.lang === 'ar'
    ? nSvc + ' خدمة في ' + nCat + ' أقسام و' + nPkg + ' باقات جاهزة، والأسعار معلنة من الأول.'
    : nSvc + ' services in ' + nCat + ' sections and ' + nPkg + ' ready packages, every price up front.';
  return pageHead('EBAA', t('catalog_title'), sub) +
    publicBanner() +
    '<div class="cat-bar">' +
      '<div class="search-wrap">' + ico('search') +
        '<input class="input" id="cat-q" type="search" value="' + esc(state.q) + '" placeholder="' + esc(t('search_ph')) + '" aria-label="' + esc(t('search_ph')) + '"></div>' +
      '<div class="filters">' + chips + '</div>' +
      '<div class="spread"><span class="small mut num" id="cat-count"></span>' +
        '<select class="select" id="cat-model" aria-label="' + esc(t('all_models')) + '" style="max-width:220px">' + models + '</select></div>' +
    '</div>' +
    '<div id="cat-results">' + catalogResults() + '</div>';
}

function viewItem(id) {
  var item = CATALOG.get(id);
  if (!item) return viewNotFound();
  var notes = (state.lang === 'ar' ? item.notes_ar : item.notes_en) || [];
  var feats = (state.lang === 'ar' ? item.features_ar : item.features_en) || [];
  var isOwner = state.user.role === 'owner';
  return '<a class="btn quiet sm" href="#/catalog">' + ico('back') + esc(t('back_catalog')) + '</a>' +
    pageHead(item.type === 'package' ? t('packages') : t('nav_catalog'), L(item, 'name'),
      L(item, 'desc'), '<a class="btn primary" href="' + orderHref(item.id) + '">' + ico('plus') + esc(t('request_service')) + '</a>') +
    '<div class="grid k2">' +
      '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('details')) + '</h2></div>' +
        '<dl class="kv">' +
          '<dt>' + esc(t('price')) + '</dt><dd class="gold num">' + esc(L(item, 'price')) + '</dd>' +
          '<dt>' + esc(t('all_models')) + '</dt><dd>' + esc(modelLabel(item.model)) + '</dd>' +
          '<dt>' + esc(t('delivery')) + '</dt><dd>' + esc(deliveryText(item)) + '</dd>' +
        '</dl>' +
        (notes.length ? '<div class="divider"></div><h3 class="small" style="margin-bottom:8px">' + esc(t('notes')) + '</h3>' +
          '<ul class="feat">' + notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
      '</section>' +
      (feats.length ? '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('includes')) + '</h2></div>' +
        '<ul class="feat">' + feats.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></section>' : '') +
    '</div>' +
    (isOwner ? '<section class="card" style="margin-top:16px"><div class="card-h"><h2 class="card-title">' + esc(t('set_delivery')) + '</h2></div>' +
      '<form id="delivery-form" class="row" data-item="' + item.id + '">' +
        '<input class="input num" name="days" type="number" min="1" max="365" style="max-width:140px" value="' +
          (item.delivery_days == null ? '' : item.delivery_days) + '">' +
        '<button class="btn sm" type="submit">' + esc(t('set_delivery_btn')) + '</button>' +
      '</form></section>' : '');
}

function viewOrderNew(id) {
  var item = CATALOG.get(id);
  if (!item) return viewNotFound();
  var isPct = item.model === 'percent';
  return '<a class="btn quiet sm" href="#/catalog">' + ico('back') + esc(t('back_catalog')) + '</a>' +
    pageHead('EBAA', t('new_order_title'), t('new_order_sub')) +
    '<form id="order-form" data-item="' + item.id + '" novalidate>' +
    '<div class="grid k2" style="align-items:start">' +
      '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('selected_item')) + '</h2>' +
        '<a class="btn quiet sm" href="#/catalog">' + esc(t('change_item')) + '</a></div>' +
        '<h3 class="svc-name">' + esc(L(item, 'name')) + '</h3>' +
        '<p class="small mut" style="margin-top:6px">' + esc(L(item, 'desc')) + '</p>' +
        '<div class="divider"></div><dl class="kv">' +
          '<dt>' + esc(t('price')) + '</dt><dd class="gold num">' + esc(L(item, 'price')) + '</dd>' +
          '<dt>' + esc(t('delivery')) + '</dt><dd>' + esc(deliveryText(item)) + '</dd></dl>' +
        (isPct ? '<div class="note" style="margin-top:14px">' + ico('shield') + '<span>' + esc(t('ad_budget_hint')) + '</span></div>' : '') +
      '</section>' +
      '<section class="card">' +
        '<div class="field" data-f="brief"><label for="of-brief">' + esc(t('brief')) + '</label>' +
          '<textarea class="textarea" id="of-brief" name="brief" required></textarea>' +
          '<span class="hint">' + esc(t('brief_hint')) + '</span>' +
          '<span class="err">' + esc(t('brief_err')) + '</span></div>' +
        '<div class="form-grid">' +
          '<div class="field" data-f="deadline"><label for="of-deadline">' + esc(t('deadline')) + '</label>' +
            '<input class="input num" id="of-deadline" name="deadline" inputmode="numeric" dir="ltr" placeholder="' + esc(t('deadline_ph')) + '">' +
            '<span class="hint">' + esc(t('deadline_hint')) + '</span>' +
            '<span class="err">' + esc(t('deadline_fmt')) + '</span></div>' +
          '<div class="field"><label for="of-channel">' + esc(t('channel')) + '</label>' +
            '<select class="select" id="of-channel" name="channel">' +
              '<option value="whatsapp">' + esc(t('ch_whatsapp')) + '</option>' +
              '<option value="phone">' + esc(t('ch_phone')) + '</option>' +
              '<option value="email">' + esc(t('ch_email')) + '</option></select></div>' +
          (isPct ? '<div class="field full"><label for="of-budget">' + esc(t('ad_budget')) + '</label>' +
            '<input class="input num" id="of-budget" name="budget" type="number" min="0" step="100" inputmode="numeric">' +
            '<span class="hint">' + esc(t('ad_budget_hint')) + '</span></div>' : '') +
        '</div>' +
        '<div class="field"><label>' + esc(t('files')) + '</label>' +
          '<div id="file-list" class="list" style="margin-bottom:8px"></div>' +
          '<div class="row"><label class="btn ghost sm" style="cursor:pointer">' + ico('upload') + esc(t('add_files')) +
            '<input id="of-files" type="file" multiple accept="image/*,.pdf,.zip" class="sr-only"></label>' +
            '<span class="xs mut">' + esc(t('files_hint')) + '</span></div></div>' +
        '<div class="form-actions">' +
          '<button class="btn primary" type="submit">' + ico('check') + esc(t('submit_order')) + '</button>' +
          '<a class="btn ghost" href="#/catalog">' + esc(t('cancel')) + '</a></div>' +
      '</section></div></form>';
}

function viewOrders() {
  return dataAccess.listMyOrders().then(function (orders) {
    return pageHead('EBAA', t('orders_title'), t('orders_sub'),
      '<a class="btn primary" href="#/catalog">' + ico('plus') + esc(t('new_order')) + '</a>') +
      (orders.length ? '<div class="list">' + orders.map(orderRow).join('') + '</div>' :
        '<div class="empty">' + ico('list') + '<h3>' + esc(t('no_orders_yet')) + '</h3>' +
        '<p>' + esc(t('no_orders_sub')) + '</p><a class="btn primary" href="#/catalog">' + esc(t('browse')) + '</a></div>');
  });
}

function timeline(o) {
  var idx = FLOW.indexOf(o.status);
  var cancelled = o.status === 'cancelled';
  return '<div class="timeline">' + FLOW.map(function (s, i) {
    var cls = cancelled ? (i === 0 ? 'done' : '') : (i < idx ? 'done' : (i === idx ? 'now' : ''));
    var ev = (o.events || []).filter(function (e) { return e.status === s; })[0];
    return '<div class="tl-step ' + cls + '"><span class="tl-dot">' + (cls === 'done' ? '✓' : (i + 1)) + '</span>' +
      '<div><div class="tl-title">' + esc(t('status_' + s)) + '</div>' +
      '<div class="tl-meta">' + esc(t('st_' + s + '_d')) + (ev ? ' · ' + esc(fmtDateTime(ev.at)) : '') + '</div>' +
      (ev && ev.note ? '<div class="small mut" style="margin-top:4px">' + esc(ev.note) + '</div>' : '') + '</div></div>';
  }).join('') + (cancelled ? '<div class="tl-step now"><span class="tl-dot">×</span><div><div class="tl-title">' +
    esc(t('status_cancelled')) + '</div><div class="tl-meta">' + esc(t('st_cancelled_d')) + '</div></div></div>' : '') + '</div>';
}

function viewOrderDetail(id) {
  return dataAccess.getOrder(id).then(function (o) {
    if (!o) return viewNotFound();
    var isOwner = state.user.role === 'owner';
    var files = o.files || [];
    var notes = (o.notes || []).slice().sort(function (a, b) { return a.at.localeCompare(b.at); });
    var canCancel = !isOwner && ['new', 'reviewing'].indexOf(o.status) >= 0 && !o.cancel_requested;
    var nextStatus = FLOW[FLOW.indexOf(o.status) + 1] || null;
    return '<a class="btn quiet sm" href="' + (isOwner ? '#/admin/orders' : '#/orders') + '">' + ico('back') + esc(t('orders_title')) + '</a>' +
      pageHead(o.order_no, L(o, 'item_name'), fmtDate(o.created_at),
        (isOwner && nextStatus ? '<button class="btn primary sm" type="button" data-act="advance" data-order="' + o.id +
          '" data-status="' + nextStatus + '">' + ico('check') + esc(t('advance_to')) + ' ' + esc(t('status_' + nextStatus)) + '</button> ' : '') +
        (o.demo ? '<span class="pill">' + esc(t('demo_badge')) + '</span> ' : '') + statusChip(o.status)) +
      '<div class="grid k2" style="align-items:start">' +
        '<div class="stack">' +
          '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('timeline')) + '</h2></div>' + timeline(o) + '</section>' +
          '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('your_brief')) + '</h2></div>' +
            '<p class="small" style="white-space:pre-wrap;line-height:1.8">' + esc(o.brief) + '</p></section>' +
          (isOwner ? '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('attachments')) + '</h2></div>' +
            (files.length ? '<div class="list">' + files.map(function (f) {
              return '<div class="file-row">' + ico('file') + '<span class="file-name">' + esc(f.name) + '</span>' +
                '<span class="xs mut num">' + fmtBytes(f.bytes) + '</span></div>';
            }).join('') + '</div>' : '<p class="small mut">—</p>') + '</section>' : '') +
          '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('notes_title')) + '</h2></div>' +
            (notes.length ? '<div class="stack" style="gap:10px">' + notes.map(function (n) {
              return '<div class="file-row" style="align-items:flex-start"><span class="pill ' + (n.author_role === 'owner' ? 'gold' : '') + '">' +
                esc(n.author_role === 'owner' ? 'EBAA' : (state.user.role === 'owner' ? t('demo_client') : t('nav_account'))) + '</span>' +
                '<span class="file-name" style="white-space:normal">' + esc(n.body) + '<br><span class="xs mut">' + esc(fmtDateTime(n.at)) + '</span></span></div>';
            }).join('') + '</div>' : '<p class="small mut">' + esc(t('no_notes')) + '</p>') +
            '<form id="note-form" data-order="' + o.id + '" style="margin-top:14px">' +
              '<div class="field"><textarea class="textarea" name="body" style="min-height:80px" placeholder="' + esc(t('note_ph')) + '"></textarea></div>' +
              '<button class="btn sm" type="submit">' + esc(t('add_note')) + '</button></form></section>' +
        '</div>' +
        '<div class="stack">' +
          (isOwner && o.client ? '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('client_info')) + '</h2></div>' +
            '<div class="row" style="gap:10px;margin-bottom:10px"><span class="avatar">' + esc(initials(o.client.full_name)) + '</span>' +
            '<span><b class="small">' + esc(o.client.full_name || '—') + '</b><br>' +
            '<span class="xs mut">' + esc(o.client.business || '') + '</span></span></div>' +
            '<dl class="kv"><dt>' + esc(t('email')) + '</dt><dd dir="ltr" class="small">' + esc(o.client.email || '—') + '</dd>' +
            '<dt>' + esc(t('phone')) + '</dt><dd dir="ltr" class="num">' + esc(o.client.phone || '—') + '</dd></dl>' +
            (o.client.phone ? '<a class="btn ghost sm block" style="margin-top:12px" target="_blank" rel="noopener" href="https://wa.me/' +
              esc(String(o.client.phone).replace(/\D/g, '').replace(/^0/, '20')) + '">' + ico('wa') + esc(t('ch_whatsapp')) + '</a>' : '') +
            '</section>' : '') +
          (!isOwner ? '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('attachments')) + '</h2></div>' +
            (files.length ? '<div class="list">' + files.map(function (f) {
              return '<div class="file-row">' + ico('file') + '<span class="file-name">' + esc(f.name) + '</span>' +
                '<span class="xs mut num">' + fmtBytes(f.bytes) + '</span></div>';
            }).join('') + '</div>' : '<p class="small mut">—</p>') + '</section>' : '') +
          '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('payment_title')) + '</h2></div>' +
            '<p class="small mut" style="margin-bottom:10px">' + esc(t('payment_sub')) + '</p>' +
            '<dl class="kv"><dt>Vodafone Cash</dt><dd class="num" dir="ltr">' + esc(PAY.vodafone) + '</dd>' +
            '<dt>InstaPay</dt><dd dir="ltr">' + esc(PAY.instapay) + '</dd>' +
            '<dt>WhatsApp</dt><dd dir="ltr">' + esc(PAY.whatsapp) + '</dd></dl>' +
            '<p class="xs mut" style="margin-top:10px">' + esc(t('payment_note')) + '</p></section>' +
          (canCancel ? '<section class="card"><button class="btn danger block" type="button" data-act="cancel-order" data-order="' + o.id + '">' +
            esc(t('cancel_request')) + '</button></section>' : '') +
          (o.cancel_requested ? '<div class="note">' + ico('clock') + '<span>' + esc(t('cancel_requested')) + '</span></div>' : '') +
        '</div></div>';
  });
}

function viewAccount() {
  var u = state.user;
  return pageHead('EBAA', t('account_title'), t('account_sub')) +
    '<div class="grid k2" style="align-items:start">' +
      '<section class="card"><form id="profile-form">' +
        '<div class="field"><label for="ac-name">' + esc(t('name')) + '</label>' +
          '<input class="input" id="ac-name" name="full_name" value="' + esc(u.full_name) + '" required></div>' +
        '<div class="form-grid">' +
          '<div class="field"><label for="ac-mail">' + esc(t('email')) + '</label>' +
            '<input class="input" id="ac-mail" value="' + esc(u.email) + '" dir="ltr" disabled></div>' +
          '<div class="field"><label for="ac-phone">' + esc(t('phone')) + '</label>' +
            '<input class="input" id="ac-phone" name="phone" value="' + esc(u.phone || '') + '" dir="ltr" inputmode="tel"></div>' +
        '</div>' +
        '<div class="field"><label for="ac-biz">' + esc(t('business')) + '</label>' +
          '<input class="input" id="ac-biz" name="business" value="' + esc(u.business || '') + '"></div>' +
        '<button class="btn primary" type="submit">' + esc(t('save')) + '</button>' +
      '</form></section>' +
      '<section class="card"><div class="card-h"><h2 class="card-title">' + esc(t('language')) + '</h2></div>' +
        '<div class="chips">' +
          '<button class="chip" type="button" data-act="set-lang" data-lang="ar" aria-pressed="' + (state.lang === 'ar') + '">العربية</button>' +
          '<button class="chip" type="button" data-act="set-lang" data-lang="en" aria-pressed="' + (state.lang === 'en') + '">English</button>' +
        '</div>' +
        '<div class="divider"></div>' +
        '<button class="btn ghost block" type="button" data-act="signout">' + ico('logout') + esc(t('signout')) + '</button>' +
      '</section></div>';
}

function adminStats(orders) {
  var counts = {};
  STATUSES.forEach(function (s) { counts[s] = orders.filter(function (o) { return o.status === s; }).length; });
  return '<div class="kpis">' +
    [['new', counts.new], ['in_progress', counts.in_progress], ['ready_for_review', counts.ready_for_review], ['completed', counts.completed]]
      .map(function (k) {
        return '<button class="kpi kpi-btn" type="button" data-act="admin-goto" data-status="' + k[0] + '">' +
          '<div class="kpi-n">' + k[1] + '</div><div class="kpi-l">' + esc(t('status_' + k[0])) + '</div></button>';
      }).join('') + '</div>';
}
function adminRows(orders) {
  return '<div class="table-wrap"><table><thead><tr>' +
    ['order_no', 'client_info', 'selected_item', 'status', 'submitted', 'open_order'].map(function (k) {
      return '<th>' + esc(k === 'order_no' ? t('order_no') : k === 'client_info' ? t('client_info') :
        k === 'selected_item' ? t('selected_item') : k === 'status' ? t('status') :
        k === 'submitted' ? t('submitted') : '') + '</th>';
    }).join('') + '</tr></thead><tbody>' + orders.map(function (o) {
      var c = o.client || {};
      return '<tr><td class="num">' + esc(o.order_no) + '</td>' +
        '<td>' + esc(c.full_name || '—') + '<br><span class="xs mut">' + esc(c.business || c.email || '') + '</span></td>' +
        '<td>' + esc(L(o, 'item_name')) + (o.demo ? ' <span class="pill">' + esc(t('demo_badge')) + '</span>' : '') + '</td><td>' + statusChip(o.status) + '</td>' +
        '<td class="num small">' + esc(fmtDate(o.created_at)) + '</td>' +
        '<td><a class="btn sm ghost" href="#/admin/orders/' + o.id + '">' + esc(t('open_order')) + '</a></td></tr>';
    }).join('') + '</tbody></table></div>';
}
function ownerRow(o) {
  var c = o.client || {};
  return '<a class="list-item" href="#/admin/orders/' + o.id + '">' +
    '<div class="li-main"><div class="li-title">' + esc(L(o, 'item_name')) + '</div>' +
      '<div class="li-sub num">' + esc(o.order_no) + ' · ' + esc(c.full_name || '') + '</div></div>' +
    statusChip(o.status) + ico('back') + '</a>';
}
function ordersBlock(orders) {
  return '<div class="only-desktop">' + adminRows(orders) + '</div>' +
    '<div class="only-mobile"><div class="list">' + orders.map(ownerRow).join('') + '</div></div>';
}

function viewAdmin() {
  return dataAccess.listAllOrders().then(function (orders) {
    var recent = orders.slice(0, 5);
    var head = pageHead('EBAA', t('admin_title'), t('admin_sub'),
      '<a class="btn primary" href="#/catalog">' + ico('grid') + esc(t('nav_catalog')) + '</a>');
    if (!orders.length) {
      return head + '<div class="empty">' + ico('list') + '<h3>' + esc(t('no_orders_owner')) + '</h3>' +
        '<p>' + esc(t('no_orders_owner_sub')) + '</p>' +
        '<button class="btn ghost" type="button" data-act="seed-demo">' + esc(t('seed_demo')) + '</button></div>';
    }
    var banner = dataAccess.isDemo() ? '<div class="note" style="margin-bottom:16px">' + ico('eye') +
      '<span>' + esc(t('demo_banner')) + '</span>' +
      '<button class="btn quiet sm" type="button" data-act="clear-demo" style="margin-inline-start:auto">' +
      esc(t('clear_demo')) + '</button></div>' : '';
    return head + banner +
      adminStats(orders) +
      '<section class="card" style="margin-top:24px"><div class="card-h"><h2 class="card-title">' + esc(t('recent_orders')) + '</h2>' +
        '<a class="btn quiet sm" href="#/admin/orders">' + esc(t('view_all')) + '</a></div>' +
        (recent.length ? ordersBlock(recent) : '<div class="empty">' + ico('list') + '<h3>' + esc(t('no_orders_yet')) + '</h3></div>') +
      '</section>';
  });
}
function viewAdminOrders() {
  return dataAccess.listAllOrders().then(function (orders) {
    var filtered = state.adminStatus === 'all' ? orders : orders.filter(function (o) { return o.status === state.adminStatus; });
    var chips = '<button class="chip" type="button" data-act="admin-status" data-status="all" aria-pressed="' + (state.adminStatus === 'all') + '">' +
      esc(t('admin_all')) + ' <span class="n num">' + orders.length + '</span></button>' +
      STATUSES.map(function (s) {
        var n = orders.filter(function (o) { return o.status === s; }).length;
        return '<button class="chip" type="button" data-act="admin-status" data-status="' + s + '" aria-pressed="' + (state.adminStatus === s) + '">' +
          esc(t('status_' + s)) + ' <span class="n num">' + n + '</span></button>';
      }).join('');
    return pageHead('EBAA', t('admin_all'), t('admin_sub')) +
      '<div class="filters" style="margin-bottom:16px">' + chips + '</div>' +
      (filtered.length ? ordersBlock(filtered) : '<div class="empty">' + ico('list') + '<h3>' + esc(t('admin_none')) + '</h3></div>');
  });
}

/* ------------------------------------------------------------- comments - */
function refreshCommentBadge() {
  if (!state.user || state.user.role !== 'owner') return;
  dataAccess.listComments(200).then(function (rows) {
    var seen = LS.get('comments_seen', null);
    var n = rows.filter(function (c) { return !seen || c.created_at > seen; }).length;
    var links = document.querySelectorAll('a[href="#/admin/comments"]');
    Array.prototype.forEach.call(links, function (link) {
      var b = link.querySelector('.nav-badge');
      if (n > 0) {
        if (!b) { b = document.createElement('span'); b.className = 'nav-badge'; link.appendChild(b); }
        b.textContent = n;
      } else if (b) { b.remove(); }
    });
  }).catch(function () {});
}

function viewAdminComments() {
  return dataAccess.listComments(200).then(function (rows) {
    var seen = LS.get('comments_seen', null);
    var head = pageHead('EBAA', t('comments_title'), t('comments_sub'),
      '<a class="btn ghost" href="#/dashboard">' + ico('back') + esc(t('back_home')) + '</a>');
    LS.set('comments_seen', new Date().toISOString());
    if (!rows.length) {
      return head + '<div class="empty">' + ico('chat') + '<h3>' + esc(t('comments_none')) + '</h3></div>';
    }
    var items = rows.map(function (c) {
      var isNew = !seen || c.created_at > seen;
      return '<article class="card" style="margin-bottom:12px">' +
        '<div class="card-h" style="align-items:center;gap:8px;flex-wrap:wrap">' +
          '<h3 class="card-title" style="margin:0">' + esc(c.author_name) +
            (isNew ? ' <span class="status new" style="font-size:11px">' + esc(t('comments_new')) + '</span>' : '') +
          '</h3>' +
          '<span class="xs mut num">' + esc(fmtDate(c.created_at)) + '</span>' +
          '<button class="btn quiet sm" type="button" data-act="del-comment" data-id="' + esc(c.id) + '" ' +
            'style="margin-inline-start:auto">' + ico('x') + esc(t('comment_delete')) + '</button>' +
        '</div>' +
        '<p class="xs mut" style="margin:0 0 8px">' + esc(c.article_title || c.article_slug) + '</p>' +
        '<p style="white-space:pre-wrap;margin:0;line-height:1.8">' + esc(c.body) + '</p>' +
      '</article>';
    }).join('');
    return head + items;
  });
}

function viewNotFound() {
  return '<div class="empty" style="margin-top:40px">' + ico('search') + '<h3>' + esc(t('not_found')) + '</h3>' +
    '<p>' + esc(t('not_found_sub')) + '</p>' +
    '<a class="btn primary" href="' + (state.user ? '#/dashboard' : '#/catalog') + '">' +
    esc(state.user ? t('back_home') : t('nav_catalog')) + '</a></div>';
}

/* ------------------------------------------------------------- order done - */
function viewOrderSuccess(id) {
  return dataAccess.getOrder(id).then(function (o) {
    if (!o) return viewNotFound();
    return '<section class="card" style="max-width:620px;margin:40px auto;text-align:center">' +
      '<div class="empty" style="border:0;padding:0">' + ico('check') +
      '<h3 style="font-size:1.5rem">' + esc(t('order_ok_title')) + '</h3>' +
      '<p>' + esc(t('order_ok_sub')) + '</p></div>' +
      '<div class="divider"></div>' +
      '<dl class="kv" style="text-align:start"><dt>' + esc(t('order_no')) + '</dt><dd class="num gold">' + esc(o.order_no) + '</dd>' +
      '<dt>' + esc(t('selected_item')) + '</dt><dd>' + esc(L(o, 'item_name')) + '</dd>' +
      '<dt>' + esc(t('submitted')) + '</dt><dd>' + esc(fmtDate(o.created_at)) + '</dd>' +
      '<dt>' + esc(t('status')) + '</dt><dd>' + statusChip(o.status) + '</dd></dl>' +
      '<div class="row" style="justify-content:center;margin-top:20px">' +
      '<a class="btn primary" href="#/orders/' + o.id + '">' + esc(t('view_order')) + '</a>' +
      '<a class="btn ghost" href="#/catalog">' + esc(t('back_catalog')) + '</a></div></section>';
  });
}

/* ----------------------------------------------------------------- router - */
function parseRoute() {
  var h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
  var p = h.split('/').filter(Boolean);
  if (!p.length) return { name: state.user ? 'dashboard' : 'catalog' };
  if (p[0] === 'dashboard') return { name: 'dashboard' };
  if (p[0] === 'login') return { name: 'login' };
  if (p[0] === 'register') return { name: 'register' };
  if (p[0] === 'catalog' || p[0] === 'services' || p[0] === 'packages' || p[0] === 'pricing') {
    return p[1] ? { name: 'item', id: p[1] } : { name: 'catalog' };
  }
  if (p[0] === 'order' && p[1] === 'new' && p[2]) return { name: 'orderNew', id: p[2] };
  if (p[0] === 'order' && p[1] === 'success' && p[2]) return { name: 'orderSuccess', id: p[2] };
  if (p[0] === 'orders') return p[1] ? { name: 'orderDetail', id: p[1] } : { name: 'orders' };
  if (p[0] === 'account') return { name: 'account' };
  if (p[0] === 'forgot') return { name: 'forgot' };
  if (p[0] === 'admin') {
    if (!p[1]) return { name: 'admin' };
    if (p[1] === 'orders') return p[2] ? { name: 'adminOrder', id: p[2] } : { name: 'adminOrders' };
    if (p[1] === 'comments') return { name: 'adminComments' };
  }
  return { name: '404' };
}
function viewFor(r) {
  switch (r.name) {
    case 'login': return viewLogin();
    case 'forgot': return viewForgot();
    case 'register': return viewRegister();
    case 'dashboard': return viewDashboard();
    case 'catalog': return viewCatalog();
    case 'item': return viewItem(r.id);
    case 'orderNew': return viewOrderNew(r.id);
    case 'orderSuccess': return viewOrderSuccess(r.id);
    case 'orders': return viewOrders();
    case 'orderDetail': return viewOrderDetail(r.id);
    case 'adminOrder': return viewOrderDetail(r.id);
    case 'account': return viewAccount();
    case 'admin': return viewAdmin();
    case 'adminOrders': return viewAdminOrders();
    case 'adminComments': return viewAdminComments();
    default: return viewNotFound();
  }
}
function render() {
  state.user = dataAccess.currentUser();
  var r = parseRoute();
  state.route = r;
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === 'ar' ? 'rtl' : 'ltr';
  var pub = r.name === 'login' || r.name === 'register' || r.name === 'catalog' || r.name === 'item' || r.name === 'forgot';
  if (!state.user && !pub) { location.replace('#/login?next=' + encodeURIComponent(location.hash || '#/dashboard')); return; }
  var authPage = r.name === 'login' || r.name === 'register' || r.name === 'forgot';
  if (state.user && authPage) { location.replace('#/dashboard'); return; }
  if (r.name.indexOf('admin') === 0 && state.user.role !== 'owner') { location.replace('#/dashboard'); return; }
  Promise.resolve().then(function () { return viewFor(r); }).then(function (html) {
    var app = document.getElementById('app');
    app.innerHTML = (r.name === 'login' || r.name === 'register' || r.name === 'forgot') && !state.user ? html : layout(html);
    window.scrollTo(0, 0);
    if (r.name === 'orderNew') renderFileList();
    refreshCommentBadge();
  }).catch(function (err) {
    console.error('render failed', err);
    document.getElementById('app').innerHTML = layout('<div class="empty" style="margin-top:40px">' + ico('x') +
      '<h3>' + esc(t('load_err_title')) + '</h3><p>' + esc(t('load_err_sub')) + '</p>' +
      '<div class="row" style="gap:8px;justify-content:center;flex-wrap:wrap">' +
      '<button class="btn primary" type="button" data-act="retry">' + esc(t('retry')) + '</button>' +
      '<a class="btn ghost" href="' + (state.user ? '#/dashboard' : '#/catalog') + '">' +
      esc(state.user ? t('back_home') : t('nav_catalog')) + '</a></div></div>');
  });
}

/* ------------------------------------------------------------ attachments - */
var MAX_FILE = 10 * 1024 * 1024, MAX_TOTAL = 25 * 1024 * 1024;
function renderFileList() {
  var host = document.getElementById('file-list');
  if (!host) return;
  host.innerHTML = state.files.map(function (f, i) {
    return '<div class="file-row">' + ico('file') + '<span class="file-name">' + esc(f.name) + '</span>' +
      '<span class="xs mut num">' + fmtBytes(f.size) + '</span>' +
      '<button class="btn quiet sm" type="button" data-act="rm-file" data-i="' + i + '" aria-label="' + esc(t('remove')) + '">' +
      ico('x') + '</button></div>';
  }).join('');
}
function addFiles(list) {
  var allowed = /^(image\/|application\/pdf|application\/zip|application\/x-zip-compressed)/;
  var total = state.files.reduce(function (n, f) { return n + f.size; }, 0);
  Array.prototype.forEach.call(list, function (f) {
    if (!allowed.test(f.type) || f.size > MAX_FILE || total + f.size > MAX_TOTAL) { toast(t('file_err'), true); return; }
    total += f.size;
    state.files.push(f);
  });
  renderFileList();
}

/* ----------------------------------------------------------------- events - */
function setInvalid(form, fieldName, on) {
  var f = form.querySelector('[data-f="' + fieldName + '"]');
  if (f) f.classList.toggle('invalid', !!on);
}
function rerenderResults() {
  var box = document.getElementById('cat-results');
  if (box) box.innerHTML = catalogResults();
}
document.addEventListener('click', function (e) {
  var el = e.target.closest('[data-act]');
  if (!el) return;
  var act = el.getAttribute('data-act');
  if (act === 'lang') { state.lang = state.lang === 'ar' ? 'en' : 'ar'; localStorage.setItem('ebaa.lang', state.lang); render(); }
  else if (act === 'set-lang') { state.lang = el.getAttribute('data-lang'); localStorage.setItem('ebaa.lang', state.lang); render(); }
  else if (act === 'retry') { render(); }
  else if (act === 'del-comment') {
    var cid = el.getAttribute('data-id');
    if (!cid) return;
    el.disabled = true;
    dataAccess.deleteComment(cid).then(function () {
      toast(t('comment_deleted'));
      render();
    }).catch(function () { el.disabled = false; toast(t('login_err'), true); });
  }
  else if (act === 'signout') { dataAccess.signOut().then(function () { state.user = null; location.hash = '#/login'; render(); }); }
  else if (act === 'quick') {
    dataAccess.signIn(el.getAttribute('data-email'), 'demo-owner-only').then(function (u) {
      state.user = u; location.hash = '#/dashboard'; render();
    }).catch(function () { toast(t('login_err'), true); });
  }
  else if (act === 'cat') { state.cat = el.getAttribute('data-cat'); render(); }
  else if (act === 'admin-goto') { state.adminStatus = el.getAttribute('data-status'); location.hash = '#/admin/orders'; render(); }
  else if (act === 'advance') {
    dataAccess.setOrderStatus(el.getAttribute('data-order'), el.getAttribute('data-status'), '').then(function () {
      toast(t('saved')); render();
    }).catch(function () { toast(t('login_err'), true); });
  }
  else if (act === 'admin-status') { state.adminStatus = el.getAttribute('data-status'); render(); }
  else if (act === 'reset-filters') { state.q = ''; state.cat = 'all'; state.model = 'all'; render(); }
  else if (act === 'seed-demo') { dataAccess.seedDemo().then(function () { toast(t('demo_loaded')); render(); }); }
  else if (act === 'clear-demo') { dataAccess.clearDemo().then(function () { toast(t('demo_cleared')); render(); }); }
  else if (act === 'rm-file') { state.files.splice(Number(el.getAttribute('data-i')), 1); renderFileList(); }
  else if (act === 'cancel-order') {
    dataAccess.requestCancel(el.getAttribute('data-order')).then(function () {
      toast(t('cancel_requested')); render();
    }).catch(function () { toast(t('login_err'), true); });
  }
});
document.addEventListener('input', function (e) {
  if (e.target.id === 'cat-q') {
    state.q = e.target.value;
    clearTimeout(window.__qT);
    window.__qT = setTimeout(rerenderResults, 140);
  }
});
document.addEventListener('change', function (e) {
  if (e.target.id === 'cat-model') { state.model = e.target.value; rerenderResults(); }
  if (e.target.id === 'of-files') { addFiles(e.target.files); e.target.value = ''; }
});
document.addEventListener('submit', function (e) {
  var form = e.target;
  e.preventDefault();
  var id = form.id;

  if (id === 'forgot-form') {
    var femail = form.email.value.trim();
    setInvalid(form, 'email', !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(femail));
    if (form.querySelector('.invalid')) return;
    dataAccess.resetPassword(femail).then(function () { toast(t('forgot_sent')); })
      .catch(function (e) { toast(/rate limit/i.test(String(e && e.message)) ? t('rate_limit_msg') : t('login_err'), true); });
  }
  else if (id === 'login-form') {
    var email = form.email.value.trim(), pass = form.password.value;
    setInvalid(form, 'email', !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email));
    setInvalid(form, 'password', pass.length < 6);
    if (form.querySelector('.invalid')) return;
    dataAccess.signIn(email, pass).then(function (u) {
      state.user = u; location.hash = nextHash() || '#/dashboard'; render();
    }).catch(function () { toast(t('login_err'), true); });
  }

  else if (id === 'register-form') {
    var d = {
      full_name: form.full_name.value.trim(), email: form.email.value.trim(),
      phone: form.phone.value.trim(), business: form.business.value.trim(), password: form.password.value
    };
    setInvalid(form, 'full_name', !d.full_name);
    setInvalid(form, 'email', !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email));
    setInvalid(form, 'password', d.password.length < 6);
    if (form.querySelector('.invalid')) return;
    dataAccess.signUp(d).then(function (u) {
      state.user = u; location.hash = nextHash() || '#/dashboard'; render();
    }).catch(function (err) {
      var msg = err.message === 'email_taken' ? t('email_taken')
        : err.message === 'confirm_email' ? t('confirm_email')
        : err.message === 'rate_limit' ? t('rate_limit_msg')
        : err.message === 'signup_failed' ? t('signup_failed_msg') : t('login_err');
      toast(msg, true);
    });
  }

  else if (id === 'order-form') {
    var item = CATALOG.get(form.getAttribute('data-item'));
    var brief = form.brief.value.trim();
    var parsed = parseDateInput(form.deadline.value);
    setInvalid(form, 'brief', !brief);
    setInvalid(form, 'deadline', !parsed.ok || (!!parsed.iso && parsed.iso < todayISO()));
    if (form.querySelector('.invalid')) return;
    var dl = parsed.iso;
    var payload = {
      item_id: item.id, item_type: item.type, item_name_ar: item.name_ar, item_name_en: item.name_en,
      price_ar: item.price_ar, pricing_model: item.model, brief: brief, deadline: dl || null,
      contact_channel: form.channel.value, ad_budget: form.budget ? Number(form.budget.value) || null : null
    };
    var files = state.files.slice();
    dataAccess.createOrder(payload).then(function (order) {
      return dataAccess.uploadFiles(order.id, files).then(function () {
        state.files = [];
        toast(t('saved_order'));
        location.hash = '#/order/success/' + order.id; render();
      });
    }).catch(function (err) { console.error(err); toast(t('file_err'), true); });
  }

  else if (id === 'note-form') {
    var body = form.body.value.trim();
    if (!body) return;
    dataAccess.addOrderNote(form.getAttribute('data-order'), body).then(function () { render(); });
  }

  else if (id === 'status-form') {
    dataAccess.setOrderStatus(form.getAttribute('data-order'), form.status.value, form.note.value.trim())
      .then(function () { toast(t('saved')); render(); });
  }

  else if (id === 'profile-form') {
    dataAccess.updateProfile({
      full_name: form.full_name.value.trim(), phone: form.phone.value.trim(), business: form.business.value.trim()
    }).then(function (u) { state.user = u; toast(t('account_saved')); render(); });
  }

  else if (id === 'delivery-form') {
    dataAccess.setServiceDeliveryDays(form.getAttribute('data-item'), form.days.value)
      .then(function () { toast(t('delivery_saved')); render(); });
  }
});


/* ------------------------------------------------------ cloud backend ----- */
/* Same interface as demoStore, backed by Supabase (auth + Postgres + storage).
   If the project is paused or unreachable the app falls back to demoStore so
   the page never breaks. */
var cloud = null, cloudUser = null, deliveryMap = {}, cloudDown = false, activeStore = null;

function withTimeout(p, ms) {
  return new Promise(function (res, rej) {
    var t = setTimeout(function () { rej(new Error('timeout')); }, ms);
    Promise.resolve(p).then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
  });
}
function shapeOrder(row) {
  return {
    id: row.id, order_no: row.order_no, user_id: row.user_id,
    item_id: row.item_id, item_type: row.item_type,
    item_name_ar: row.item_name_ar, item_name_en: row.item_name_en,
    price_ar: row.price_ar, pricing_model: row.pricing_model,
    brief: row.brief, deadline: row.deadline, contact_channel: row.contact_channel,
    ad_budget: row.ad_budget, status: row.status, cancel_requested: row.cancel_requested,
    created_at: row.created_at, updated_at: row.updated_at,
    files: (row.order_files || []).map(function (f) { return { id: f.id, name: f.name, mime: f.mime, bytes: f.bytes }; }),
    notes: (row.order_notes || []).slice().sort(function (a, b) { return a.created_at.localeCompare(b.created_at); })
      .map(function (n) { return { id: n.id, author_role: n.author_role, body: n.body, at: n.created_at }; }),
    events: (row.order_events || []).slice().sort(function (a, b) { return a.created_at.localeCompare(b.created_at); })
      .map(function (e) { return { status: e.status, note: e.note, at: e.created_at }; }),
    client: row.client || null
  };
}
var ORDER_SELECT = '*, order_files(*), order_notes(*), order_events(*)';

var cloudStore = {
  listServices: function () { return Promise.resolve(CATALOG.items); },
  currentUser: function () { return cloudUser; },
  hydrate: function () {
    return cloud.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) { cloudUser = null; return null; }
      return cloud.from('profiles').select('*').eq('id', s.user.id).maybeSingle().then(function (p) {
        if (!p.data) {                       // account removed on the server: drop the stale session
          cloudUser = null;
          return cloud.auth.signOut().then(function () { return null; });
        }
        var pr = p.data;
        cloudUser = { id: s.user.id, email: s.user.email, full_name: pr.full_name || '', phone: pr.phone || '',
          business: pr.business || '', role: pr.role || 'client' };
        return cloudUser;
      });
    });
  },
  signUp: function (p) {
    return cloud.auth.signUp({ email: p.email, password: p.password,
      options: { data: { full_name: p.full_name, phone: p.phone || '', business: p.business || '' } } })
      .then(function (r) {
        if (r.error) {
          var m = String(r.error.message || '');
          if (r.error.status === 429 || /rate limit/i.test(m)) throw new Error('rate_limit');
          if (/already registered|already exists/i.test(m)) throw new Error('email_taken');
          throw new Error('signup_failed');
        }
        if (!r.data.session) throw new Error('confirm_email');
        return cloudStore.hydrate();
      });
  },
  signIn: function (email, password) {
    return cloud.auth.signInWithPassword({ email: email, password: password }).then(function (r) {
      if (r.error) throw new Error('login_err');
      return cloudStore.hydrate();
    });
  },
  signOut: function () { return cloud.auth.signOut().then(function () { cloudUser = null; }); },
  updateProfile: function (patch) {
    return cloud.from('profiles').update({ full_name: patch.full_name, phone: patch.phone, business: patch.business })
      .eq('id', cloudUser.id).then(function (r) {
        if (r.error) throw r.error;
        Object.assign(cloudUser, patch);
        return cloudUser;
      });
  },
  listMyOrders: function () {
    return cloud.from('orders').select(ORDER_SELECT).order('created_at', { ascending: false })
      .then(function (r) { if (r.error) throw r.error; return r.data.map(shapeOrder); });
  },
  listAllOrders: function () {
    var full = '*, client:profiles(full_name,email,phone,business), order_files(*), order_notes(*), order_events(*)';
    var bare = '*, order_files(*), order_notes(*), order_events(*)';
    return cloud.from('orders').select(full).order('created_at', { ascending: false })
      .then(function (r) {
        if (!r.error) return r.data;
        return cloud.from('orders').select(bare).order('created_at', { ascending: false })
          .then(function (r2) { if (r2.error) throw r2.error; return r2.data; });
      })
      .then(function (rows) { return (rows || []).map(shapeOrder); });
  },
  getOrder: function (id) {
    var full = '*, client:profiles(full_name,email,phone,business), order_files(*), order_notes(*), order_events(*)';
    var bare = '*, order_files(*), order_notes(*), order_events(*)';
    return cloud.from('orders').select(full).eq('id', id).maybeSingle()
      .then(function (r) {
        if (!r.error) return r.data;
        return cloud.from('orders').select(bare).eq('id', id).maybeSingle()
          .then(function (r2) { if (r2.error) throw r2.error; return r2.data; });
      })
      .then(function (row) { return row ? shapeOrder(row) : null; });
  },
  createOrder: function (p) {
    return cloud.rpc('make_order_no').then(function (r) {
      if (r.error) throw r.error;
      return cloud.from('orders').insert({
        order_no: r.data, user_id: cloudUser.id, item_id: p.item_id, item_type: p.item_type,
        item_name_ar: p.item_name_ar, item_name_en: p.item_name_en, price_ar: p.price_ar,
        pricing_model: p.pricing_model, brief: p.brief, deadline: p.deadline || null,
        contact_channel: p.contact_channel, ad_budget: p.ad_budget || null
      }).select().single();
    }).then(function (r) {
      if (r.error) throw r.error;
      return cloud.from('order_events').insert({ order_id: r.data.id, status: 'new', actor_id: cloudUser.id })
        .then(function () { return shapeOrder(r.data); });
    });
  },
  addOrderNote: function (orderId, body) {
    return cloud.from('order_notes').insert({
      order_id: orderId, author_id: cloudUser.id,
      author_role: cloudUser.role === 'owner' ? 'owner' : 'client', body: body
    }).then(function (r) {
      if (r.error) throw r.error;
      return cloudStore.getOrder(orderId);
    });
  },
  setOrderStatus: function (orderId, status, note) {
    return cloud.from('orders').update({ status: status }).eq('id', orderId).then(function (r) {
      if (r.error) throw r.error;
      return cloud.from('order_events').insert({ order_id: orderId, status: status, note: note || '', actor_id: cloudUser.id });
    }).then(function (r) {
      if (r.error) throw r.error;
      if (!note) return null;
      return cloud.from('order_notes').insert({ order_id: orderId, author_id: cloudUser.id, author_role: 'owner', body: note });
    }).then(function () { return cloudStore.getOrder(orderId); });
  },
  requestCancel: function (orderId) {
    return cloud.from('orders').update({ cancel_requested: true }).eq('id', orderId).then(function (r) {
      if (r.error) throw r.error;
      return cloudStore.getOrder(orderId);
    });
  },
  setServiceDeliveryDays: function (serviceId, days) {
    var v = (days == null || days === '') ? null : Number(days);
    return cloud.from('service_delivery').upsert({ service_id: serviceId, delivery_days: v, updated_at: new Date().toISOString() })
      .then(function (r) {
        if (r.error) throw r.error;
        deliveryMap[serviceId] = v;
        return v;
      });
  },
  uploadFiles: function (orderId, files) {
    if (!files || !files.length) return Promise.resolve([]);
    var out = [];
    return files.reduce(function (chain, f) {
      return chain.then(function () {
        var extM = String(f.name).match(/\.[A-Za-z0-9]{1,8}$/);
        var ext = extM ? extM[0].toLowerCase() : '';
        var key = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : (Date.now() + '-' + Math.random().toString(36).slice(2, 10));
        var path = cloudUser.id + '/' + orderId + '/' + key + ext;
        return cloud.storage.from('order-files').upload(path, f, { upsert: false }).then(function (r) {
          if (r.error) throw r.error;
          return cloud.from('order_files').insert({ order_id: orderId, user_id: cloudUser.id, path: path, name: f.name, mime: f.type, bytes: f.size });
        }).then(function (r) {
          if (r.error) throw r.error;
          out.push({ name: f.name, bytes: f.size });
        });
      });
    }, Promise.resolve()).then(function () { return out; });
  },
  getOrderFiles: function () { return Promise.resolve([]); },
  deliveryDays: function (id) { return Object.prototype.hasOwnProperty.call(deliveryMap, id) ? deliveryMap[id] : null; },
  seedDemo: function () { return Promise.reject(new Error('demo_unavailable')); },
  clearDemo: function () { return Promise.resolve(false); },
  listComments: function (limit) {
    return cloud.from('comments')
      .select('id,article_slug,article_title,author_name,body,created_at')
      .order('created_at', { ascending: false })
      .limit(limit || 200)
      .then(function (r) { if (r.error) throw r.error; return r.data || []; });
  },
  deleteComment: function (id) {
    return cloud.from('comments').delete().eq('id', id).then(function (r) {
      if (r.error) throw r.error;
      return true;
    });
  },
  resetPassword: function (email) {
    return cloud.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname }).then(function (r) {
      if (r.error) throw r.error;
      return true;
    });
  },
  isDemo: function () { return false; }
};

var dataAccess = {};
['listServices', 'currentUser', 'signUp', 'signIn', 'signOut', 'updateProfile', 'listMyOrders', 'listAllOrders',
 'getOrder', 'createOrder', 'addOrderNote', 'setOrderStatus', 'requestCancel', 'setServiceDeliveryDays',
 'uploadFiles', 'getOrderFiles', 'deliveryDays', 'seedDemo', 'clearDemo', 'isDemo',
 'listComments', 'deleteComment', 'resetPassword'].forEach(function (k) {
  dataAccess[k] = function () {
    var s = activeStore || demoStore;
    return s[k].apply(s, arguments);
  };
});

function initBackend() {
  if (!BACKEND || !window.supabase || !window.supabase.createClient) { activeStore = demoStore; return Promise.resolve(); }
  try { cloud = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey); }
  catch (e) { activeStore = demoStore; cloudDown = true; return Promise.resolve(); }
  return withTimeout(cloud.from('service_delivery').select('service_id,delivery_days').limit(300), 15000)
    .then(function (r) {
      if (r.error) throw r.error;
      (r.data || []).forEach(function (row) { deliveryMap[row.service_id] = row.delivery_days; });
      activeStore = cloudStore;
      return cloudStore.hydrate();
    })
    .catch(function () { activeStore = demoStore; cloudDown = true; });
}

/* ------------------------------------------------------------------- boot - */
function boot() {
  initBackend().then(function () {
    if (activeStore === demoStore) return seedIfEmpty();
    ['users', 'orders', 'counter', 'seeded', 'demo', 'delivery'].forEach(function (k) { LS.del(k); });
    return null;
  }).then(function () {
    state.user = dataAccess.currentUser();
    if (!location.hash) location.hash = state.user ? '#/dashboard' : '#/catalog';
    render();
    if (BACKEND && activeStore === demoStore) {   // never let local sample data pass for live data
      var banner = document.createElement('div');
      banner.setAttribute('data-demo-banner', '1');
      banner.style.cssText = 'position:sticky;top:0;z-index:9999;background:#3a2d12;color:#f2e6c9;padding:8px 14px;font-size:13px;text-align:center';
      banner.textContent = state.lang === 'ar'
        ? 'وضع تجريبي: الخادم غير متاح الآن، والبيانات المعروضة محلية وليست بيانات حسابك.'
        : 'Demo mode: the server is unreachable right now, so this is local sample data, not your account.';
      document.body.insertBefore(banner, document.body.firstChild);
    }
    window.addEventListener('hashchange', render);
  });
}
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
})();
