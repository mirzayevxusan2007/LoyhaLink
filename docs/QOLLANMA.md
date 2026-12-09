# LOYHALINK — o‘rnatish va ishga tushirish qo‘llanmasi

Bu qo‘llanma saytni noldan Firebase’ga ulab, internetga chiqarishgacha bo‘lgan barcha qadamlarni tushuntiradi. Taxminiy vaqt: **40–60 daqiqa**.

> **Eslatma.** Platforma pilot bosqichida, to‘lov qabul qilinmaydi. Saytning o‘zi “build” talab qilmaydi — oddiy HTML/CSS/JS fayllar. Node.js faqat Firebase CLI (deploy), seed skripti va testlar uchun kerak.

---

## 0. Kerakli narsalar

- Google hisobi (Gmail).
- Kompyuterda **Node.js 20 yoki yangiroq** — <https://nodejs.org> (LTS versiyani o‘rnating).
- Matn muharriri (masalan, VS Code).
- Loyiha papkasi (`loyhalink/`) — terminalda shu papkaga kiring: `cd loyhalink`

---

## 1. Firebase loyihasini yaratish

1. <https://console.firebase.google.com> saytiga kiring → **“Create a project”** (Loyiha yaratish).
2. Nomi: masalan `loyhalink`. Firebase avtomatik **Project ID** beradi (masalan `loyhalink-3f2a1`) — uni yozib qo‘ying.
3. Google Analytics — ixtiyoriy (pilot uchun o‘chirib qo‘yish mumkin) → **Create project**.

## 2. Web ilova qo‘shish va `firebaseConfig`ni olish

1. Loyiha ichida: ⚙️ **Project settings** → **General** → pastda **“Your apps”** → **`</>`** (Web) belgisini bosing.
2. Nickname: `loyhalink-web` → **Register app**. (Hosting katagini belgilash shart emas.)
3. Ekranda quyidagiga o‘xshash kod chiqadi — **faqat `firebaseConfig` obyektini** nusxalang:

```js
const firebaseConfig = {
  apiKey: "AIza...",
  authDomain: "loyhalink-3f2a1.firebaseapp.com",
  projectId: "loyhalink-3f2a1",
  storageBucket: "loyhalink-3f2a1.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abc123"
};
```

## 3. `js/firebase-config.js` fayliga joylash

`js/firebase-config.js` faylini oching va `YOUR_...` qiymatlarini o‘zingiznikiga almashtiring. Shu faylda yana:

- `ADMIN_EMAILS` — o‘z Gmail manzilingizni yozing (kichik harflarda), masalan `['siz@gmail.com']`;
- `STORAGE_ENABLED` — 6-qadamda Storage’ni yoqmasangiz `false` qiling.

> `apiKey` maxfiy emas — u brauzerda baribir ko‘rinadi. Ma’lumotlarni **xavfsizlik qoidalari** (firestore.rules, storage.rules) himoya qiladi.

## 4. Google orqali kirishni yoqish

1. Chap menyu: **Build → Authentication → Get started**.
2. **Sign-in method** yorlig‘i → **Google** → **Enable** tugmasini yoqing.
3. **Project support email** — o‘z emailingizni tanlang → **Save**.
4. **Settings** yorlig‘i → **Authorized domains** (Ruxsat etilgan domenlar):
   - `localhost`, `PROJECT_ID.firebaseapp.com` va `PROJECT_ID.web.app` odatda allaqachon bor;
   - Netlify ishlatsangiz: **Add domain** → `sizning-sayt.netlify.app`;
   - O‘z domeningiz bo‘lsa (masalan `loyhalink.uz`) — uni ham qo‘shing.

> Agar kirishda **“auth/unauthorized-domain”** xatosi chiqsa — sayt ochilgan domen shu ro‘yxatda yo‘q.

## 5. Firestore ma’lumotlar bazasini yaratish

1. **Build → Firestore Database → Create database**.
2. **Location**: `eur3 (europe-west)` yoki `europe-west3 (Frankfurt)` — O‘zbekistonga nisbatan yaqin. ⚠️ Keyin o‘zgartirib bo‘lmaydi.
3. **Start in production mode** → **Create**. (Qoidalarni 8-qadamda o‘zimiz yuklaymiz.)

## 6. Rasm yuklash uchun Storage (ixtiyoriy, lekin tavsiya etiladi)

Yangi Firebase loyihalarida Cloud Storage faqat **Blaze** (pay-as-you-go) tarifida ishlaydi. Pilot hajmida odatda bepul limit ichida qolasiz, lekin karta ulash kerak.

1. Chap pastda **Upgrade** → **Blaze** → to‘lov hisobini ulang.
2. **Budget alert** qo‘ying (masalan 1–5 $), kutilmagan xarajatdan ogohlantiradi.
3. **Build → Storage → Get started** → production mode → joylashuv (Firestore bilan bir xil hudud) → **Done**.

**Blaze’ga o‘tmasangiz:** `js/firebase-config.js` ichida `STORAGE_ENABLED = false` qiling. Sayt ishlayveradi, faqat formalarda rasm maydoni yashiriladi va e’lonlar standart muqova bilan chiqadi. Bu holda `firebase.json`dan `"storage"` blokini olib tashlang yoki 8-qadamda `--only firestore` ishlating.

## 7. Admin email’ini qo‘shish

Admin ikki yo‘l bilan aniqlanadi (biri yetarli; **ikkalasi ham** qoidalarda tekshiriladi):

**A) Qoidalar faylida (asosiy admin uchun).** Quyidagi 3 joyda `admin@example.com` ni o‘z emailingizga almashtiring:

| Fayl | Qayerda |
|---|---|
| `js/firebase-config.js` | `ADMIN_EMAILS = ['siz@gmail.com']` |
| `firestore.rules` | `email() in ['siz@gmail.com']` |
| `storage.rules` | `... in ['siz@gmail.com']` |

**B) `admins` kolleksiyasi orqali (qo‘shimcha moderatorlar, qayta deploy shart emas).**
Firebase Console → **Firestore Database → Start collection** → Collection ID: `admins` → Document ID: moderatorning emaili **kichik harflarda** (masalan `moderator@gmail.com`) → maydon: `role` (string) = `admin` → **Save**.
Yoki seed skripti bilan: `node scripts/seed.mjs --key ./serviceAccount.json --admin moderator@gmail.com --admin-only`.

> `admins` kolleksiyasiga saytdan hech kim yoza olmaydi — faqat Console yoki seed skripti orqali.

## 8. Firebase CLI va xavfsizlik qoidalarini deploy qilish

Terminalda loyiha papkasida:

```bash
npm install                         # Firebase CLI va yordamchi paketlar (bir marta)
npx firebase login                  # brauzerda Google hisobingiz bilan kiring
npx firebase use --add              # ro'yxatdan loyihangizni tanlang, alias: default
npx firebase deploy --only firestore:rules,firestore:indexes,storage
```

Birinchi marta CLI **“Allow Cloud Storage to access Firestore?”** (cross-service rules) deb so‘rashi mumkin — **Yes** deb javob bering (storage.rules admin tekshiruvi uchun kerak).

Tekshirish: Console → Firestore → **Rules** yorlig‘ida bizning qoidalar ko‘rinishi kerak.

## 9. NAMUNA ma’lumotlarni yuklash (seed)

1. Console → ⚙️ **Project settings → Service accounts → Generate new private key** → JSON fayl yuklanadi.
2. Uni loyiha papkasiga `serviceAccount.json` nomi bilan qo‘ying. ⚠️ **Bu fayl MAXFIY** — hech kimga bermang, GitHub’ga yuklamang (`.gitignore`da bor), saytga deploy qilinmaydi.
3. Ishga tushiring:

```bash
node scripts/seed.mjs --key ./serviceAccount.json --admin siz@gmail.com
```

Natija: 6 ta mahsulot, 6 ta loyiha, 4 ta mutaxassis — barchasi **“NAMUNA”** belgisi bilan va tasdiqlangan holatda. Keyinchalik namunalarni o‘chirish: `node scripts/seed.mjs --key ./serviceAccount.json --clear`.

## 10. Saytni internetga chiqarish (hosting)

### Variant A — Firebase Hosting (tavsiya etiladi)

```bash
npx firebase deploy --only hosting
```

Sayt: `https://PROJECT_ID.web.app` · Admin panel: `https://PROJECT_ID.web.app/admin`.
`firebase.json` xavfsizlik sarlavhalarini (CSP va boshqalar) avtomatik qo‘shadi va `node_modules`, `scripts`, `docs`, `serviceAccount.json` kabi fayllarni yuklamaydi.

Hammasini bir buyruqda: `npx firebase deploy`.

### Variant B — Netlify

1. Saytning **toza nusxasini** tayyorlang: faqat `index.html`, `admin.html`, `privacy.html`, `css/`, `js/`, `assets/`, `netlify.toml` (⚠️ `serviceAccount.json` va `node_modules` **bo‘lmasin**).
2. <https://app.netlify.com/drop> sahifasiga shu papkani sudrab tashlang.
3. Netlify bergan domenni (masalan `loyhalink.netlify.app`) 4-qadamdagi **Authorized domains**ga qo‘shing.
4. Qoidalar baribir 8-qadamdagidek Firebase CLI orqali deploy qilinadi.

## 11. Birinchi tekshiruv

1. Saytni oching → **Kirish** → rozilik katagini belgilang → Google bilan kiring.
2. **Boshlash → Loyiha joylash** → formani to‘ldirib yuboring.
3. `/admin` ni oching (admin email bilan) → **Loyihalar** → yangi loyihani **Tasdiqlash**.
4. Bosh sahifani yangilang — loyiha “Loyihalar” bo‘limida chiqadi.

To‘liq ro‘yxat: `docs/TEST-CHECKLIST.md`.

---

## Mahalliy sinov (ixtiyoriy)

**Haqiqiy Firebase bilan:** `npx firebase emulators:start --only hosting` → <http://localhost:5000>. (`localhost` Authorized domains ro‘yxatida bor.) ES modullar sababli faylni ikki marta bosib (`file://`) ochish **ishlamaydi** — albatta server orqali oching.

**To‘liq emulyator bilan (internet va haqiqiy bazasiz):**
1. `js/firebase-config.js` da vaqtincha `projectId: 'demo-loyhalink'` qiling (boshqa qiymatlar ixtiyoriy matn bo‘lishi mumkin, `apiKey` “YOUR_” bilan boshlanmasin).
2. `npm run emulators` → boshqa terminalda `npm run seed:emulator -- --admin admin@example.com`.
3. <http://localhost:5000> ni oching. Emulyatorda Google oynasi o‘rniga soxta hisob yaratish oynasi chiqadi.
4. Xavfsizlik qoidalari testlari: `npm run test:rules` (13 ta test).

---

## Tez-tez uchraydigan muammolar

| Belgi | Sabab va yechim |
|---|---|
| Sahifa ochiladi, lekin e’lonlar o‘rnida “Firebase hali sozlanmagan” | `js/firebase-config.js` to‘ldirilmagan (3-qadam). |
| “Ma’lumotlarni yuklab bo‘lmadi … Ruxsat yo‘q” | Qoidalar deploy qilinmagan (8-qadam) yoki Firestore yaratilmagan (5-qadam). |
| `auth/unauthorized-domain` | Domen Authorized domains’da yo‘q (4-qadam). |
| Kirish oynasi ochilmaydi | Brauzer popup’ni blokladi — sayt avtomatik redirect usuliga o‘tadi; popup’ga ruxsat bering. |
| Admin panel: “Ruxsat yo‘q” | Email 7-qadamdagi ro‘yxatda yoki `admins` kolleksiyasida yo‘q; harflar kichik ekanini tekshiring; qoidalarni qayta deploy qiling. |
| Admin panel ochiladi, lekin ro‘yxatlar yuklanmaydi | Email `firebase-config.js`da bor, lekin `firestore.rules`da yo‘q — rules’ni yangilab deploy qiling yoki `admins` hujjatini qo‘shing. |
| Rasm yuklashda xato | Storage yoqilmagan (6-qadam) yoki storage.rules deploy qilinmagan. Blaze bo‘lmasa `STORAGE_ENABLED = false`. |
| Rasmlar/shriftlar ko‘rinmaydi (Hosting) | CSP sarlavhasi: boshqa domendan rasm ishlatsangiz `firebase.json`dagi `img-src` ga qo‘shing. |
| “Kunlik limit tugadi” | Bitta foydalanuvchi 24 soatda 5 ta e’lon (va 20 ta qiziqish) yubora oladi. Admin `rateLimits` hujjatini o‘chirib limitni tiklashi mumkin. |

## Muhim eslatmalar

- **Ma’lumotlarni lokalizatsiya qilish:** O‘zbekiston qonunchiligi fuqarolarning shaxsga doir ma’lumotlarini O‘zbekiston hududidagi serverlarda saqlashni talab qiladi. Firebase serverlari xorijda. Pilot uchun bu maxfiylik siyosatida ochiq aytilgan; keng ishga tushirishdan oldin yurist bilan maslahatlashing.
- `serviceAccount.json` — to‘liq admin kaliti. Seed’dan keyin o‘chirib tashlash tavsiya etiladi; kerak bo‘lsa qayta yaratiladi.
- To‘lov, xayriya yoki investitsiya funksiyasi yo‘q va qo‘shilmasligi kerak — buning uchun alohida huquqiy ruxsatlar zarur.
