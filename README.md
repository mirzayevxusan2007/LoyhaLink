# LOYHALINK — pilot platforma

Loyihalar, raqamli mahsulotlar (bilim bozori) va mutaxassislarni bog‘laydigan veb-ilova.
Frontend: HTML + CSS + vanilla JS (ES modullar, build yo‘q). Backend: Firebase (Google Auth, Firestore, Storage).

> **Platforma pilot bosqichida, to‘lov qabul qilinmaydi.** Summa, narx va progresslar faqat ma’lumot uchun.

- O‘rnatish qo‘llanmasi: [`docs/QOLLANMA.md`](docs/QOLLANMA.md)
- Test ro‘yxati: [`docs/TEST-CHECKLIST.md`](docs/TEST-CHECKLIST.md)
- Assets inventarizatsiyasi: [`docs/ASSETS.md`](docs/ASSETS.md)

## Fayl tuzilmasi

```
loyhalink/
├── index.html              # Bosh sahifa (barcha bo‘limlar prototipdagidek)
├── admin.html              # Admin panel → /admin
├── privacy.html            # Maxfiylik siyosati va foydalanish shartlari
├── css/
│   ├── main.css            # Prototip dizayni (o‘zgarishsiz ko‘chirilgan)
│   ├── app.css             # Yangi komponentlar: kirish, formalar, holatlar, dashboard
│   └── admin.css           # Admin panel
├── js/
│   ├── firebase-config.js  # ← SIZ TO‘LDIRASIZ: firebaseConfig, ADMIN_EMAILS, STORAGE_ENABLED
│   ├── firebase.js         # Firebase SDK (CDN v13.4.0) ishga tushirish
│   ├── constants.js        # Kategoriyalar, limitlar, matnlar
│   ├── utils.js            # Xavfsiz DOM (el), clean(), rasm tekshiruvi, format
│   ├── modal.js            # Modal oyna
│   ├── auth.js             # Google kirish + rozilik + users/{uid} profili
│   ├── data.js             # Firestore/Storage: e’lon yuborish, limit, saqlanganlar
│   ├── forms.js            # Loyiha, mahsulot, mutaxassis va qiziqish formalari
│   ├── listings.js         # Marketplace / Loyihalar / Mutaxassislar ro‘yxatlari
│   ├── dashboard.js        # “Mening sahifam”
│   ├── app.js              # index.html kirish nuqtasi
│   └── admin.js            # Admin panel mantig‘i
├── assets/images/          # favicon.svg, logo-mark.svg, placeholder-cover.svg
├── firestore.rules         # Firestore xavfsizlik qoidalari
├── storage.rules           # Storage xavfsizlik qoidalari
├── firestore.indexes.json
├── firebase.json           # Hosting (+CSP sarlavhalar), rules, emulyatorlar
├── netlify.toml            # Netlify uchun (ixtiyoriy)
├── scripts/seed.mjs        # NAMUNA ma’lumotlar + admin qo‘shish
├── tests/rules.test.mjs    # Qoidalar testlari (emulyatorda)
├── package.json            # Faqat CLI/seed/test uchun
└── docs/                   # Qo‘llanma, test ro‘yxati, assets
```

## Ma’lumotlar modeli (Firestore)

| Kolleksiya | Kim yozadi | Kim o‘qiydi |
|---|---|---|
| `users/{uid}` | o‘zi (yaratish; ism/rasm/kirish vaqti) | o‘zi, admin |
| `users/{uid}/saved/{tur_id}` | o‘zi | o‘zi |
| `projects`, `products`, `talents` | o‘zi — faqat `status: "pending"` bilan | `approved` — hamma; o‘zinikini — egasi; hammasini — admin |
| `…/{id}/private/info` (aloqa) | egasi (yaratishda), admin | egasi, admin |
| `interests` | kirgan foydalanuvchi (faqat tasdiqlangan e’longa) | yuboruvchi, e’lon egasi, admin |
| `rateLimits/{uid}_submit`, `{uid}_interest` | o‘zi — faqat e’lon bilan bir batch’da | o‘zi, admin |
| `admins/{email}` | hech kim (faqat Console / seed) | admin |
| `newsletter/{uid}` | o‘zi | o‘zi, admin |

`status`, `rejectReason`, `reviewedBy` — faqat admin o‘zgartiradi (qoidalarda tekshiriladi).

## Buyruqlar

```bash
npm install
npm run test:rules                                   # 13 ta xavfsizlik testi (emulyatorda)
node scripts/seed.mjs --key ./serviceAccount.json --admin siz@gmail.com
npx firebase deploy                                  # rules + hosting
```

## Ma’lum cheklovlar (pilot)

- Kunlik limit — “oxirgi 24 soat” oynasi (kalendar kuni emas): 5 ta e’lon, 20 ta qiziqish.
- Storage’ga rasm yuklash hajm/tur bo‘yicha cheklangan, lekin soni bo‘yicha emas (Cloud Functions ishlatilmagan). E’lon yaratilmasa, rasm Storage’da qoladi — admin Console’dan tozalashi mumkin.
- Kutilayotgan (pending) e’lon rasmi tasodifiy nomli ochiq URL’da turadi (ro‘yxatlarda ko‘rinmaydi).
- Ro‘yxatlar bir martada 300 ta (admin — 1000 ta) yozuvgacha yuklanadi; pilot uchun yetarli.
- Shaxsga doir ma’lumotlarni O‘zbekistonda saqlash talabi — `docs/QOLLANMA.md` oxiriga qarang.
