/* The portal is one static page in two languages; the document title and the
   description follow ?lang= so an English visit never reads an Arabic tab. */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search).get('lang');
  var en = q ? q === 'en' : (document.documentElement.lang || 'ar').indexOf('en') === 0;
  var d = document.querySelector('meta[name=description]');
  if (en) {
    document.title = 'EBAA Client Portal | Engineer Belal Ayman Ahmed';
    if (d) d.setAttribute('content', 'The EBAA client portal: browse the packages and services with their prices, order your service, upload your files, and follow the work step by step.');
  } else {
    document.title = 'لوحة عملاء EBAA | المهندس بلال أيمن أحمد';
    if (d) d.setAttribute('content', 'لوحة عملاء EBAA: تصفح الباقات والخدمات بأسعارها، اطلب خدمتك، ارفع ملفاتك، وتابع حالة العمل خطوة بخطوة.');
  }
})();
