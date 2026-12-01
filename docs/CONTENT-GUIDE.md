# دليل إدارة المحتوى (بدون لمس الكود)

كل التعديلات بتتم في ملفات `data/*.json` ومجلد `assets/`. من الموبايل: افتح الملف في GitHub، اضغط علامة القلم، عدّل، ثم Commit changes. بعد الحفظ بدقيقة الموقع يتحدث.
**انتبه:** كل عنصر في القائمة يتفصل عن اللي بعده بفاصلة `,` وآخر عنصر من غير فاصلة. أي غلطة فاصلة بتخلي الصفحة فاضية، والتحقق متاح بتشغيل `node scripts/validate.mjs`.

## 1) إضافة صورة
ارفعها على GitHub (Add file > Upload files) جوه المجلد المناسب، مثلًا `assets/certificates/cybersecurity/` أو `assets/projects/`. الأفضل تحويلها WebP وعرضها حوالي 1200px. بعدها اكتب مسارها في الملف، مثلًا `"image": "assets/certificates/cybersecurity/ceh.webp"`.

## 2) إضافة شهادة (`data/certificates.json`)
أضف جوه القوس `[ ]` (أي حقل تسيبه فاضي عادي، بس `id` و`title` لازم):
```json
{"id":"ceh","title":"اسم الشهادة","issuer":"الجهة","date":"2025-03","category":"Cybersecurity","credentialId":"","credentialUrl":"https://...","image":"assets/certificates/cybersecurity/ceh.webp","description":"","skills":["OSINT"],"featured":true}
```
التصنيفات والفلتر بيظهروا تلقائيًا من قيمة `category`. `featured:true` بتظهرها أولًا. لو فوق 24 شهادة بيظهر زر "عرض المزيد".

## 3) إضافة مشروع (`data/projects.json`)
```json
{"id":"p1","title":"اسم المشروع","slug":"project-one","category":"Research","shortDescription":"سطر واحد","fullDescription":"","thumbnail":"assets/projects/p1.webp","technologies":["Linux"],"year":"2025","featured":true}
```
`slug` لازم يكون إنجليزي بدون مسافات ومش متكرر. المشاريع المميزة بتظهر في الرئيسية.

## 4) إضافة دراسة حالة (Case Study)
جوه نفس المشروع أضف `caseStudy` وكل مرحلة اختيارية:
`"caseStudy":{"problem":"","research":"","strategy":"","planning":"","execution":"","technology":"","result":"","lessons":""}`

## 5) حساب سوشيال جديد (`data/social-links.json`)
```json
{"id":"medium","platform":"Medium","url":"https://medium.com/@name","username":"@name","category":"Content","type":"professional","icon":"M"}
```
`type` إما `professional` أو `personal`. `featured:true` بتظهره في الرئيسية والفوتر. أي `category` جديدة بتظهر كقسم لوحدها.

## 6) تغيير النبذة، البريد، الهاتف، الشعار (`data/profile.json`)
- النبذة: `bio.short` / `official` / `medium` / `long`، وفي كل واحدة `en` و`ar`.
- البريد والهاتف والواتساب: جوه `contact.professional` و`contact.personal`.
- الشعار (Tagline): `tagline.en` و`tagline.ar`، كل واحد من جزئين (سطر أول وسطر تاني).
- خبرات ومسيرة: `experience` و`journey` (قائمة عناصر `{"title","period","text"}`)، وهما مخفيين وهما فاضيين.

## 7) إضافة خدمة (`data/services.json`)
`{"id":"x","title":{"en":"Title","ar":"العنوان"},"text":{"en":"Description","ar":"الوصف"}}`

## 8) المهارات (`data/skills.json`) واللغة
أضف مهارة جوه `items` بصيغة `{"en":"..","ar":".."}`. أي نص ناقص عربي بيظهر بالإنجليزي. نصوص الواجهة (الأزرار والعناوين) في `data/i18n.json`.
## 9) المقالات والأبحاث (`content/articles/`)
كل مقال ملف Markdown واحد لكل لغة: `<slug>.ar.md` و/أو `<slug>.en.md` في مجلد `content/articles/`. الـ`slug` إنجليزي بدون مسافات وبيدخل في رابط المقال: `/articles/<slug>/`. مش محتاج تلمس أي كود ولا `data/articles.json`، الصفحة بتتبني لوحدها وقت النشر.

أول سطور الملف (بين `---`) هي بيانات المقال، وبعدها النص العادي:
```markdown
---
title: عنوان المقال
summary: سطر أو سطرين يظهروا في قائمة المقالات
date: 2026-12-01
lang: ar
tags: [التسويق الرقمي, الإعلانات الممولة]
cover: assets/articles/my-cover.webp
platforms: [LinkedIn|https://www.linkedin.com/posts/..., Facebook|https://www.facebook.com/...]
draft: false
---
## عنوان فرعي
نص عادي. **عريض**، *مائل*، [رابط](https://example.com)، `كود`.
- نقطة أولى
- نقطة تانية
> اقتباس
```
- `date` بصيغة `YYYY-MM-DD` وهو اللي بيرتب المقالات (الأحدث فوق).
- `tags` بتظهر كوسوم تحت العنوان.
- `cover` اختياري: صورة 16:9 تظهر أعلى المقال وفي القائمة.
- `platforms` اختياري: بيضيف سطر "نُشر أيضًا على" مع روابط البوستات على السوشيال.
- `draft: true` معناها المقال مش هيتنشر ومش هيظهر في القائمة ولا في الـsitemap، لحد ما تخليها `false`.
- لو كتبت نسخة عربية وإنجليزية بنفس الـ`slug`، المقال بيظهر بلغة الزائر وبيكون فيه زر للتبديل للنسخة التانية.
- إضافة مقال من الموبايل: GitHub > `content/articles` > Add file > Create new file > اكتب الاسم `my-article.ar.md` > الصق القالب > Commit changes. بعد ما النشر يخلص، المقال يبقى على `/articles/my-article/`.
- رابط المقال `/articles/<slug>/` ثابت وبيدخل في كل بوستات السوشيال، فبلاش تغيّر الـ`slug` بعد النشر لأنه بيكسر كل الروابط اللي اتنشرت. لو محتاج تعدّل عنوان المقال عدّل `title` بس.
- صفحة المقال بتولّد لوحدها بيانات المشاركة (Open Graph) وبيانات Article لمحركات البحث، وفيها بلوك الكاتب وأزرار مشاركة (واتساب، فيسبوك، X، لينكدإن، تليجرام، ونسخ الرابط).


## Certificate verification barcodes

A certificate record can carry a `credentialUrl`. When it does, `scripts/build-certs.mjs`
renders a QR of that exact URL into `data/cert-qr.json` at build time, and the
certifications page shows it: scannable on the card, and as a clickable, labelled link in
the certificate view next to the verify button. A record without `credentialUrl` gets no
barcode at all - never a code that leads nowhere. `scripts/validate.mjs` rejects a
`credentialUrl` that is not https.
