# Clicksy

موقع حجز طواقم تصوير المناسبات. العميل يتصفح الباقات ويحجز، وصاحب الاستوديو يدير الحجوزات من لوحة خاصة. الموقع بالعربي والإنجليزي.

الموقع المنشور: https://clicksy-v1a0.onrender.com

```
المتصفح (React)  ──/api──►  server/ (Express)  ──►  TiDB Cloud (قاعدة clicksy)
                                   └──────────►  Brevo (رموز الدخول وإشعارات الحجز)
```

## التقنيات

| الجزء | الأدوات |
|---|---|
| الواجهة | React 19 + TypeScript، Vite، React Router |
| الخادم | Node.js (22.18 أو أحدث)، Express 5 |
| قاعدة البيانات | TiDB Cloud Starter (متوافقة مع MySQL)، مكتبة mysql2، اتصال مشفّر TLS |
| الحماية | bcrypt لكلمات المرور، رمز من 6 أرقام بالبريد (HMAC)، جلسات بكوكي HttpOnly |
| البريد | Brevo (HTTPS API)، أو SMTP مثل Gmail كبديل |
| الاستضافة | Render (الخطة المجانية) |

## هيكل المشروع

```
src/                الواجهة
  App.tsx           الصفحات والروابط
  api.ts            كل طلبات الواجهة إلى الخادم
  pages/            الرئيسية، الباقات، الحجز، الدخول، لوحة العميل، لوحة الإدارة، المساعدة
  components/       الأجزاء المشتركة (القائمة، التذييل، المساعد…)
  context/          بيانات مشتركة: المستخدم، الحجوزات، الباقات، اللغة
  data/             أنواع المناسبات، فحص أخطاء البريد، شرط كلمة المرور
  i18n/messages.ts  كل نصوص الموقع بالعربي والإنجليزي
server/             الخادم
  index.js          نقطة التشغيل: يتصل بقاعدة البيانات ثم يفتح المنفذ
  app.js            كل مسارات /api
  config.js         يقرأ الإعدادات من .env أو من متغيرات Render
  db.js             الاتصال بقاعدة البيانات وإنشاء الجداول الناقصة
  auth.js           التسجيل، الدخول، رمز البريد، الجلسات، الصلاحيات
  bookings.js       الحجوزات ولوحة الإدارة
  packages.js       الباقات من قاعدة البيانات
  mailer.js         رسائل البريد
  schema.sql        تعريف الجداول الستة
  seed-packages.*   الباقات الثلاث ومميزاتها (npm run db:seed)
  team-views.*      Views للقراءة لحساب الفريق في Workbench
  setup-root.sql    (اختياري) تجهيز MySQL محلي بدل TiDB
  smoke-test.js     اختبار شامل (npm run test:db)
certs/              شهادة TiDB لاتصال MySQL Workbench
```

## قاعدة البيانات

ستة جداول في `server/schema.sql`، ينشئها الخادم تلقائيًا إذا كانت ناقصة (لا يحذف شيئًا):

| الجدول | المحتوى |
|---|---|
| `users` | الحسابات: الاسم، البريد، الجوال، بصمة كلمة المرور، الدور (`user` أو `admin`) |
| `email_codes` | رموز الدخول (محفوظة كـ HMAC، صالحة 10 دقائق) |
| `sessions` | جلسات الدخول (بصمة الرمز فقط، صالحة 7 أيام) |
| `packages` | الباقات: سعر الساعة وأقل عدد ساعات |
| `package_features` | مميزات كل باقة بالعربي والإنجليزي |
| `bookings` | الحجوزات: العميل، الباقة، التاريخ، الساعات، السعر الإجمالي، الحالة |

حساب الفريق `clicksy_team` في MySQL Workbench يقرأ من Views بدون كلمات المرور أو الرموز (`server/team-views.sql`)، ويضيف ويعدّل الحجوزات ولا يحذف. الاتصال يستخدم الشهادة `certs/tidb-ca-isrg-root-x2.pem` مع SSL "Require and Verify Identity".

## التشغيل محليًا

1. انسخوا `.env.example` باسم `.env` وعبّئوا القيم:
   - قاعدة البيانات: `DB_HOST` و`DB_PORT` و`DB_USER` و`DB_PASSWORD` من زر Connect في TiDB Cloud، و`DB_NAME=clicksy` و`DB_SSL=true`.
   - صاحب العمل: `OWNER_EMAIL` و`OWNER_PASSWORD`.
   - البريد: `BREVO_API_KEY` و`MAIL_FROM`. بدونها تُطبع الرموز في الطرفية بدل إرسالها.
2. شغّلوا:
   ```bash
   npm install
   npm run db:seed -- --yes   # مرة واحدة: الجداول والباقات
   npm run dev
   ```
3. افتحوا http://localhost:5173

لاستخدام MySQL محلي بدل TiDB: شغّلوا `server/setup-root.sql` مرة واحدة بحساب root، واتركوا `DB_SSL` فارغًا.

## الدخول والأدوار

| الدور | كيف |
|---|---|
| **صاحب العمل** | البريد وكلمة المرور من الإعدادات ← رمز من 6 أرقام بالبريد ← لوحة الإدارة `/admin` |
| **عميل** | «إنشاء حساب» ← رمز بالبريد ← لوحة العميل `/dashboard`. كلمة المرور الجديدة بلا مسافات و6 أحرف على الأقل |

الصلاحيات تُفحص في الخادم (`requireUser` و`requireOwner`)، والواجهة توجّه كل دور لصفحته فقط.

## الأوامر

| الأمر | الوظيفة |
|---|---|
| `npm run dev` | الواجهة (5173) + الخادم (4000) معًا |
| `npm run build` | فحص الأنواع وبناء الموقع في `dist/` |
| `npm start` | تشغيل الخادم مع الموقع المبني على http://localhost:4000 |
| `npm run test:db` | اختبار شامل: تسجيل، رمز، دخول، حجز، صلاحيات، لوحة الإدارة. يحذف بيانات التجربة فقط |
| `npm run db:seed` | تجربة بدون تغيير، و`-- --yes` لإضافة الباقات |
| `npm run lint` | فحص الكود |
| `node server/team-views.js` | إنشاء أو تحديث Views الفريق |

## النشر (مجاني): Render + TiDB Cloud Starter + Brevo

| | القيمة |
|---|---|
| Build Command | `npm ci --include=dev && npm run build` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Instance Type | **Free** |

متغيرات البيئة في Render (بدون `PORT`، Render يحدده بنفسه):
`NODE_ENV=production` · `DB_HOST` · `DB_PORT=4000` · `DB_USER` · `DB_PASSWORD` · `DB_NAME=clicksy` · `DB_SSL=true` ·
`OWNER_NAME` · `OWNER_EMAIL` · `OWNER_PASSWORD` · `MAIL_PROVIDER=brevo` · `BREVO_API_KEY` · `MAIL_FROM`

الأسرار (`.env`) والنسخ الاحتياطية (`backups/`) وبيانات حساب الفريق لا تُرفع إلى GitHub أبدًا (انظروا `.gitignore`).
