# عقود مقترحة، غير منفذة

| العملية | المدخل | الاستجابة والحالات |
|---|---|---|
| GET /api/catalog | لغة وهدف ونوع ومؤشر | منشور فقط، مع صفحة تالية وإصدار للفهرس |
| GET /api/content/{id} | معرّف ولغة | تفاصيل وروابط ذات صلة أو 404 لغير المتاح |
| POST /api/imports | رابط ومفتاح منع التكرار | مسودة أو تطابق أو تعذر جلب مع إدخال يدوي |
| PATCH /api/studio/content/{id} | إصدار وتغييرات | إصدار جديد أو 409 عند التعارض |
| POST /api/studio/content/{id}/publish | موافقة ناشر مخوّل | تاريخ نشر وتحديث فهرس وسجل تدقيق |
| GET /api/meeting-status | دون هوية زائر | حالة عامة ووقت انتهاء فقط، unknown عند الشك |
| POST /api/events/booking | إشعار مزوّد موقّع إن توفر | تجاهل التكرار والأحداث الأقدم ورفض غير الموثق |
| POST /api/newsletter | بريد ولغة وتفضيلات | استجابة عامة وطلب تأكيد عند الحاجة |
| POST /api/preferences | رمز محدود وتغييرات | تحديث تفضيلات أو إلغاء أو طلب إعادة إصدار |
| POST /api/submissions | عضو ونص ورابط اختياري | قيد المراجعة |

الحجز يكتمل لدى المزوّد. لا ينشئ التطبيق حجزًا ثانيًا من حدث الواجهة. تطبيق حدود المعدل والتحقق من المدخلات ورفض العمليات غير المخولة. لا روابط خاصة في فهرس المتصفح.

## ملحق التنفيذ

كل كتابة تتطلب فحص الدور في الخادم والتحقق من المدخلات والمصدر وحماية CSRF للجلسات. مفاتيح التكرار مقيدة بالفاعل والمسار ونص الطلب. ردود 401/403 للصلاحية و404 لغير المنشور و409 للتعارض و422 للحقول و429 للحد و503 لتعذر الخدمة. أرجع رمز خطأ ومعرف طلب دون تفاصيل داخلية. التصفح بمؤشر ثابت حسب الترتيب ثم id، حجم 24 وحد أقصى 50.

| العقد الإضافي | السلوك |
|---|---|
| GET /api/search/index?locale=ar | epoch وETag وحقول النشر المختصرة. لا نص سؤال على الشبكة |
| POST /api/studio/content وPOST /api/studio/content/{id}/{hide,restore} | إنشاء مسودة أو إخفاء أو استعادة نسخة كمسودة. كل تعديل لاحق يتطلب If-Match للإصدار |
| PUT /api/studio/layout/{key} وPOST /api/studio/media | تغييرات مؤرخة ومرفقات محدودة الحجم والنوع. لا ربط قبل نجاح الفحص |
| PUT أو DELETE /api/me/{saves,reactions}/{id} | استنتاج العضو من الجلسة وحدها. العملية قابلة للتكرار |
| POST /api/studio/submissions/{id}/review وPOST /api/submissions/{id}/reports | قرار المالك أو بلاغ عضو. لا نشر تلقائي |
| POST /api/newsletter/{confirm,unsubscribe} | تأكيد مقيد أو إلغاء فوري متكرر بأمان. لا تعديل عبر معاينة رابط GET |
| POST /api/events/{telegram,mail} | توثيق المصدر ومعرف الحدث قبل الإدراج. لا يُعامل النص الوارد كتعليمات تنفيذ |
| POST /api/me/{export,delete-request} | تحقق حديث وتأكيد مستقل ومسار تنزيل خاص. فصل الاشتراك عن الحساب |
| POST /api/studio/campaigns/{id}/approve | سام فقط، موافقة تربط نسخة الرسالة والشريحة. أي تعديل يبطلها |

أبقِ /api/state و/api/media و/api/news في المصدر للتوافق أثناء النقل. عند الانتقال افصل قراءة الجمهور عن بيانات الجلسة، وأوقف مسار الكتابة القديم والإرسال القديم قبل فتح البديل. لا تشغيل مزدوج.

## Member profile and avatar contracts (v6)

| Route | Method / result |
|---|---|
| /api/me | GET, verified current member only; alias, avatar_id, locale and own settings; never public email |
| /api/avatars | GET, active public-safe avatar catalog with stable IDs and labeled asset paths |
| /api/me/profile | PATCH alias / locale / avatar_id only; validate active ID and sanitized alias; member inferred from session |
| /api/me/saves/merge | POST after explicit choice; idempotently merge eligible public content; repeated merge safe |

Auth library endpoints use official pinned integration and server-side validation. First profile creation and random assignment are atomic/idempotent. Avatar manifest seeded server-side; user cannot submit arbitrary path, SVG, URL or role. Catalog retirement does not invalidate existing member references.
