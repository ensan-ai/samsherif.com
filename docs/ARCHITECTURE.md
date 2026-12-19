# قرارات البنية والأدوات

تطبيق واحد يملك واجهة الزوار وStudio ومسارات الخادم. وحدات المحتوى والهوية والبريد والحجز منفصلة بواجهات داخلية. لا يعتمد الزائر على جهاز سام أو Telegram. شغّل النسخة الخاصة أولًا مع بدائل محلية لكل اتصال خارجي.

| المجال | الاختيار الهندسي | قرار التكامل واختبار الفشل |
|---|---|---|
| الواجهة والخادم | TypeScript strict وReact و[vinext](https://github.com/cloudflare/vinext) وVite على Workers | الاحتفاظ بمكوّنات النموذج وتقليل إعادة الكتابة. فحص ملف القفل والتوافق قبل ترقية أي حزمة. اختبر SSR لرابط ريل وواجهات D1 وR2 وإعادة التحميل. عند فشل التوافق وثّق الخطأ واعزل المكوّن المتأثر قبل بحث تغيير الإطار |
| البيانات | D1 وSQL معلّم المعاملات، ترحيلات Wrangler مرقمة للأمام | طبقة مستودعات صغيرة. [دفعات D1](https://developers.cloudflare.com/d1/worker-api/d1-database/) للكتابة الذرية. لا اتصال شبكي داخل دفعة |
| الملفات | R2 خاص مع مسارات وسيطة تتحقق من النشر والحقوق | مفاتيح محتوى غير قابلة للاستبدال، دعم Range للفيديو، poster سريع، روابط مؤقتة للمحمي. قياس حجم الفيديو قبل النقل |
| التحقق | [Zod](https://github.com/colinhacks/zod) للعقود و[Better Auth](https://github.com/better-auth/better-auth) مع Google أولًا | تجربة محلية لعزل جداول المكتبة وتوافق D1 قبل تثبيت الإصدار. ربط بريد الدخول السحري بعد تفعيل الإرسال فقط، واختبار فصل الجلسات |
| الواجهة | CSS logical properties وIntl و[Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog) عند نقص الإتاحة في النافذة الحالية | أبقِ الحركة الحالية، تجنب إدخال مكتبة حركة ثانية. استعمل focus trap واختبر ESC والرجوع والاتجاهين |
| البحث | [MiniSearch](https://github.com/lucaong/minisearch) في المتصفح | فهرس صغير لكل لغة عند الطلب. لا LLM أو اتصال بمزوّد إجابات. لا تُرسل نص الأسئلة للتحليلات |
| الاستيراد | HTMLRewriter للبيانات الوصفية و[fast-xml-parser](https://github.com/NaturalIntelligence/fast-xml-parser) لخلاصات RSS وAtom | ارفض DTD والكيانات والتضمينات. اقتصر على مصادر عامة معتمدة. إدخال يدوي عند الفشل |
| التشغيل | Cron Trigger مجمّع ومهام مؤجّرة في D1. Telegram Bot API عبر موصل مسودات | يبدأ المعالج باستئجار مهمة مستحقة لفترة محددة. بعد انتهاء المهلة يعيد الفحص بمفتاحها. 3 محاولات بعد 1 و5 و30 دقيقة ثم مراجعة يدوية. استثنِ الإرسال مجهول النتيجة |
| الحجز | [Cal.com](https://cal.com/pricing) فردي مضمن مع Google Calendar وMeet | اختبر الخطة الفعلية والتوقيت والحقول. لا تفترض API أو webhooks مدفوعة. بديل رابط المزوّد ثم تواصل مباشر. راجع BOOKING |
| البريد | [Resend](https://resend.com/pricing) مرشح للإرسال بعد اختبار النطاق والحصة، مساران للمعاملات والتسويق | D1 مصدر الموافقات. راجع حدود جهات الاتصال وقواعد البث والفصل عن رسائل الدخول. لا ترسل حملة عبر مسار المعاملات لتجاوز الحصة. اختبر SPF وDKIM وDMARC والاستقبال والارتداد قبل التفعيل |
| الجودة | [Vitest](https://vitest.dev/) وWrangler محلي و[Playwright](https://playwright.dev/) مع axe-core وGitHub Actions | اختبار عقود وخدمات، D1 محلي، مسارات متصفح وإتاحة. فشل أي فحص إلزامي يمنع دمج المهمة |

احتفظ بمدير الحزم ونسخ الاعتمادات المقفلة في المصدر بعد الفحص، وسجل إصدار Node ومدير الحزم وتاريخ توافق Worker. عند إضافة مكتبة دوّن النسخة والرخصة والتبعيات والتحذيرات وحجم الحزمة. راجع تراخيص الشعارات والخطوط والصور بصورة مستقلة. لا تنسخ أصول مواقع الإلهام.

## مسار البيانات وحدود التكلفة

- قراءة عامة من النسخة المنشورة فقط، HTML قابل للفهرسة ثم تنقل تفاعلي. اجعل المعاينة وStudio والملفات الشخصية خاصة مع no-store. افصل بيئات local وpreview وproduction وقواعدها وحسابات الخدمات.
- بعد النشر يرتفع رقم الكتالوج ذريًا. يعيد العميل التحقق عند فتح البحث واستعادة التبويب وتغير الإصدار. امنع تقديم فهرس قديم عند فشل فحص الحداثة. لا يمكن سحب نسخة سبق تنزيلها. لا تضع أسرارًا في الفهرس أصلًا.
- ميزانية بدء مستهدفة صفر رسوم شهرية إضافية ضمن الحصص، وتجديد الدومين منفصل. لا تفعيل لخدمة بفوترة استخدام تلقائية قبل مراجعة الضوابط. احسب الحمل اليومي من الزيارات × طلبات الخادم، وقراءات D1 الفعلية في نتائج الاستعلام، وحجم R2 وعملياته، والمشتركين الفريدين وحجم كل فئة بريدية.
- مثال تخطيط عند 1000 زيارة × 4 طلبات ديناميكية و4 مصادر كل ساعة ينتج 4000 طلب زوار و96 عملية جلب مصادر قبل تكاليف الوظائف الأخرى. مثال 300 مشترك يومي يعني 9000 رسالة خلال 30 يومًا. افحص الخطة التسويقية منفصلة عند التفعيل. لا تعد بأن هذا الحجم مجاني.
- سجّل الحصص الفعلية وتاريخ القياس في STATE عند الربط. عند 70% نبّه المالك، وعند 90% خفّض تكرار الجلب وعلّق الحملات الجديدة وأبقِ الإلغاء والدخول أولوية. لا ترقيات تلقائية.
- مراجع القياس [Workers](https://developers.cloudflare.com/workers/platform/limits/) و[D1](https://developers.cloudflare.com/d1/platform/pricing/) و[R2](https://developers.cloudflare.com/r2/pricing/) و[Meet](https://developers.google.com/workspace/meet/api/guides/limits). افحص التوافق والحصص من الحساب الفعلي قبل الإطلاق.

## Approved v6 boundaries

See SYSTEM-TREE for the source-to-target module map, MASTER-PLAN for execution order, and INTEGRATIONS for actual activation gates. Public contact is samsherif.media@outlook.com until hello@samsherif.com passes mailbox and authenticated reply tests. Keep Google auth identities independent from public contact. Public avatar WebP assets and catalog are static; persisted member avatar ID is validated server-side. The private app mock must remain disabled on public deployment.
