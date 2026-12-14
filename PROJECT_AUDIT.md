# HealthGuide Myanmar — Project Audit

**ရက်စွဲ:** ၂၀၂၆-၁၂-၁၃  
**စစ်ဆေးထားသော active project:** `outputs/healthguide-myanmar-supabase-connected/`  
**အခြေအနေ:** ဖတ်ရှုစစ်ဆေးမှုသာ ပြုလုပ်ထားသည်။ Application ဖိုင်များ၊ Supabase configuration နှင့် database ဖိုင်များကို မပြင်ထားပါ။

## စစ်ဆေးမှုအကျယ်အဝန်း

- Active project ထဲက HTML, CSS, JavaScript, SQL, README/setup စာရွက်စာတမ်း၊ PNG နှင့် disease SVG ပုံများကို စာရင်းကောက်ပြီး source ဖိုင်များကို ဖတ်စစ်ခဲ့သည်။ Project တွင် file ၃၀ ခု ပါရှိသည်။
- အရင် source copy ဖြစ်သော `work/healthguide/healthguide-myanmar-frontend၅/` နှင့် project အပြင်ဘက်ရှိ `make-admin.sql`, `fix-signup-trigger.sql`, ZIP တို့ကိုလည်း နှိုင်းယှဉ်စစ်ခဲ့သည်။
- `app.js` နှင့် `features.js` အတွက် Node syntax စစ်ဆေးမှု ပြုလုပ်ခဲ့ရာ error မတွေ့ပါ။
- Supabase Dashboard or the production database was not accessed. This report therefore cannot verify which schema, policies, or records are currently active remotely.

## 1. လက်ရှိ frontend ဖွဲ့စည်းပုံ

- Framework မသုံးထားသော vanilla JavaScript static site ဖြစ်သည်။ `index.html` နှင့် `admin.html` တူညီသော CSS/JavaScript ဖိုင်များကို load လုပ်ပြီး `window.adminPortal` ဖြင့် user/admin လမ်းကြောင်းကို ခွဲထားသည်။
- `app.js` нь үндсэн ၂၀ disease record, Myanmar/English interface, hash navigation, disease detail, map, legacy auth болон HTML rendering-ийг агуулна.
- `features.js` нь search/category, favorites/history, feedback/comments, admin UI, disease CRUD, Supabase холбоос, Meiktila map мэдээллийг үндсэн код дээр өргөтгөж байна.
- `style.css` нь responsive layout, Myanmar font болон shared admin/user styling-ийг агуулна.
- `supabase-client.js` Supabase JS client-ийг эхлүүлж, `supabase-config.js` URL болон browser-д ашиглах publishable key-г өгнө.
- `index.html` ба `admin.html` нь Supabase JS, Leaflet болон Google Fonts-ийг гадаад CDN-ээс ачаалдаг. `package.json`/build step байхгүй; Live Server/static hosting ашиглахаар бичсэн.

## 2. ရှိပြီးသား လုပ်ဆောင်ချက်များ

| လုပ်ဆောင်ချက် | လက်ရှိအခြေအနေ |
|---|---|
| မြန်မာ/English, language preference | ရှိသည်; Myanmar ကို default သတ်မှတ်ထားသည်။ |
| Home, disease search/category, disease detail | ရှိသည်; အခြေခံ disease record ၂၀ ခုကို `app.js` ထဲတွင် hard-code လုပ်ထားသည်။ |
| Disease guidance, foods, age guidance, sources | ရှိသည်; အချို့ content ကို admin က browser-local storage မှ ပြင်နိုင်သည်။ |
| User account register/login | Supabase Auth ဖြင့် ရှိသည်; email confirmation ပေါ်မူတည်သည်။ |
| User favorites, disease views/history, feedback | Supabase tables နှင့် local cache နှစ်ခုလုံးကို အသုံးပြုသည်။ |
| User history, favorites, feedback view | ရှိသည်; login လိုအပ်သည်။ |
| Admin sign-in and role-gated dashboard | ရှိသည်; Supabase profile role က data authorization အတွက် အဓိကဖြစ်သည်။ |
| Admin: categories/disease/guidance/source editing | UI ရှိသည်၊ သို့သော် data ကို browser `localStorage` ထဲသာ သိမ်းသည်။ Supabase သို့ မမျှဝေပါ။ |
| Admin: users, activity, feedback | Supabase မှဖတ်နိုင်သည်; RLS ဖြင့် ကာကွယ်ရန် ရည်ရွယ်ထားသည်။ |
| Comments | UI ရှိသော်လည်း browser `localStorage` ထဲတွင်သာ ရှိသည်။ |
| Hospital map | Leaflet/OpenStreetMap ပါသည်။ နေရာအချို့သည် sample; project-added location များမှာ Meiktila ဆေးရုံ ၄ ခုသာဖြစ်ပြီး မသွားမီအတည်ပြုရန် သတိပေးထားသည်။ |
| Hospital recommendation by department | မတွေ့ပါ။ Disease/department နဲ့ hospital service ကို ချိတ်ပေးသည့် model သို့မဟုတ် recommendation logic မရှိပါ။ |

## 3. `localStorage` အသုံးပြုမှု

အောက်ပါအရာများကို browser တစ်ခု/တစ် origin အလိုက် သိမ်းထားသည်။ Browser profile၊ localhost port သို့မဟုတ် ဖိုလ်ဒါပြောင်းလျှင် data မတူနိုင်သည်။

- **Preferences/content:** `hgLang`, `hgCategories`, `hgDiseaseCategories`, `hgRemovedDiseases`, `hgManagedDiseases`, `hgManagedSources`, `hgManagedNotes`, `hgDiseaseAgeGuidance`, `hgGeneralGuidance`.
- **Account fallback/cache:** `hgSession`, `hgUsers`, `hgUserId`, `hgRole`. `hgUsers`/plaintext password storage သည် legacy fallback ကုဒ်ထဲတွင် ရှိပြီး Supabase-connected လမ်းကြောင်းက သုံးရန်မရည်ရွယ်ထားပါ။
- **User activity/cache:** `hgFavorites`, `hgHistory`, `hgGuestFavorites`, `hgGuestHistory`, `hgFeedback`, `hgComments`.
- **Navigation/consent:** `hgPendingFeedbackDisease`, `hgPendingCommentDisease`, `hgPendingActivityConsent`.

`hgManagedDiseases` နှင့် admin ရေးပြင်ထားသော content များက Supabase database မဟုတ်ပါ။ Admin တစ်ဦး၏ browser-local edit ကို အခြား user စက်သို့ အလိုအလျောက် မပို့ပါ။

## 4. Supabase configuration နှင့် schema

`supabase/schema.sql` တွင် လက်ရှိ table ၄ ခုရှိသည်။

- `profiles`: Auth user နှင့် display name, role ကို ချိတ်သည်။
- `user_activity`: disease viewed/favorited/feedback event နှင့် timestamp.
- `favorites`: user နှင့် disease ID အလိုက် favorite.
- `feedback`: user feedback, type, message.

Table လေးခုလုံးတွင် RLS ဖွင့်ထားသည်။ User ကိုယ်ပိုင် record ဖတ်/ထည့်/ဖျက်နိုင်ရန် policy များရှိပြီး admin role ကို `is_healthguide_admin()` security-definer helper က စစ်သည်။ `profiles.role` ပြင်ခွင့်ကို browser အတွက် မပေးထားဘဲ project owner က SQL ဖြင့် သတ်မှတ်ရန် ရည်ရွယ်ထားသည်။ Config ထဲက publishable key သည် browser client အသုံးပြုရန်ဖြစ်ပြီး service-role/secret key မတွေ့ပါ။ Publishable key ကို secret လိုကာကွယ်ရန် မလိုသော်လည်း RLS မှန်ကန်မှုက အရေးကြီးသည်။

### အရေးကြီး schema mismatch

Workspace ထဲတွင် schema/signup လမ်းကြောင်း ၂ မျိုး ရှိသည်။

1. Active output project ၏ `supabase/schema.sql` သည် `auth.users` trigger ဖြင့် signup အပြီး `profiles` record ဖန်တီးသည်။
2. `work/.../supabase/schema.sql` နှင့် root `outputs/fix-signup-trigger.sql` သည် အဲဒီ trigger/function ကို ဖယ်ပြီး user ကို `profiles` ထဲ insert လုပ်ခွင့်ပေးသည့် policy ကို သုံးသည်။
3. `features.js` ၏ `setSupabaseUser()` က login အပြီး `profiles` ကို SELECT သာလုပ်သည်။ Profile မရှိလျှင် error ပြသပြီး INSERT မလုပ်ပါ။

ဒါကြောင့် `fix-signup-trigger.sql` သို့မဟုတ် no-trigger schema ကို run လုပ်ပြီး profile တည်ဆောက်သည့်အဆင့် မထည့်ပါက signup/login နောက်ပိုင်း `Supabase profile is missing` ဖြစ်နိုင်သည်။ Output `supabase/SETUP.md` နှင့် source `supabase/SETUP.md` တို့လည်း မတူညီသည့် setup လမ်းကြောင်းကို ပြောထားသည်။ Remote Supabase တွင် ဘယ်ဟာ run ထားသည်ကို dashboard မှ သီးခြားအတည်ပြုရန်လိုသည်။ **Schema လမ်းကြောင်းကို တစ်မျိုးတည်း သတ်မှတ်မပြီးမချင်း implementation မစသင့်ပါ။**

ထို့အပြင် schema တွင် disease, hospital, department, township, recommendation/content tables မရှိပါ။ `updated_at` ကို အလိုအလျောက် update လုပ်သည့် trigger လည်း မတွေ့ပါ။

## 5. လိုအပ်နေသေးသော feature များ

- Admin မှထည့်/ပြင်သော disease, category, translation, recommendation နှင့် source များကို user အားလုံးကြည့်နိုင်ရန် shared backend storage.
- Hospital/clinic directory ကို admin စီမံခန့်ခွဲနိုင်သည့် CRUD; official name, location, phone, opening/service details, source, verification date/status.
- Department/service taxonomy နှင့် hospital-to-department relationship.
- Disease page မှ သင့်လျော်သော department/hospital recommendation ပေးနိုင်ရန် mapping နှင့် စံနှုန်းများ သတ်မှတ်ရန်။ Diagnosis မလုပ်ဘဲ ကျန်းမာရေးအချက်အလက်အဆင့်တွင်သာ အလုပ်လုပ်ရမည်။
- Map coverage ကို Meiktila မှ Myanmar အနှံ့တိုးချဲ့ရန် verified hospital/township data နှင့် data maintenance process လိုအပ်သည်။
- Browser-local comments ကို Supabase နှင့်ချိတ်ရန်၊ shared moderation လိုအပ်မှုကိုဆုံးဖြတ်ပြီးမှ implement လုပ်ရန်။
- Account recovery, resend confirmation, password reset flow.
- User activity/history ကို user ကိုယ်တိုင်ဖျက်နိုင်သည့် UI; SQL policy တွင် own activity delete ခွင့်ရှိသော်လည်း UI မှ ရှင်းလင်းသည့် control မတွေ့ပါ။

## 6. Security, privacy နှင့် bug အန္တရာယ်များ

### မြင့်မားသောအရေးပါမှု

- **Schema/setup mismatch:** အပေါ်ပါအတိုင်း signup profile ဖန်တီးမှုက trigger version နှင့် insert-policy version အကြား မကိုက်ညီပါ။
- **Admin content မမျှဝေခြင်း:** Disease editor ကို “Admin content management” ဟုမြင်ရသော်လည်း localStorage သာသိမ်းသည်။ အခြားသူများမမြင်သည့်အပြင် browser data clear လုပ်လျှင် ပျောက်နိုင်သည်။
- **Hospital recommendation မရှိခြင်း:** လက်ရှိ project objective တွင် ပါသော်လည်း source code ထဲတွင် department model/logic မတွေ့ပါ။
- **Consent မှတ်တမ်း:** Signup တွင် history/admin review သဘောတူ checkbox လိုအပ်သော်လည်း `hgPendingActivityConsent` ကို localStorage တွင်တင်ပြီး အသုံးပြု/သိမ်းဆည်းသည့် အခြားနေရာ မတွေ့ပါ။ သဘောတူညီမှုကို database တွင် audit လုပ်နိုင်သည့် record မရှိပါ။

### အလယ်အလတ်အရေးပါမှု

- `isAdmin()` သည် UI ပြသ/ဖျောက်ရန် localStorage `hgRole` ကို သုံးသည်။ Browser user က localStorage ကို ပြင်နိုင်သောကြောင့် ဤစစ်ဆေးမှုကို authorization အဖြစ် မယုံကြည်ရပါ။ လက်ရှိ table များအပေါ် RLS သည် အဓိကကာကွယ်မှုဖြစ်ပြီး audit ရလဒ်အရ role update policy မရှိပါ။ UI role check ကို server data ခွင့်ပြုချက်နှင့် ခွဲခြားထားရန်လိုသည်။
- Legacy `saveAuth()` fallback သည် password ကို `hgUsers` ထဲ localStorage တွင် plaintext သိမ်းသည်။ Supabase-required branch လည်ပတ်နေချိန်တွင် fallback မသုံးရန် ရေးထားသော်လည်း legacy code အဖြစ် project ထဲရှိနေသည်။
- Myanmar → English admin translation သည် device translation မရပါက admin ရေးထားသောစာသားကို `translate.googleapis.com` သို့ GET request ဖြင့် ပို့သည်။ ထိုအကွက်များတွင် ကိုယ်ရေး သို့မဟုတ် အထိခိုက်မခံသော အချက်အလက်ထည့်ပါက third-party သို့ ပို့နိုင်သည်။ User notice/consent နှင့် translation-service policy ကို ရှင်းလင်းရန်လိုသည်။
- Supabase profile/user history/favorites/feedback ကို browser `localStorage` ထဲ cache လုပ်သည်။ Shared computer တွင် sign out လုပ်သည့်အခါ cached activity အားလုံးမရှင်းပါ။ Sensitive browsing history ဖြစ်နိုင်သောကြောင့် retention, sign-out cleanup, user deletion control တို့ကို သတ်မှတ်ရန်လိုသည်။
- `featureRead()` နှင့် အစပိုင်း `JSON.parse(localStorage...)` များတွင် invalid JSON ကို catch မလုပ်ပါ။ Corrupt storage ရှိလျှင် JavaScript initialization ပျက်နိုင်သည်။
- Disease food-reason logic သည် client-side heuristic ဖြစ်သည်။ ဆေးဘက်ဆိုင်ရာအကြံပြုချက်အဖြစ် မတင်မီ ရင်းမြစ်နှင့် ကျန်းမာရေးပညာရှင်တစ်ဦးက စစ်ဆေးရန်လိုသည်။

### နည်းပါးသောအန္တရာယ်/ထိန်းသိမ်းမှု

- Inline event handlers နှင့် dynamic `innerHTML` rendering အများအပြားရှိသည်။ အများစုကို `featureEscape()` ဖြင့် escape လုပ်ထားသော်လည်း နောက်ထပ် user-generated fields တိုးလာလျှင် escaping/context-safe rendering စစ်ဆေးရန်လိုသည်။
- CDN မှ JavaScript/CSS/font ကို `integrity` hash မပါဘဲယူသည်။ CDN supply-chain/availability ပေါ်မူတည်သည်။
- Root helper `outputs/make-admin.sql` တွင် admin email ကို hard-code လုပ်ထားပြီး `fix-signup-trigger.sql` သည် active schema နှင့် မကိုက်နိုင်သည်။ Helper scripts ကို တစ်နေရာတည်းတွင်ထားပြီး placeholder + version ကိုရှင်းလင်းရန်လိုသည်။
- `updated_at`, event retention, feedback/user account deletion အတွက် data lifecycle မသတ်မှတ်ရသေးပါ။

## 7. ပြင်ဆင်ရန်လိုနိုင်သောဖိုင်များ

အောက်ပါစာရင်းသည် proposed plan ဖြစ်ပြီး **ယခု audit အတွင်း မပြင်ထားပါ**။

| ဖိုင် | ပြင်ဆင်ရမည့်အကြောင်း |
|---|---|
| `supabase/schema.sql` နှင့် versioned migration အသစ် | Profile creation လမ်းကြောင်းကို တစ်ခုတည်းဖြစ်စေရန်; content, departments, facilities, location tables; RLS; indexes; constraints. Existing tables/data ကို မဖျက်ဘဲ additive migration သုံးရန်။ |
| `features.js` | Supabase disease/category/guidance/source/facility CRUD, profile bootstrap သို့မဟုတ် trigger flow တစ်မျိုးတည်း, auth role read, translation privacy, cache/consent/data deletion logic. |
| `app.js` | Supabase content/facility load, disease-to-department recommendations, no-diagnosis boundaries, loading/error/empty states. |
| `supabase/SETUP.md`, `README.md` | Schema version တစ်မျိုးတည်းအတိုင်း setup လုပ်ရန်; source/output/helper docs ကို တူညီစေရန်; localStorage-only functions အမှန်အတိုင်းဖော်ပြရန်။ |
| `supabase-config.js` | Current public URL/key configuration stays browser-only; secret key မထည့်ရန်. Deployment environment strategy ကို သတ်မှတ်ရန်။ |
| `index.html`, `admin.html`, `style.css` | Backend state/error/accessibility/consent interfaces လိုအပ်သည့်အခါသာ သေးငယ်စွာပြင်ရန်; redesign မလုပ်ရန်။ |
| `PROJECT_AUDIT.md` | Audit အပြီးတွင်သာ findings/plan ကို မှတ်တမ်းတင်ရန်။ |

## 8. အကြံပြု implementation အစီအစဉ်

1. **Supabase လက်ရှိအခြေအနေ အတည်ပြုရန်:** Dashboard မှ tables, triggers, policies, function grants ကိုဖတ်ရှုစစ်ပြီး source/output setup mismatch ကို ဖြေရှင်းရန်။ Data မဖျက်၊ table မဖယ်ရှားပါနှင့်။
2. **Profile/auth flow တစ်မျိုးတည်းကို သတ်မှတ်ရန်:** trigger ဖြင့် profile ဖန်တီးမည် သို့မဟုတ် login အပြီး safe upsert/insert လုပ်မည်ကို ရွေးပြီး `setSupabaseUser()` နှင့် schema/SETUP ကို ကိုက်ညီအောင်လုပ်ရန်။ Admin role ကို browser မှ မသတ်မှတ်ပါနှင့်။
3. **Database migration ကို additive လုပ်ရန်:** existing table/data မပျက်စေဘဲ disease content, department, facilities, township, disease-department mapping, hospital-department/service နှင့် source/verification metadata အတွက် table/constraint/policy ထည့်ရန်။
4. **Content management ကို backend ချိတ်ရန်:** localStorage data ကို read-only backup/export အဖြစ်ကာကွယ်ထားပြီး admin read/write များကို RLS ကာကွယ်ထားသော Supabase API သို့ ရွှေ့ရန်။ Migration/import မတိုင်မီ local data ကို backup/export လုပ်ရန်။
5. **Hospital directory နှင့် recommendation ကို implement လုပ်ရန်:** Admin မှ facility/department CRUD, source/verification နှင့် service fields ထည့်ရန်။ Disease-related department mapping အပေါ်အခြေခံပြီး ရှင်းလင်းသော recommendation လုပ်ရန်။ Symptom diagnosis မထည့်ရန်။
6. **Privacy/security ပြင်ဆင်ရန်:** consent record, retention/delete controls, sign-out cache cleanup, translation disclosure/off switch, localStorage JSON error handling, legacy plaintext-auth fallback retirement.
7. **Regression verification:** Myanmar/English UI, user/admin auth, unauthorized role, RLS isolation, signup/confirmation/profile creation, content CRUD share across browser sessions, favorites/history/feedback, hospital search/map/directions, mobile layout တို့ကို စမ်းသပ်ရန်။ Existing UI ကို မပြောင်းဘဲ test cases ဖြင့် အတည်ပြုပြီး အဆင့်တစ်ခုစီပြီးမှ နောက်တစ်ခုဆက်ရန်။

## 9. Audit conclusion

လက်ရှိတွင် bilingual static frontend၊ Supabase Auth နှင့် user activity/favorites/feedback အတွက် အခြေခံ backend ရှိသည်။ သို့သော် admin content အဓိကသည် localStorage ထဲတွင်သာရှိပြီး hospital/department recommendation နှင့် shared hospital management မရှိသေးပါ။ Signup profile ဖန်တီးမှု schema များ မကိုက်ညီပါ။ ပထမဦးစွာ profile flow ကို တစ်မျိုးတည်းသတ်မှတ်ပြီး Supabase လက်ရှိအခြေအနေကို အတည်ပြုပါ။ ထို့နောက် ရှိပြီးသား data မပျောက်စေသည့် additive migration ကို စီစဉ်ပါ။ ဤ audit အတွင်း application ဖိုင်များကို မပြင်ထားပါ။
