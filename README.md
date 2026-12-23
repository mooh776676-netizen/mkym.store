# MKYM store

متجر عربي RTL يعمل مباشرة كـ static site باستخدام Vanilla HTML/CSS/ES Modules وSupabase.

## التشغيل
افتح المشروع عبر VS Code Live Server. عند عدم توفر بيانات Supabase تظهر بيانات تجريبية تلقائياً.

## Supabase
1. افتح SQL Editor وشغّل [sql/upgrade_v3.sql](./sql/upgrade_v3.sql).
2. أنشئ حساب المالك من Authentication ثم نفّذ:
   ```sql
   insert into public.user_roles(user_id, role) values ('OWNER_UID_HERE','admin');
   ```
3. مفتاح النشر موجود في `js/config.js`، ولا يوضع أي مفتاح سري في الواجهة. الأسعار الجملة محفوظة في `product_costs` ولا تظهر للزوار.

## الذكاء الاصطناعي
ضع `AI_API_KEY` كمتغير سري في Cloudflare Pages، ثم غيّر `CHAT_API_CONFIG.enabled` إلى `true` في `js/config.js`. نقطة الاتصال موجودة في `functions/api/chat.js`.

## النشر المجاني
ارفع المشروع إلى GitHub، ثم أنشئ Cloudflare Pages من المستودع، واترك أمر البناء فارغاً ومجلد الإخراج `/`.
