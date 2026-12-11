# خطوات تسجيل الدخول بجوجل — من غير فلوس

الخطوات دي بتتعمل مرة واحدة بس، على حسابك في جوجل، وبتاخد حوالي ١٠ دقايق.
مفيش أي خطوة هنا بتطلب فلوس ولا بطاقة. لو ظهرتلك أي شاشة بتطلب بطاقة، اقفلها
وكلّمني قبل ما تكمل.

هتعمل حاجة واحدة بس في الآخر: تنسخ كود صغير وتبعتهولي.

---

## ١) افتح Firebase

افتح المتصفح (Chrome) واكتب في العنوان:

```
console.firebase.google.com
```

دوس **Sign in with Google** واختار حسابك في جوجل.

## ٢) اعمل مشروع جديد

دوس **Create a project** (أو "إنشاء مشروع").

- اسم المشروع: `drama-study`
- دوس **Continue**.

لو سألك عن **Google Analytics**، اختار **Disable** أو شيل العلامة — إحنا مش
محتاجينه.

دوس **Create project** واستنى شوية لحد ما يقول **Your new project is ready**،
وبعدين دوس **Continue**.

## ٣) ضيف تطبيق ويب

في صفحة المشروع، في النص، هتلاقي جملة **Get started by setting up Firebase**.
دوس على أيقونة الويب (شكلها كده `</>`).

- اسم التطبيق: `study`
- دوس **Register app**.

## ٤) خد الكود وابعتهولي

هتلاقي صفحة فيها كود شبه ده:

```
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "drama-study.firebaseapp.com",
  ...
};
```

دوس **Copy** (أو علّم على الكود كله وانسخه)، وابعتهولي هنا في الشات.

**الكود ده مش سر ومش باسورد**، عادي يتبعت في الشات. اللي بيسرق بياناتك هو
الباسورد، وده مش باسورد.

بعد ما تبعته، دوس **Continue to console**.

## ٥) فعّل الدخول بجوجل

من القايمة اللي على الشمال: **Security** ← **Authentication**.

لو مش لاقيها، استخدم خانة البحث اللي فوق واكتب `Authentication`.

دوس **Get started**.

- في تاب **Sign-in method**، دوس على **Google**.
- فعّل **Enable** (السويتش يبقى أزرق).
- في **Project support email** اختار إيميلك.
- دوس **Save**.

## ٦) ضيف موقعك كعنوان مسموح

لسه جوه **Authentication**، دوس تاب **Settings**، وبعدين **Authorized domains**.

دوس **Add domain** واكتب بالظبط:

```
salah71556-creator.github.io
```

دوس **Add**.

## ٧) اعمل قاعدة البيانات

من القايمة الشمال: **Build** ← **Firestore Database**.

دوس **Create database**.

- لو سألك عن **Edition** اختار **Standard**.
- المكان (**Location**): اختار `eur3` أو **europe** — أقرب حاجة لأوروبا. **ده
  مش هينفع يتغير بعد كده**، وأمريكا مش هتفرق في السرعة قوي، بس أوروبا أحسن.
- دوس **Next**.
- اختار **Start in production mode** (مهم: مش test mode).
- دوس **Create**.

## ٨) حط قواعد الأمان

لما الصفحة تفتح، دوس تاب **Rules**. امسح اللي مكتوب كله، والصق الكود اللي
هبعتهولك، وبعدين دوس **Publish**.

## ٩) اتأكد إنك على الخطة المجانية

دوس على الترس ⚙ اللي جنب **Project Overview** فوق على الشمال، وبعدين
**Usage and billing**.

لازم تلاقي مكتوب **Spark** و **no-cost**، ومفيش أي حاجة بتقول إن في بطاقة أو
حساب مفعّل.

لو لقيت أي حاجة بتطلب بطاقة أو تقول **Blaze**، اقفلها وقولي فورًا.

## ١٠) قولي خلصت

ابعتلي رسالة فيها: **"خلصت"** + الكود بتاع خطوة ٤.

أنا هحط الكود في الموقع، وبعد كده تسجّل دخول بجوجل من الموقع نفسه وتلاقي
تقدّمك بيتنقل معاك.

---

## لو حصلت مشكلة

| المشكلة | الحل |
|---|---|
| مش لاقي **Authentication** | استخدم خانة البحث اللي فوق في الكونسول واكتب `Authentication` |
| الصفحة بتقول **You don't have permission** | اتأكد إنك داخل بنفس حساب جوجل اللي عملت بيه المشروع |
| ظهرت شاشة بتطلب بطاقة | اقفلها، ومتكملش، وقولي |
| نسيت وخرجت من الصفحة | ارجع تاني لـ `console.firebase.google.com`، مشروعك هتلاقيه محفوظ |
| خايف تعمل حاجة غلط | متعملش حاجة وقولي أنا هقولك |

---

## نسخة قصيرة للواتساب

> عشان تقدّمك يمشي معاك من موبايل لموبايل، محتاج منك ١٠ دقايق على حسابك في جوجل، ومفيش أي حاجة بفلوس:
>
> ١. افتح console.firebase.google.com وادخل بحسابك.
> ٢. Create a project ← اسمه drama-study ← Continue. لو سألك عن Analytics اختار Disable.
> ٣. استنى لحد "Your new project is ready" ← Continue.
> ٤. في وسط الصفحة دوس على أيقونة الويب `</>` ← اسم التطبيق study ← Register app.
> ٥. هتلاقي كود اسمه firebaseConfig: دوس Copy وابعتهولي هنا (ده مش باسورد، عادي يتبعت).
> ٦. شمال: Security ← Authentication ← Get started ← Sign-in method ← Google ← Enable ← اختار إيميلك ← Save.
> ٧. جوه Authentication: Settings ← Authorized domains ← Add domain ← اكتب salah71556-creator.github.io ← Add.
> ٨. شمال: Build ← Firestore Database ← Create database ← Edition: Standard ← Location: eur3 (أوروبا) ← Start in production mode ← Create.
> ٩. تاب Rules ← امسح كله والصق الكود اللي هبعتهولك ← Publish.
> ١٠. اتأكد إن الخطة Spark ومفيش بطاقة. لو ظهر أي طلب بطاقة، اقف وقولي.
>
> وابعتلي "خلصت" مع الكود.
