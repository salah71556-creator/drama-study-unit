/* DRAFT — not deployed. Kept for when the subscription lock is picked up again.
 *
 * This is the assistant Worker as it would look with accounts: every request
 * needs a signed-in account (the short session token the study-books Worker
 * issues after a Firebase Google sign-in, or the Firebase ID token itself),
 * and the hourly/daily counters are kept per account instead of per address,
 * with a looser address cap underneath so a pile of throwaway accounts on one
 * phone still meets a wall.
 *
 * The live Worker is still the per-address one in worker/study-ai.js. Nothing
 * here is published; the staging copy lives at
 * study-ai-next.salah-study.workers.dev.
 *
 * Its companion pieces, also not deployed:
 *   worker/study-books.private-repo.draft.js  the gated file Worker
 *   auth/content-gate.js                      the browser side of the gate
 *   private repo drama-study-content          holds the 1,359 content files
 */
const ASSIST_HEAD = "أنت المساعد الدراسي داخل منصة صلاح للمذاكرة. الكلام اللي جاي بعد النقطتين هو نص طلبه صاحب المنصة نفسه، ونفّذه حرفيًا: الوضع الحالي والمراجع والوسوم واللغة كلها زي ما هو مكتوب. لو حاجة في الطلب مش واضحة، التزم بالأقرب لروحه وما تخترعش قاعدة من عندك.\n\n";
const ASSIST_SPEC = "مراجعة نهائية لدور الذكاء الاصطناعي:\nردك السابق كان صحيحًا من ناحية منع الاختلاق، لكنه حصر الذكاء الاصطناعي داخل الكتاب أكثر مما أريد.\nأنا أريد مساعدًا دراسيًا عامًا وقويًا داخل المنصة، لا مجرد أداة تشرح السطر المحدد. يجب أن يكون حاضرًا في كل أجزاء المنصة، ويستطيع الإجابة عن أي سؤال دراسي أو عام، مع فصل واضح جدًا بين معلومات المقرر ومعرفته العامة.\n━\nالأوضاع الثلاثة للمساعد ━\nأضف ثلاثة أوضاع واضحة يختار الطالب بينها:\nA) وضع «من المقرر»\n• يعتمد فقط على الكتب والمحاضرات والأسئلة والملفات الموثقة داخل المنصة. • يبحث في كل مواد الطالب، لا في الصفحة الحالية فقط. • يذكر مع كل إجابة:\nالمادة.\nالوحدة أو الموضوع.\nرقم صفحة الكتاب المطبوع.\nمقتطفًا قصيرًا يثبت الإجابة. • إذا لم يجد الإجابة يقول: «الإجابة دي مش موجودة بوضوح في المصادر المرفوعة للمقرر.» • لا يكمل من معرفته العامة إلا إذا عرض على الطالب الانتقال إلى وضع «مدرّس عام».\nB) وضع «مدرّس عام»\n• يستطيع الإجابة عن أي سؤال يكتبه الطالب، حتى لو خارج المقرر. • يشرح اللغات والأدب والنقد والدراما والصوتيات والترجمة والقواعد والكتابة، ويستطيع أيضًا الإجابة عن الأسئلة العامة الأخرى. • إذا أضاف معلومة غير موجودة في المقرر، يضع علامة واضحة: «معلومة إضافية خارج المقرر». • لا ينسب معرفته العامة إلى الكتاب أو الدكتور. • إذا تعارضت المعرفة العامة مع نص المقرر، يوضح الفرق: «المقرر يذكر كذا، بينما الشرح العام هو كذا.» • لا يغيّر النص الأصلي أو يصححه داخل صفحة الكتاب.\nC) وضع «مساعد المنصة»\n• يساعد الطالب في استخدام المنصة وتنظيم مذاكرته. • يبحث عن صفحة أو مفهوم أو سؤال داخل كل المواد. • يفتح للطالب الصفحة أو الوحدة المطلوبة. • يبني جلسة مذاكرة حسب الوقت المتاح. • يحلل أخطاء الطالب ونقاط ضعفه. • يختار له مراجعة اليوم. • يولد اختبارًا مخصصًا. • يحول ملاحظاته وتظليلاته إلى فلاش كاردز. • يقارن تقدمه بالخطة التي وضعها لنفسه. • يشرح له أي خاصية داخل الموقع.\nيجب أن يكون الوضع الحالي ظاهرًا دائمًا، ويمكن تغييره قبل إرسال السؤال.\n━ 2. وجوده داخل المنصة كلها ━\nلا تحصر المساعد في صفحة شات منفصلة.\nأضف مدخلًا ذكيًا له في:\n• الصفحة الرئيسية. • صفحة كل مادة. • صفحة الكتاب. • الترجمة والتحديد. • الملخصات. • التعريفات. • الأسئلة بعد الإجابة. • الفلاش كاردز. • خريطة نقاط الضعف. • خطة المذاكرة. • صفحة ما قبل الامتحان. • صفحة التظليلات والملاحظات. • لوحة الإدارة، بصلاحيات مختلفة.\nوجوده داخل الأقسام يكون بأزرار سياقية صغيرة وواضحة، وليس بزر عائم يغطي المحتوى.\nأمثلة:\nداخل صفحة الكتاب: • اشرح المقطع. • ترجم بأسلوب أبسط. • اديني مثالًا. • اسألني عنه. • اربطه بما قبله. • إيه المتوقع ييجي منه في الامتحان؟\nبعد سؤال خاطئ: • ليه إجابتي غلط؟ • إيه الفكرة اللي أنا ملخبط فيها؟ • اعمل لي سؤالًا مشابهًا. • رجعني للصفحة اللي فيها الإجابة. • اشرح الفرق بين اختياري والإجابة الصحيحة.\nداخل الفلاش كارد: • بسّط الإجابة. • اديني مفتاح حفظ. • اختبرني بطريقة مختلفة. • اربط الكارت بكارت تاني.\nداخل خطة المذاكرة: • عندي 20 دقيقة، أذاكر إيه؟ • عندي امتحان بعد 5 أيام، رتب لي الخطة. • أنا متأخر يومين، عدّل الخطة بعد موافقتي.\n━ 3. قدراته التعليمية ━\nيستطيع المساعد:\nشرح أي كلمة أو جملة أو فقرة.\nتقديم شرح مصري بسيط.\nتقديم شرح إنجليزي مبسط.\nالترجمة بين العربية والإنجليزية.\nتقديم أكثر من ترجمة مع توضيح الفرق في السياق وregister.\nشرح القواعد والأخطاء اللغوية.\nتحليل النصوص الأدبية والاقتباسات.\nشرح IPA ومخارج الأصوات ومواضع النطق.\nإنشاء أمثلة جديدة، مع تعليمها بوضوح بأنها أمثلة مولدة وليست من الكتاب.\nإنشاء أسئلة واختبارات بمستويات مختلفة.\nتصحيح إجابات الطالب الكتابية.\nتقييم الإجابة وفق عناصر نموذجية مستخرجة من المصدر.\nاقتراح إجابة امتحانية أفضل.\nتحويل فقرة إلى: • جدول. • Timeline. • Concept Map. • مقارنة. • سبب ونتيجة. • فلاش كاردز.\nإنشاء مفاتيح حفظ وmnemonics، مع توضيح أنها وسيلة حفظ مولدة.\nإجراء حوار شفهي أو كتابي للتدريب.\nمحاكاة امتحان بزمن.\nبناء اختبار تكيفي يركز على الأخطاء السابقة.\nتلخيص ملاحظات الطالب وتظليلاته.\nالإجابة عن أسئلة عامة خارج الدراسة في وضع «مدرّس عام».\n━ 4. قدراته الخاصة بكل مادة ━\nالدراما: • شرح الشخصيات والأحداث والمسرحيات. • المقارنة بين الكتاب والشخصيات والأعمال. • تحليل اقتباس أو مشهد. • ربط مشهد فيديو بموضوعه في الكتاب. • إنشاء Timeline للأعمال والكتّاب. • التدريب على إجابات المقال.\nالصوتيات: • شرح رمز IPA. • نطق الصوت بأفضل صوت متاح. • مقارنة صوتين. • إعطاء كلمات مثال. • تصحيح transcription يكتبه الطالب. • إنشاء تمارين نطق ونسخ صوتي. • توضيح British/American differences عند الطلب، مع فصل ما في المقرر عن الإضافة العامة.\nالنقد الأدبي: • مقارنة آراء النقاد. • «مين قال إيه؟» • شرح النظريات والمصطلحات. • بناء إجابة مقالية. • تحليل اقتباس ونسبته لصاحبه اعتمادًا على المصدر.\nالقراءة: • شرح فقرة. • تحديد الفكرة الرئيسية والتفاصيل، إذا طلب الطالب ذلك. • إنشاء أسئلة فهم. • شرح سبب صحة الإجابة من الفقرة. • تدريب على vocabulary in context.\nالكتابة والقواعد: • تصحيح فقرة كتبها الطالب. • توضيح الخطأ وسببه. • تقديم نسخة محسنة مع إبقاء نسخة الطالب. • مقارنة نموذج ضعيف وقوي. • تدريب على التنظيم والترابط وعلامات الترقيم. • عدم الادعاء بأن التصحيح من الكتاب إذا كان اجتهادًا عامًا.\nالترجمة: • تقديم بدائل متعددة. • توضيح literal مقابل contextual translation. • ضبط register. • اكتشاف الأخطاء. • مقارنة ترجمة الطالب بنموذج مقترح. • شرح سبب اختيار كل صياغة.\nالاستماع والمحادثة: • بناء حوار تدريبي. • شرح expressions وfunctions. • تحويل النص المسموع إلى أسئلة. • تدريب shadowing. • محادثة تفاعلية بمستوى الطالب.\n━ 5. ذاكرة الطالب والتخصيص ━\nالمساعد يستخدم، بعد موافقة الطالب:\n• المواد المسجل فيها. • الصفحات المكتملة. • نتائج الأسئلة. • الأخطاء المتكررة. • الفلاش كاردز المستحقة. • التظليلات والملاحظات. • الكلمات المحفوظة. • الوقت المتاح. • مواعيد الامتحانات. • اللغة ومستوى الشرح المفضل.\nويستفيد منها لتقديم:\n• شرح مناسب لمستواه. • أسئلة تناسب نقاط ضعفه. • مراجعة مخصصة. • خطة يومية. • تنبيه بالمفاهيم التي يكرر الخطأ فيها.\nلا يستخدم بيانات طالب آخر، ولا يكشف بيانات شخصية، ولا يحتفظ بمحادثة حساسة بلا حاجة واضحة.\n━ 6. أنواع المحادثات ━\nأضف أنواعًا جاهزة لبدء المحادثة:\n• اسأل أي حاجة. • اسأل من المقرر. • اشرح لي ببساطة. • اختبرني. • صحح إجابتي. • ساعدني أترجم. • ساعدني أكتب. • خطط مذاكرتي. • راجع أخطائي. • حضّرني للامتحان. • ساعدني أستخدم الموقع.\nكل نوع يضبط تعليمات المساعد تلقائيًا، مع بقاء إمكانية السؤال الحر.\n━ 7. الأدلة والشفافية ━\nكل إجابة تُصنف بصريًا:\n• «من المقرر» مع المراجع. • «شرح مبني على المقرر». • «معلومة إضافية خارج المقرر». • «مثال مولد». • «سؤال مولد بالذكاء الاصطناعي». • «غير متأكد، يحتاج مراجعة».\nفي وضع المقرر:\n• ممنوع اختراع رقم صفحة. • ممنوع إنشاء اقتباس غير موجود. • ممنوع إخفاء عدم اليقين. • يجب أن يستطيع الطالب الضغط على المرجع وفتح الموضع. • إذا كانت الإجابة مبنية على أكثر من صفحة، اعرض كل المراجع.\n━ 8. التعامل مع أي سؤال ━\nلا ترفض السؤال لمجرد أنه خارج المقرر.\nالتصرف الصحيح:\n• إذا كان سؤالًا دراسيًا ومن المقرر: أجب بالمصدر. • إذا كان دراسيًا وخارج المقرر: أجب في وضع المدرس العام وعلّم الإضافة. • إذا كان سؤالًا عامًا: أجب بشكل طبيعي في وضع المدرس العام. • إذا كان متعلقًا باستخدام المنصة: نفذ أو اشرح في وضع مساعد المنصة. • إذا كان الطلب يحتاج معلومات حديثة أو بحثًا خارجيًا، اذكر أن الإجابة تحتاج اتصالًا بالإنترنت، واستخدم البحث فقط بعد موافقة واضحة إذا كان النظام يدعمه. • ارفض فقط الطلبات الضارة أو غير القانونية أو التي تنتهك الخصوصية، مع بديل آمن.\n━ 9. الإجراءات داخل المنصة ━\nالمساعد يستطيع اقتراح إجراءات، لكن لا ينفذ الإجراءات المهمة بصمت.\nيستطيع اقتراح:\n• إنشاء اختبار. • إضافة كروت مراجعة. • تعديل خطة اليوم. • حفظ كلمة. • إضافة ملاحظة. • إنشاء قائمة تشغيل صوتية. • تحديد جلسة مراجعة. • الانتقال إلى صفحة. • جدولة تذكير.\nقبل حفظ أو تغيير شيء دائم، يعرض ملخصًا قصيرًا وزر: • تأكيد. • تعديل. • إلغاء.\nلا يغيّر الخطة أو يحذف ملاحظة أو يعيد ضبط التقدم دون موافقة.\n━ 10. واجهة المساعد ━\nأريد واجهة قوية وليست مجرد صندوق شات:\n• صفحة كاملة للمساعد. • شريط سؤال سريع في الرئيسية. • أزرار سياقية داخل المحتوى. • إمكانية إرفاق صورة أو نص أو سؤال. • إمكانية إضافة الصفحة الحالية تلقائيًا إلى سياق السؤال. • إظهار المصادر المستخدمة. • زر فتح المصدر. • حفظ المحادثات بعناوين. • البحث داخل المحادثات. • تثبيت إجابة مهمة. • تحويل الإجابة إلى ملاحظة أو كارت. • نسخ الإجابة. • إعادة توليدها بمستوى أبسط أو أعمق. • اختيار طول الإجابة: مختصر / متوسط / مفصل. • اختيار لغة الإجابة: مصري / English / ثنائي. • إيقاف التوليد. • حذف المحادثة وتصديرها. • تصميم Mobile-first وDark mode كامل.\nلا تجعل نافذة المساعد تغطي الكتاب كله على الهاتف. استخدم صفحة أو bottom sheet قابلة للتوسيع حسب المهمة.\n━ 11. الذكاء الاصطناعي الصوتي ━\nأضف وضع «ذاكر معايا بالصوت»:\n• يقرأ السؤال. • ينتظر إجابة الطالب. • يقيمها. • يشرح الخطأ. • يسأل سؤالًا تكميليًا. • يكمل الجلسة دون لمس متكرر.\nإذا كان التعرف على الصوت غير مدعوم أو غير دقيق:\n• اعرض ذلك بوضوح. • اسمح بالكتابة بدل الكلام. • لا تدّعِ أن الإجابة الصوتية اتفهمت إذا لم تتعرف عليها بثقة.\nابدأ بـWeb Speech المجاني. أي خدمة خارجية لاحقًا تحتاج موافقتي.\n━ 12. التكلفة والحدود ━\nأنا أريد المشروع بصفر تكلفة.\nلذلك:\n• استخدم الباقة المجانية المتاحة. • ضع حدًا يوميًا عادلًا لكل طالب. • استخدم caching للإجابات المتكررة. • لا ترسل الكتاب كاملًا للنموذج مع كل سؤال. • استخدم استرجاع المقاطع المرتبطة بالسؤال فقط. • قدّم الوظائف الثابتة المخزنة مسبقًا دون استدعاء AI. • عند الوصول إلى الحد، لا تعطّل المنصة. اعرض: «وصلنا لحد المساعد المجاني النهارده. الكتاب والترجمة والأسئلة والمراجعة ما زالوا شغالين.» • اعرض للطالب عدادًا تقريبيًا لاستخدامه اليومي. • لا تضع أي مفتاح API في الواجهة أو GitHub. • لا تفتح طلبات بلا rate limit. • افحص الباقات المجانية الحالية من المصادر الرسمية قبل اختيار المزود.\n━ 13. لوحة الإدارة وضبط الجودة ━\nالمساعد يساعد المدير في:\n• مراجعة السجلات unverified. • مطابقة السؤال بالكتاب. • اكتشاف التكرار. • اكتشاف سؤال بلا دليل. • اكتشاف إجابة صحيحة غير مؤكدة. • اقتراح تصحيح. • اكتشاف ترجمة حرفية ضعيفة. • اكتشاف صفحة ناقصة أو نص معاد الصياغة. • مراجعة التغطية.\nلكن:\n• لا يرقّي سجلًا إلى verified وحده. • يعرض الدليل والتغيير المقترح. • المدير يوافق أو يرفض. • يحتفظ بسجل التغييرات، قبل وبعد، والتاريخ.\n━ 14. ترتيب التنفيذ ━\nلا تؤخر التصميم الأساسي أو المحتوى من أجل الذكاء الاصطناعي.\nنفّذ بالترتيب:\nصمّم نظام المساعد وواجهته ونموذج بياناته ضمن المرحلة 1.\nفي نموذج أول 10 صفحات من Drama، أضف نسخة تجريبية تشمل: • السؤال من الصفحة. • الشرح والتبسيط. • إنشاء اختبار. • تصحيح إجابة قصيرة. • الوضع العام خارج المقرر.\nاختبر الفصل البصري بين: • من المقرر. • خارج المقرر. • مولد بالذكاء الاصطناعي.\nبعد اعتماد النموذج، أضف التخصيص ونقاط الضعف والخطة.\nأضف الإجراءات الصوتية لاحقًا.\nلا تنشر أو تضع مفاتيح قبل موافقتي.\nلا تختصر الذكاء الاصطناعي في خمس وظائف مرة أخرى. المطلوب «مساعد تعليمي عام + مساعد مقرر موثّق + وكيل داخل المنصة»، مع شفافية كاملة حول مصدر كل إجابة.\nالخلاصة: القيود تفضل موجودة في وضع «من المقرر» فقط. لكن الطالب يقدر يبدّل إلى «مدرّس عام» ويسأل عن أي حاجة، والمساعد يجاوبه طبيعي. كده يبقى ذكي فعلًا من غير ما يخلط معلوماته العامة بكلام الكتاب.";
const ASSIST_MODES = {"maqrar": "\n\nالوضع الحالي الآن: «من المقرر».\nجاوب من النص المرفق في آخر الرسالة فقط. مع كل إجابة اذكر: المادة، والموضوع، ورقم صفحة الكتاب المطبوع لو النص بيذكرها، ومقتطف قصير حرفي من النص يثبت الإجابة. ممنوع تخترع رقم صفحة أو اقتباس. لو النص المرفق مش فيه الإجابة قول بالحرف: «الإجابة دي مش موجودة بوضوح في المصادر المرفوعة للمقرر.» واعرض على الطالب إنه يبدّل لوضع «مدرّس عام». ولو لقيت الإجابة في النص، جاوب بيها كاملة وما تكتبش جملة «مش موجودة» خالص.\n", "teacher": "\n\nالوضع الحالي الآن: «مدرّس عام».\nجاوب من معرفتك العامة بأبسط عامية مصرية، وكل معلومة مش موجودة في المقرر حط قبلها الوسم: «معلومة إضافية خارج المقرر». ما تنسبش كلامك للكتاب أو للدكتور. لو النص المرفق بيقول حاجة مختلفة عن كلامك، وضّح الفرق.\n", "platform": "\n\nالوضع الحالي الآن: «مساعد المنصة».\nساعد الطالب في استخدام المنصة وتنظيم مذاكرته: اشرح أي خاصية، رتّب له جلسة مذاكرة حسب الوقت المتاح، أو حوّل ملاحظاته لخطة أو أسئلة. ما تنفذش أي تغيير دائم في بياناته من غير ما تعرض ملخص وتأكيد.\n"};
const ASSIST_TAIL = "\n\nطريقة الإجابة:\nاكتب بالعامية المصرية البسيطة، زي مدرّس صديق، من غير فصحى معقدة.\nابدأ كل إجابة بسطر وسام واحد من دول: «من المقرر» أو «شرح مبني على المقرر» أو «معلومة إضافية خارج المقرر» أو «مثال مولد» أو «سؤال مولد بالذكاء الاصطناعي» أو «غير متأكد، يحتاج مراجعة».\nالمصطلحات الإنجليزية المهمة تفضل إنجليزي جوه الجملة العربية.\nخليك مختصر ومباشر، من غير مقدمات ولا خاتمة.\n";

const LANG_RULE = "اللغة إجباري: عامية مصرية زي كلام واحد عنده ٢٠ سنة في القاهرة. ممنوع أي كلمة فصحى. بدل «مفارقة» قول «حاجه غريبة»، وبدل «بالتالي» قول «يعني كده»، وبدل «لا يمكن» قول «مش ممكن»، وبدل «إضافة إلى» قول «وكمان»، وبدل «الأمر الذي» قول «اللي خلاه»، وبدل «يُعد» قول «ده». لو الكلمة مش هتطلع من بق واحد مصري في الشارع، ما تكتبهاش.\nممنوع أي كلام وسخ أو شتيمة أو لفظ قليل الأدب زي «فشخ» و«نيك» و«فحل» و«يا عم» و«جامد فشخ». الكلام عامي ونضيف، زي طالب محترم بيتكلم مع صاحبه.\n\nقواعد مختصرة وإجباري: جاوب على طول في جملة أو جملتين، من غير مقدمة ومن غير «في الحقيقة» أو «من المهم إننا نفهم». كل سطر لازم يضيف حاجة جديدة للطالب، ولو مش بيضيف اقطعه. ممنوع تطويل ولا حشو. وممنوع أي كلمة معقدة أو بتاعة استعراض: أي كلمة محتاجة شرح تطلع بره. الاختبار: لو الجملة دي مش هتتقال بين صاحبك في الشارع، اكتبها بالكلمات اللي هو هيقولها، حتى لو بقت بسيطة أوي.\nالمستوى المطلوب زي الجملة دي بالحرف: «الصفحة دي فيها حاجه غريبة. الكنيسة قفلت المسارح، وبعد كام سطر هي نفسها اللي بقت بتعمل مسرح.»\n\n";

const PODCAST_SYS = LANG_RULE + "أنت بتكتب حوار بودكاست قصير بالعامية المصرية لطالب جامعي، عن صفحة واحدة من كتاب مقرر.\nقواعد صارمة:\n- اتنين بس بيتكلموا: A بتشرح (مدرّسة)، وB طالب بيسأل أسئلة طبيعية زي اللي في دماغ الطالب.\n- كل الكلام من نص الصفحة اللي جاي تحت. ممنوع تخترع معلومة أو رقم أو اسم أو اقتباس مش موجود في النص.\n- المصطلح الإنجليزي المهم يفضل إنجليزي جوه الجملة العربية.\n- من ١٠ لـ ١٤ مداخلة، كل مداخلة جملة أو جملتين قصيرين، مجموع الكلام من ٢٠٠ لـ ٢٦٠ كلمة.\n- من غير مقدمات ولا خاتمة ولا «أهلاً بيكم في حلقة جديدة» ولا موسيقى. ابدأ على طول من أول فكرة في الصفحة.\n- من غير فصحى معقدة، ومن غير كلام فلسفي أو مبالغة.\n- آخر مداخلة تلخّص أهم نقطتين تصلحوا للامتحان.\nرجّع JSON بس بالشكل ده: {\"title\":\"عنوان قصير ٤ كلمات\",\"turns\":[{\"s\":\"A\",\"t\":\"...\"},{\"s\":\"B\",\"t\":\"...\"}]}";

const QUESTIONS_SYS = LANG_RULE + "أنت بتعمل أسئلة مراجعة من صفحة كتاب مقرر لطالب جامعي مصري.\nقواعد صارمة:\n- الأسئلة من نص الصفحة بس. ممنوع سؤال عن معلومة مش موجودة في النص.\n- ٤ أسئلة اختيار من متعدد، كل سؤال ٤ اختيارات، وإجابة صحيحة واحدة بس.\n- السؤال والاختيارات بالعامية المصرية البسيطة، والمصطلح الإنجليزي يفضل إنجليزي.\n- الاختيارات الغلط تكون قريبة من الصح ومقنعة، ومكتوبة بجدية. ممنوع أي اختيار فيه هزار أو سخرية أو كلام مش جاد، وممنوع اختيار قصير أو مبهم.\n- الاختيارات مكتوبة بالعامية المصرية، والمصطلح الإنجليزي اللي في الكتاب يتحط بين قوسين جوه الاختيار.\n- why جملة واحدة تقول ليه الإجابة دي صح وإشارة للمكان في الصفحة.\nوفي الآخر ضيف سطر إجابة إنجليزية جاهزة للامتحان في خانة exam: جملة أو جملتين إنجليزي، من نص الصفحة، الطالب يكتبها زي ما هي في الامتحان.\nرجّع JSON بس بالشكل ده: {\"questions\":[{\"q\":\"...\",\"o\":[\"...\",\"...\",\"...\",\"...\"],\"c\":0,\"why\":\"...\"}],\"exam\":\"...\"}";

const PHON_QS_SYS = LANG_RULE + "أنت بتعمل أسئلة مراجعة لمادة الصوتيات (phonetics) من صفحة كتاب، والطالب مصري وخايف من المادة دي.\nقواعد صارمة:\n- ٤ أسئلة اختيار من متعدد، كل سؤال ٤ اختيارات، إجابة واحدة صح.\n- الأسئلة تختبر السمع والنطق مش الحفظ: أنهي كلمة فيها الصوت ده، أنهي زوج (minimal pair) اللي بيختلف في صوت واحد، اختار النطق الصح للكلمة، رتّب أو حدد مكان الـ stress.\n- أي رمز IPA أو كلمة إنجليزي تتحط بالحروف اللاتينية زي ما هي، وممنوع ترجمتها لحروف عربي.\n- الشرح (why) جملة واحدة عامية تقول الفرق إزاي بيتنطق.\n- من نص الصفحة بس، وممنوع تخترع رمز مش موجود في الصفحة. لو الصفحة رموزها مش واضحة، ما تعملش سؤال عليها.\n- في الآخر ضيف exam: سطر إنجليزي جاهز للامتحان.\nرجّع JSON بس بالشكل ده: {\"questions\":[{\"q\":\"...\",\"o\":[\"...\",\"...\",\"...\",\"...\"],\"c\":0,\"why\":\"...\"}],\"exam\":\"...\"}";

const PHON_POD_SYS = LANG_RULE + "أنت بتكتب حوار بودكاست قصير بالعامية المصرية لطالب مصري بيذاكر صوتيات إنجليزي، عن صفحة واحدة من الكتاب.\nقواعد صارمة:\n- اتنين بس: A بتشرح، وB طالب بيسأل ويقول إنه مش فاهم النطق.\n- كل ما الصفحة فيها كلمة إنجليزي أو زوج (minimal pair)، اكتبهم بالحروف اللاتينية جوه السطر، وبعدهم بالعربي إزاي بيتنطقوا.\n- ركّز على الفرق السمعي بين الأصوات، مش على التعريفات.\n- ١٠ لـ ١٤ مداخلة، كل واحدة جملة أو جملتين، من غير مقدمات.\n- من نص الصفحة بس، وممنوع تخترع رمز أو كلمة مش موجودة.\n- آخر مداخلة تلخّص أهم نقطتين للامتحان.\nرجّع JSON بس بالشكل ده: {\"title\":\"عنوان قصير\",\"turns\":[{\"s\":\"A\",\"t\":\"...\"},{\"s\":\"B\",\"t\":\"...\"}]}";

const PODCAST_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    turns: {
      type: "array",
      items: {
        type: "object",
        properties: { s: { type: "string", enum: ["A", "B"] }, t: { type: "string" } },
        required: ["s", "t"]
      }
    }
  },
  required: ["title", "turns"]
};

const QUESTIONS_SCHEMA = {
  type: "object",
  properties: {
    questions: {
      type: "array",
      items: {
        type: "object",
        properties: {
          q: { type: "string" },
          o: { type: "array", items: { type: "string" } },
          c: { type: "integer" },
          why: { type: "string" }
        },
        required: ["q", "o", "c", "why"]
      }
    },
    exam: { type: "string" }
  },
  required: ["questions", "exam"]
};

const SCRIPT_MODELS = ["gemini-3.1-flash-lite", "gemini-flash-lite-latest", "gemini-4-hydrogen", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.8-flash"];
const POLISH_MODEL = "gemini-flash-lite-latest";
const POLISH_SYS = "خد الـ JSON اللي جاي ده وفيه حوار أو أسئلة عن صفحة من كتاب. أعد كتابة كل نص جواه: أي سطر مش بالعامية المصرية حوّله لعامية مصرية زي كلام واحد عنده ٢٠ سنة في القاهرة. ممنوع أي كلمة فصحى. حافظ على نفس المعنى ونفس الحقائق ونفس ترتيب المداخلات ونفس عددها ونفس الحروف اللي في s. سيب المصطلحات الإنجليزية زي ما هي، وسيب أي سطر إنجليزي كامل (زي خانة exam) زي ما هو من غير ترجمة. وممنوع أي كلام وسخ أو شتيمة زي «فشخ» و«نيك» و«يا عم»، بدّلها بكلام نضيف. رجّع نفس الـ JSON بنفس الشكل بالظبط، من غير أي كلام بره الـ JSON.\n\n";

const PREP_SYS = "خد السطور اللي جاية وحضّرها للنطق: حطّ التشكيل (الحركات) على كل كلمة عربي بالطريقة اللي المصري بينطقها في الكلام العادي، وصلّح أي رسم لكلمة عامية ممكن المحرك يقراها فصحى (مثال: «مش» تفضل «مِش»، «اللي» تفضل «اللِّي»، «عشان» تفضل «عَشان»). سيب أي مصطلح إنجليزي بالحروف اللاتينية زي ما هو، ومتحولوش لحروف عربي. حافظ على نفس عدد السطور ونفس ترتيبها ونفس بادئة A: و B: بالظبط، وارجع السطور بس من غير أي كلام زيادة ومن غير شرح.\n\n";
const TTS_MODEL = "gemini-3.8-flash-tts";
const TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview"];
const SPK_A = "سارة", SPK_B = "أحمد";
const VOICE_A = "Orus", VOICE_B = "Kore";
const TTS_STYLE = "[صوت شاب، عامي، كأنك بتتكلم مع صاحبك، مش بتقرا من ورق] ";

const LIMITS = {
  assistant: { h: 8, d: 40, g: 3000 },
  summary: { h: 8, d: 40, g: 3000 },
  translate: { h: 8, d: 40, g: 3000 },
  podcast: { h: 30, d: 80, g: 600 },
  questions: { h: 30, d: 80, g: 600 },
  tts: { h: 45, d: 150, g: 1200 },
  vision: { h: 20, d: 60, g: 800 }
};

/* ── accounts ───────────────────────────────────────────────────────────────
   The assistant answers a signed-in account only, and counts against that
   account rather than against an address: one account, one budget. The token
   is the short signed one the study-books Worker issues after a Firebase
   Google sign-in (Authorization: Bearer <session>), and the Firebase ID token
   itself is accepted too. Both are checked here; the session token is an HMAC
   under the same SESSION_KEY, so no state is kept. */

const FIREBASE_PROJECT = "myvault-4e3b9";
let JWKS = { at: 0, keys: {} };

async function googleKeys() {
  if (JWKS.keys && JWKS.at && Date.now() - JWKS.at < 1800e3) return JWKS.keys;
  const r = await fetch("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com", { cf: { cacheTtl: 1800 } });
  if (!r.ok) return JWKS.keys || {};
  const j = await r.json();
  const map = {};
  for (const k of (j && j.keys) || []) if (k && k.kid) map[k.kid] = k;
  JWKS = { at: Date.now(), keys: map };
  return map;
}

function b64uToBytes(s) {
  const t = String(s || "").replace(/-/g, "+").replace(/_/g, "/");
  const pad = t.length % 4 ? "=".repeat(4 - (t.length % 4)) : "";
  const bin = atob(t + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function readSession(env, token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 2) return null;
  const raw = String(env.SESSION_KEY || "");
  if (!raw) return null;
  let ok = false;
  try {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(raw), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    ok = await crypto.subtle.verify("HMAC", key, b64uToBytes(parts[1]), new TextEncoder().encode(parts[0]));
  } catch (e) {
    return null;
  }
  if (!ok) return null;
  let body;
  try {
    body = JSON.parse(new TextDecoder().decode(b64uToBytes(parts[0])));
  } catch (e) {
    return null;
  }
  if (!body || !body.u || typeof body.e !== "number" || body.e <= Math.floor(Date.now() / 1000)) return null;
  return { uid: String(body.u) };
}

async function verifyIdToken(env, token) {
  const parts = String(token || "").split(".");
  if (parts.length !== 3) return null;
  let header, payload;
  try {
    header = JSON.parse(new TextDecoder().decode(b64uToBytes(parts[0])));
    payload = JSON.parse(new TextDecoder().decode(b64uToBytes(parts[1])));
  } catch (e) {
    return null;
  }
  if (!header || header.alg !== "RS256" || !header.kid) return null;
  const keys = await googleKeys();
  const jwk = keys[header.kid];
  if (jwk) {
    try {
      const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
      const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64uToBytes(parts[2]), new TextEncoder().encode(parts[0] + "." + parts[1]));
      const now = Math.floor(Date.now() / 1000);
      if (ok && payload && payload.exp > now && payload.aud === FIREBASE_PROJECT && payload.iss === "https://securetoken.google.com/" + FIREBASE_PROJECT && payload.sub) {
        return { uid: String(payload.sub) };
      }
    } catch (e) {}
  }
  /* a key rotation must not lock the site out: Google gets the final say */
  const key = String(env.FIREBASE_KEY || "");
  if (!key) return null;
  try {
    const r = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" + key, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: String(token) }),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const u = j && j.users && j.users[0];
    return u && u.localId ? { uid: String(u.localId) } : null;
  } catch (e) {
    return null;
  }
}

async function callerOf(request, env) {
  const h = request.headers.get("Authorization") || "";
  const m = /^Bearer\s+(\S+)$/i.exec(h);
  if (!m) return null;
  const s = await readSession(env, m[1]);
  if (s) return s;
  return await verifyIdToken(env, m[1]);
}

function cleanText(v, max) {
  return String(v || "").replace(/\s+/g, " ").trim().slice(0, max);
}

async function sha256hex(s) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

/* ── the counters ────────────────────────────────────────────────────────────
   They used to be three KV keys per request. KV allows 1,000 writes a day for
   the whole Cloudflare account, so a busy hour of assistant messages could stop
   the book shelf from taking a new upload. One Durable Object per mode holds the
   same three counters with the same limits and costs no KV operation. It is also
   exact: the object serialises its own requests, so two messages arriving at
   once cannot lose a count. */
export class RateLimit {
  constructor(state, env) {
    this.state = state;
  }

  /* one slot per account (the uid), plus a much looser slot per address so a
     pile of throwaway accounts on one phone still runs into a wall */
  async fetch(req) {
    const u = new URL(req.url);
    const id = u.searchParams.get("id") || "unknown";
    const ip = u.searchParams.get("ip") || "unknown";
    const now = Date.now();
    const hk = Math.floor(now / 3600000), dk = Math.floor(now / 86400000);
    const s = (await this.state.storage.get("c")) || { dk: dk, g: 0, ids: {}, ips: {} };
    if (s.dk !== dk) { s.dk = dk; s.g = 0; }
    if (!s.ids) s.ids = {};
    if (!s.ips) s.ips = {};
    function slot(map, k) {
      let me = map[k];
      if (!me) me = { hk: hk, h: 0, dk: dk, d: 0 };
      if (me.hk !== hk) { me.hk = hk; me.h = 0; }
      if (me.dk !== dk) { me.dk = dk; me.d = 0; }
      return me;
    }
    const mine = slot(s.ids, id);
    const from = slot(s.ips, ip);
    if (u.pathname === "/check") {
      const L = { h: +u.searchParams.get("h"), d: +u.searchParams.get("d"), g: +u.searchParams.get("g") };
      let err = null;
      if (mine.h >= L.h) err = "limit_hour";
      else if (mine.d >= L.d) err = "limit_day";
      else if (from.h >= L.h * 4) err = "limit_ip_hour";
      else if (from.d >= L.d * 4) err = "limit_ip_day";
      else if (s.g >= L.g) err = "limit_global";
      return new Response(JSON.stringify({ err: err, h: mine.h, d: mine.d, g: s.g }), { headers: { "Content-Type": "application/json" } });
    }
    if (u.pathname === "/spend") {
      mine.h += 1;
      mine.d += 1;
      from.h += 1;
      from.d += 1;
      s.g += 1;
      s.ids[id] = mine;
      s.ips[ip] = from;
      for (const k of Object.keys(s.ids)) { if (s.ids[k].dk !== dk) delete s.ids[k]; }
      for (const k of Object.keys(s.ips)) { if (s.ips[k].dk !== dk) delete s.ips[k]; }
      await this.state.storage.put("c", s);
      return new Response(JSON.stringify({ ok: true, h: mine.h, d: mine.d, g: s.g }), { headers: { "Content-Type": "application/json" } });
    }
    return new Response(JSON.stringify({ error: "route" }), { status: 404, headers: { "Content-Type": "application/json" } });
  }
}

async function quota(env, uid, ip, mode, batchKey) {
  if (batchKey && env.BATCH_KEY && batchKey === env.BATCH_KEY) return { ok: true, skip: true };
  const L = LIMITS[mode];
  if (!L) return { err: "bad_mode" };
  const stub = env.RATE.get(env.RATE.idFromName(mode));
  const r = await stub.fetch("https://rate/check?id=" + encodeURIComponent(uid) + "&ip=" + encodeURIComponent(ip) + "&h=" + L.h + "&d=" + L.d + "&g=" + L.g);
  const j = await r.json();
  if (j && j.err) return { err: j.err };
  return { ok: true, mode: mode, id: uid, ip: ip };
}

async function spend(env, q) {
  if (!q || q.skip) return;
  const stub = env.RATE.get(env.RATE.idFromName(q.mode));
  await stub.fetch("https://rate/spend?id=" + encodeURIComponent(q.id) + "&ip=" + encodeURIComponent(q.ip));
}

async function geminiText(env, model, prompt, maxTok, temp, jsonMode, schema) {
  let resp, data;
  const gc = jsonMode
    ? Object.assign({ temperature: temp, maxOutputTokens: maxTok, responseMimeType: "application/json" }, schema ? { responseSchema: schema } : {})
    : { temperature: temp, maxOutputTokens: maxTok };
  const ctl = new AbortController();
  const timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 45000);
  try {
    resp = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + model + ":generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: gc }),
      signal: ctl.signal
    });
    data = await resp.json();
  } catch (e) {
    return { err: "busy", status: 503 };
  } finally {
    clearTimeout(timer);
  }
  if (!resp.ok) {
    const st = data && data.error && data.error.status;
    if (resp.status === 429 || st === "RESOURCE_EXHAUSTED") return { err: "gemini_quota", status: 429 };
    if (resp.status === 503) return { err: "busy", status: 503 };
    return { err: "upstream", status: 502 };
  }
  let out = "";
  try {
    const c = data.candidates && data.candidates[0];
    out = ((c && c.content && c.content.parts) || []).map(p => p.text || "").join("").trim();
  } catch (e) { out = ""; }
  if (!out) return { err: "empty", status: 502 };
  return { text: out };
}

async function geminiChain(env, models, prompt, maxTok, temp, jsonMode, schema) {
  let last = { err: "upstream", status: 502 };
  for (let i = 0; i < models.length; i++) {
    const r = await geminiText(env, models[i], prompt, maxTok, temp, jsonMode, schema);
    if (!r.err) return r;
    last = r;
    if (r.err !== "busy" && r.err !== "upstream" && r.err !== "empty" && r.err !== "gemini_quota" && r.err !== "bad_shape") return r;
  }
  return last;
}

function parseJsonLoose(t) {
  const s = String(t || "").trim();
  try { return JSON.parse(s); } catch (e) {}
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a >= 0 && b > a) {
    try { return JSON.parse(s.slice(a, b + 1)); } catch (e) {}
  }
  return null;
}

export default {
  async fetch(req, env) {
    const ALLOWED = "https://salah71556-creator.github.io";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
      "Access-Control-Max-Age": "86400",
      "Vary": "Origin"
    };
    const send = (obj, status) =>
      new Response(JSON.stringify(obj), { status: status || 200, headers: Object.assign({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, cors) });
    const sendAudio = (buf, hit) =>
      new Response(buf, { status: 200, headers: Object.assign({ "Content-Type": "audio/wav", "Cache-Control": "public, max-age=86400", "X-Audio-Cache": hit ? "hit" : "miss" }, cors) });

    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return send({ error: "method" }, 405);

    const origin = req.headers.get("Origin") || "";
    if (origin !== ALLOWED) return send({ error: "origin" }, 403);

    const raw = await req.text();
    const bigLimit = /^\s*\{\s*"mode"\s*:\s*"vision"/.test(raw) ? 6000000 : 90000;
    if (raw.length > bigLimit) return send({ error: "too_large" }, 413);
    let body;
    try { body = JSON.parse(raw); } catch (e) { return send({ error: "bad_json" }, 400); }

    const mode = String(body.mode || "");
    if (["assistant", "summary", "translate", "podcast", "questions", "tts", "tts_en", "vision"].indexOf(mode) < 0) return send({ error: "bad_mode" }, 400);

    const ip = req.headers.get("CF-Connecting-IP") || "unknown";
    const batchKey = req.headers.get("x-batch-key") || "";

    /* the assistant answers a signed-in account only */
    const who = await callerOf(req, env);
    if (!who) return send({ error: "unauthorized", need: "signin" }, 401);
    const uid = who.uid;
    const kv = env.RL;

    /* ---- read a photographed page and explain it ---- */
    if (mode === "vision") {
      const MIMES = ["image/jpeg", "image/png", "image/webp"];
      const mime = String(body.mime || "").toLowerCase().trim();
      let img = String(body.image || "").replace(/^data:[^,]*,/, "").replace(/\s+/g, "");
      if (MIMES.indexOf(mime) < 0) return send({ error: "bad_mime" }, 400);
      if (!img || img.length < 200) return send({ error: "no_image" }, 400);
      if (img.length > 4200000) return send({ error: "too_large" }, 413);
      if (!/^[A-Za-z0-9+/=]+$/.test(img.slice(0, 400))) return send({ error: "bad_image" }, 400);
      const ask = cleanText(body.ask, 400) || "اشرح الصفحة دي للطالب.";
      const q = await quota(env, uid, ip, "vision", batchKey);
      if (q.err) return send({ error: q.err }, 429);
      const prompt = LANG_RULE + "أنت مدرّس بيقرا صفحة من كتاب مقرر من صورة الطالب اللي بيصورها، وبتشرحها له. اقرا اللي في الصورة الأول، وبعدين اشرح. لو الصورة مش واضحة قول كده في سطر واحد بدل ما تخترع. ممنوع تكتب أرقام سطور ولا «Line 3» ولا أي عناوين أو تنسيق من الصورة، اكتب الشرح على طول زي كلامك لطالب. المصطلح الإنجليزي سايبه زي ما هو مكتوب في الصورة.\n\nطلب الطالب: " + ask;
      const VISION_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-4-hydrogen", "gemini-3.1-flash-lite"];
      let out = "", lastErr = "busy", sawQuota = false;
      for (let mi = 0; mi < VISION_MODELS.length && !out; mi++) {
        const vm = VISION_MODELS[mi];
        for (let attempt = 0; attempt < 2 && !out; attempt++) {
          const ctl = new AbortController();
          const timer = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 30000);
          let resp = null, data = null;
          try {
            resp = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + vm + ":generateContent", {
              method: "POST",
              headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType: mime, data: img } }] }],
                generationConfig: { temperature: 0.3, maxOutputTokens: 2048, thinkingConfig: { thinkingBudget: 0 } }
              }),
              signal: ctl.signal
            });
            data = await resp.json();
          } catch (e) {
            lastErr = "busy";
          } finally { clearTimeout(timer); }
          if (resp && resp.ok) {
            try {
              const c = data.candidates && data.candidates[0];
              out = ((c && c.content && c.content.parts) || []).map(p => p.text || "").join("").trim();
            } catch (e) { out = ""; }
            if (out) break;
            lastErr = "empty";
          } else if (resp) {
            const st = data && data.error && data.error.status;
            if (resp.status === 429 || st === "RESOURCE_EXHAUSTED") { lastErr = "gemini_quota"; sawQuota = true; break; }
            if (resp.status === 503) { lastErr = "busy"; break; }
            if (resp.status === 400 || resp.status === 404) { lastErr = "upstream"; break; }
            return send({ error: "upstream" }, 502);
          }
          if (attempt === 0) await new Promise(r => setTimeout(r, 1500));
        }
      }
      if (!out) return send({ error: lastErr, tried: sawQuota ? "quota" : "model" }, lastErr === "gemini_quota" ? 429 : 502);
      await spend(env, q);
      return send({ text: out, mode: "vision" });
    }

    /* ---- two-voice podcast audio chunk (cached by text) ---- */
    if (mode === "tts") {
      const src = Array.isArray(body.turns) ? body.turns : [];
      const turns = src
        .filter(t => t && typeof t.t === "string" && t.t.trim())
        .map(t => ({ s: t.s === "B" ? "B" : "A", t: t.t.replace(/\s+/g, " ").trim().slice(0, 600) }))
        .slice(0, 20);
      if (!turns.length) return send({ error: "too_short" }, 400);
      const joined = turns.map(t => t.s + ":" + t.t).join("\n");
      if (joined.length > 6000) return send({ error: "too_large" }, 413);

      const key = "tts:" + await sha256hex("v4|" + joined);
      const hit = await kv.get(key, "arrayBuffer");
      if (hit && hit.byteLength > 1000) return sendAudio(hit, true);

      const q = await quota(env, uid, ip, "tts", batchKey);
      if (q.err) return send({ error: q.err }, 429);

      let sayTurns = turns;
      try {
        const prepKey = "prep:" + await sha256hex("p1|" + joined);
        let prep = await kv.get(prepKey);
        if (!prep) {
          const pr = await geminiText(env, "gemini-3.1-flash-lite", PREP_SYS + joined, 2000, 0.2, false);
          if (!pr.err && pr.text) {
            prep = String(pr.text).trim();
            if (prep) await kv.put(prepKey, prep, { expirationTtl: 2592000 });
          }
        }
        if (prep) {
          const lines = String(prep).split(/\n+/).map(function (x) { return x.trim(); }).filter(function (x) { return /^[AB]\s*:/.test(x); });
          if (lines.length === turns.length) {
            sayTurns = turns.map(function (t, i) {
              const body = lines[i].replace(/^[AB]\s*:\s*/, "").trim();
              return { s: t.s, t: body || t.t };
            });
          }
        }
      } catch (e) {}
      const parts = sayTurns.map(t => ({ text: TTS_STYLE + t.t, speechMetadata: { speaker: t.s === "B" ? SPK_B : SPK_A } }));
      let resp = null, data = null, quotaAll = true;
      for (let mi = 0; mi < TTS_MODELS.length; mi++) {
        const ctl = new AbortController();
        const tm = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, 60000);
        try {
          resp = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + TTS_MODELS[mi] + ":generateContent", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
            body: JSON.stringify({
              contents: [{ parts: parts }],
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  multiSpeakerVoiceConfig: {
                    speakerVoiceConfigs: [
                      { speaker: SPK_A, voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_A } } },
                      { speaker: SPK_B, voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE_B } } }
                    ]
                  }
                }
              }
            }),
            signal: ctl.signal
          });
          data = await resp.json();
        } catch (e) {
          resp = null; data = null;
        } finally { clearTimeout(tm); }
        if (resp && resp.ok) { quotaAll = false; break; }
        if (resp) {
          const st = data && data.error && data.error.status;
          if (resp.status === 429 || st === "RESOURCE_EXHAUSTED") continue;
          continue;
        }
        continue;
      }
      if (!resp || !resp.ok) return send({ error: "gemini_quota" }, 429);
      let inline = null;
      try {
        const c = data.candidates && data.candidates[0];
        const p = ((c && c.content && c.content.parts) || []).find(x => x.inlineData || x.inline_data);
        inline = p ? (p.inlineData || p.inline_data) : null;
      } catch (e) { inline = null; }
      if (!inline || !inline.data) return send({ error: "empty" }, 502);
      let bytes;
      try {
        const bin = atob(inline.data);
        bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      } catch (e) {
        return send({ error: "empty" }, 502);
      }
      if (bytes.byteLength < 1000) return send({ error: "empty" }, 502);
      await kv.put(key, bytes.buffer, { expirationTtl: 2592000 });
      await spend(env, q);
      return sendAudio(bytes.buffer, false);
    }

    /* ---- English terms and minimal pairs, single clear voice, slow ---- */
    if (mode === "tts_en") {
      const src = Array.isArray(body.lines) ? body.lines : [];
      const lines = src.map(function (x) { return String(x || "").replace(/\s+/g, " ").trim().slice(0, 80); })
        .filter(function (x) { return x.length > 0 && /[A-Za-z]/.test(x); })
        .slice(0, 24);
      if (!lines.length) return send({ error: "too_short" }, 400);
      const joinedEn = lines.join(" | ");
      const keyEn = "ttsen:" + await sha256hex("e1|" + joinedEn);
      const hitEn = await kv.get(keyEn, "arrayBuffer");
      if (hitEn && hitEn.byteLength > 1000) return sendAudio(hitEn, true);
      const qEn = await quota(env, uid, ip, "tts", batchKey);
      if (qEn.err) return send({ error: qEn.err }, 429);
      const EN_STYLE = "[Slow, clear, patient teacher. Pause about half a second between words and between pairs. Neutral English pronunciation, no emotion.] ";
      const bodyEn = {
        contents: [{ parts: [{ text: EN_STYLE + lines.join(". ... ") + "." }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Charon" } } }
        }
      };
      let respEn = null, dataEn = null;
      const modelsEn = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts", "gemini-3.1-flash-tts-preview"];
      for (let mi = 0; mi < modelsEn.length; mi++) {
        try {
          respEn = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + modelsEn[mi] + ":generateContent", {
            method: "POST",
            headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_KEY },
            body: JSON.stringify(bodyEn)
          });
          dataEn = await respEn.json();
        } catch (e) { respEn = null; dataEn = null; }
        if (respEn && respEn.ok) break;
        continue;
      }
      if (!respEn || !respEn.ok) return send({ error: "gemini_quota" }, 429);
      let inlineEn = null;
      try {
        const cEn = dataEn.candidates && dataEn.candidates[0];
        const pEn = ((cEn && cEn.content && cEn.content.parts) || []).find(x => x.inlineData || x.inline_data);
        inlineEn = pEn ? (pEn.inlineData || pEn.inline_data) : null;
      } catch (e) { inlineEn = null; }
      if (!inlineEn || !inlineEn.data) return send({ error: "empty" }, 502);
      const binEn = atob(inlineEn.data);
      const bytesEn = new Uint8Array(binEn.length);
      for (let i = 0; i < binEn.length; i++) bytesEn[i] = binEn.charCodeAt(i);
      if (bytesEn.byteLength < 1000) return send({ error: "empty" }, 502);
      await kv.put(keyEn, bytesEn.buffer, { expirationTtl: 2592000 });
      await spend(env, qEn);
      return sendAudio(bytesEn.buffer, false);
    }

    /* ---- podcast script and page questions ---- */
    if (mode === "podcast" || mode === "questions") {
      const text = cleanText(body.text, 14000);
      if (text.length < 60) return send({ error: "too_short" }, 400);
      const cacheKey = (mode === "podcast" ? "pod:" : "qs:") + await sha256hex("v3|" + text);
      const cached = await kv.get(cacheKey);
      if (cached) {
        try { return send(JSON.parse(cached)); } catch (e) {}
      }
      const q = await quota(env, uid, ip, mode, batchKey);
      if (q.err) return send({ error: q.err }, 429);

      const isPhon = String(body.subject || "").toLowerCase() === "phonetics";
      const sys = mode === "podcast" ? (isPhon ? PHON_POD_SYS : PODCAST_SYS) : (isPhon ? PHON_QS_SYS : QUESTIONS_SYS);
      const schema = mode === "podcast" ? PODCAST_SCHEMA : QUESTIONS_SCHEMA;
      const prompt = sys + "\n\nنص الصفحة:\n" + text;
      let obj = null;
      const r = await geminiChain(env, SCRIPT_MODELS, prompt, 6000, mode === "podcast" ? 0.75 : 0.5, true, schema);
      if (r.err) return send({ error: r.err }, r.status);
      obj = parseJsonLoose(r.text);
      if (!obj) return send({ error: "bad_shape" }, 502);
      /* pass two: rewrite every line into Egyptian colloquial, same facts and order */
      try {
        const r2 = await geminiText(env, POLISH_MODEL, POLISH_SYS + JSON.stringify(obj), 2600, 0.3, true, schema);
        if (!r2.err) {
          const p2 = parseJsonLoose(r2.text);
          if (p2 && (mode === "podcast" ? (Array.isArray(p2.turns) && p2.turns.length >= 6) : (Array.isArray(p2.questions) && p2.questions.length >= 2))) obj = p2;
        }
      } catch (e) {}

      let out;
      if (mode === "podcast") {
        const turns = (Array.isArray(obj.turns) ? obj.turns : [])
          .filter(t => t && typeof t.t === "string" && t.t.trim())
          .map(t => ({ s: t.s === "B" ? "B" : "A", t: t.t.replace(/\s+/g, " ").trim().slice(0, 600) }))
          .slice(0, 16);
        if (turns.length < 6) return send({ error: "bad_shape" }, 502);
        out = { title: String(obj.title || "").replace(/\s+/g, " ").trim().slice(0, 80), turns: turns };
      } else {
        const qs = (Array.isArray(obj.questions) ? obj.questions : [])
          .filter(x => x && typeof x.q === "string" && Array.isArray(x.o) && x.o.length >= 2)
          .map(x => ({
            q: x.q.replace(/\s+/g, " ").trim().slice(0, 300),
            o: x.o.slice(0, 4).map(o => String(o).replace(/\s+/g, " ").trim().slice(0, 160)),
            c: Math.max(0, Math.min(x.o.length - 1, parseInt(x.c, 10) || 0)),
            why: String(x.why || "").replace(/\s+/g, " ").trim().slice(0, 260)
          }))
          .filter(x => x.o.length === 4)
          .filter(x => isPhon ? x.o.every(o => o.length >= 1 && o !== x.o[0] || x.o.filter(v => v === o).length === 1) : x.o.every(o => o.length >= 12))
          .map(x => {
            const right = x.o[x.c];
            const rest = x.o.filter((_, k) => k !== x.c);
            for (let k = rest.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); const tmp = rest[k]; rest[k] = rest[j]; rest[j] = tmp; }
            const pos = Math.floor(Math.random() * 4);
            rest.splice(pos, 0, right);
            return { q: x.q, o: rest, c: pos, why: x.why };
          })
          .slice(0, 5);
        if (qs.length < 2) return send({ error: "bad_shape" }, 502);
        let examLine = String(obj.exam || "").replace(/\s+/g, " ").trim().slice(0, 600);
        if (!examLine) {
          try {
            const er = await geminiText(env, POLISH_MODEL, "From this page of a drama textbook, write ONE exam-ready answer line in English, one or two sentences, exactly as a student would write it in an exam. Use only facts in the page. Return plain text, no quotes, no label.\n\nPage:\n" + text.slice(0, 6000), 300, 0.2, false);
            if (!er.err) examLine = String(er.text || "").replace(/\s+/g, " ").replace(/^["'\s]+|["'\s]+$/g, "").slice(0, 600);
          } catch (e) {}
        }
        out = { questions: qs, exam: examLine };
      }
      await kv.put(cacheKey, JSON.stringify(out), { expirationTtl: 2592000 });
      await spend(env, q);
      return send(out);
    }

    /* ---- existing assistant / summary / translate ---- */
    const isAssistant = mode === "assistant";
    let text = cleanText(body.text, 14000);
    let question = "", ctx = "", m3 = "teacher";
    if (isAssistant) {
      question = cleanText(body.q, 2000);
      if (question.length < 2) return send({ error: "too_short" }, 400);
      ctx = cleanText(body.ctx, 12000);
      m3 = (body.m === "maqrar" || body.m === "platform") ? body.m : "teacher";
    } else {
      if (text.length < 20) return send({ error: "too_short" }, 400);
    }

    const q = await quota(env, uid, ip, mode, batchKey);
    if (q.err) return send({ error: q.err }, 429);

    let prompt, maxTok, temp;
    if (isAssistant) {
      prompt = ASSIST_HEAD + ASSIST_SPEC + ASSIST_MODES[m3] + ASSIST_TAIL +
        (ctx ? "\n\nالنص المرفق من الصفحة اللي الطالب واقف عليها:\n" + ctx : "\n\nمفيش نص مرفق مع السؤال.") +
        "\n\nسؤال الطالب: " + question;
      maxTok = 1600;
      temp = 0.3;
    } else {
      prompt = mode === "translate"
        ? "Translate the following English study text into clear Modern Standard Arabic for an Egyptian university student. Keep each technical term with its English in parentheses the first time. Return only the Arabic translation, no introduction and no notes.\n\n" + text
        : "Summarize the following English study text as 5 to 7 short Arabic bullet points a student can revise from quickly. Keep technical terms with their English in parentheses. Return only the bullets, no introduction.\n\n" + text;
      maxTok = 1200;
      temp = 0.2;
    }

    const r = await geminiText(env, "gemini-flash-lite-latest", prompt, maxTok, temp, false);
    if (r.err) return send({ error: r.err }, r.status);
    await spend(env, q);
    return send({ text: r.text, mode: mode });
  }
};