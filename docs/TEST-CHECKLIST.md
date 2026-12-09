# LOYHALINK — test ro‘yxati

Har bir bandni bajarib, ✅ yoki ❌ belgilang. Sinov uchun **ikkita Google hisob** kerak: oddiy foydalanuvchi (A) va admin (B). Uchinchi hisob (C) — “begona” foydalanuvchi sifatida foydali.

## Avtomatik testlar (dasturchi uchun)

- [ ] `npm run test:rules` — 13/13 test o‘tadi (profil, pending-only, status himoyasi, 5/kun limit va 24 soatdan keyin tiklanishi, yopiq aloqa, qiziqishlar, saqlanganlar, Storage turi/hajmi/egasi).

---

## A. Oddiy foydalanuvchi

### Umumiy ko‘rinish (kirmasdan)
- [ ] Bosh sahifa dizayni prototip bilan bir xil: to‘q fon, binafsha gradientlar, 3D personaj, suzuvchi kartalar.
- [ ] Yuqorida (kompyuterda) va pastda (har qanday ekranda) **“Platforma pilot bosqichida, to‘lov qabul qilinmaydi.”** yozuvi ko‘rinadi.
- [ ] Marketplace, Loyihalar, Mutaxassislar bo‘limlarida faqat tasdiqlangan e’lonlar; namunalarda **NAMUNA** belgisi.
- [ ] Marketplace kategoriya sonlari to‘g‘ri (Barchasi 06, PowerPoint 01 ...).
- [ ] Qidiruv ishlaydi (masalan “notion” → 1 ta natija).
- [ ] Saralash: “Narx: arzonidan” → eng arzoni birinchi; loyihalarda “Muddati yaqinlari”.
- [ ] Kategoriya/yo‘nalish chiplari filtrlaydi (Loyihalar → Ekologiya, Mutaxassislar → Grafik dizayn).
- [ ] “Batafsil →” / “Loyihani ko‘rish →” oynasi ochiladi; Escape va fon bosilganda yopiladi.
- [ ] Kirmagan holda ♡ bosilsa — kirish oynasi chiqadi.
- [ ] Telefon (≤ 520px) ko‘rinishida menyu, kartalar va formalar to‘g‘ri joylashadi.
- [ ] Footer → “Maxfiylik siyosati” sahifasi ochiladi.

### Kirish va rozilik
- [ ] **Kirish** → rozilik oynasida qaysi ma’lumotlar saqlanishi yozilgan; maxfiylik siyosatiga havola bor.
- [ ] Katak belgilanmaguncha “Google orqali kirish” tugmasi **faol emas**.
- [ ] Google bilan kirgach, sarlavhada ismingiz chiqadi.
- [ ] Firestore Console → `users/{uid}`: name, email, photoURL, createdAt, consentAt, consentVersion bor.

### Formalar
- [ ] **Loyiha joylash**: barcha maydonlar (nom, yo‘nalish, yordam turi, muammo, maqsad, summa ixtiyoriy, muddat, jamoa nomi, aloqa, rasm). Yuborilgach “moderatsiyaga yuborildi” xabari.
- [ ] Muddatga o‘tgan sanani tanlab bo‘lmaydi; summa bo‘sh qoldirilsa ham yuboriladi.
- [ ] Rasm: `.gif` yoki 2 MB dan katta fayl → rad etiladi; `.txt` faylni `.png` deb nomlab tanlash → “Fayl mazmuni rasm formatiga mos emas”.
- [ ] **Mahsulot joylash**: mualliflik huquqi katagisiz yuborilmaydi; preview rasm majburiy.
- [ ] **Ko‘nikmamni taklif qilaman**: ko‘nikma, tajriba, teglar, aloqa.
- [ ] Yuborilgan e’lon **saytda darhol chiqmaydi** (pending).
- [ ] Nomga `<img src=x onerror=alert(1)>Test` yozib yuboring → hech qanday oyna chiqmaydi, “Test” sifatida saqlanadi.
- [ ] 6-e’lonni 24 soat ichida yuborishga urinish → “Kunlik limit tugadi …” xabari. Formada “Bugun yuborilgan: x / 5”.

### Saqlash, qiziqish, “Mening sahifam”
- [ ] ♡ → ♥ bo‘ladi; sahifani yangilagandan keyin ham saqlangan.
- [ ] E’lon oynasi ostidagi **Qiziqish bildirish** formasi yuboriladi → “Rahmat!” xabari.
- [ ] 📖 (Mening sahifam): profil, e’lonlar soni, saqlanganlar, bugungi limit.
- [ ] E’lonlar holati: **Ko‘rib chiqilmoqda / Tasdiqlangan / Rad etilgan + sabab**.
- [ ] Tasdiqlanmagan e’lonni “O‘chirish” mumkin; tasdiqlanganda bu tugma yo‘q.
- [ ] (C hisobi A ning tasdiqlangan loyihasiga qiziqish bildirgach) A “E’lonlarimga kelgan qiziqishlar”da C ning xabarini ko‘radi.
- [ ] “Chiqish” → hisobdan chiqadi.

### Xavfsizlik (brauzer konsoli orqali, ixtiyoriy)
- [ ] C hisobi A ning `projects/{id}/private/info` hujjatini o‘qiy olmaydi (permission-denied).
- [ ] Foydalanuvchi o‘z e’lonining `status` maydonini o‘zgartira olmaydi.
- [ ] `/admin` ga oddiy hisob bilan kirilsa — “Ruxsat yo‘q”, ma’lumotlar ko‘rinmaydi.

---

## B. Admin

- [ ] `/admin` → Google bilan kirish → panel ochiladi (email ADMIN ro‘yxatida yoki `admins/{email}` hujjati bor).
- [ ] Ruxsat etilmagan email bilan → “Ruxsat yo‘q”.
- [ ] **Statistika**: foydalanuvchilar, kutilmoqda, tasdiqlangan, rad etilgan, qiziqishlar; bo‘limlar bo‘yicha jadval.
- [ ] **Loyihalar / Mahsulotlar / Mutaxassislar**: standart filtr “Kutilmoqda”; holat filtri va qidiruv ishlaydi.
- [ ] **Ko‘rish**: barcha maydonlar, **yopiq aloqa ma’lumoti**, egasining hisobi (ism, email), rasm.
- [ ] **Tasdiqlash** → e’lon bosh sahifada paydo bo‘ladi.
- [ ] **Rad etish** → sababsiz yuborib bo‘lmaydi; foydalanuvchi sababni “Mening sahifam”da ko‘radi.
- [ ] **Tahrirlash** → o‘zgarish saqlanadi va saytda ko‘rinadi.
- [ ] **O‘chirish** → tasdiq so‘raladi; e’lon va uning rasmi o‘chadi.
- [ ] **Qiziqishlar**: qidiruv, tur filtri (loyiha/mahsulot/mutaxassis/platforma savoli), davr filtri (7/30 kun); o‘chirish.
- [ ] **Foydalanuvchilar**: ism/email bo‘yicha qidiruv, davr filtri; ro‘yxatdan o‘tgan sana, oxirgi kirish, rozilik versiyasi.
- [ ] “Savol yuborish” (FAQ) orqali kelgan xabar Qiziqishlar → “Platforma savollari” filtrida.
- [ ] Yangi moderatorni `admins` kolleksiyasiga qo‘shish → u qayta deploy’siz panelga kira oladi.

---

## Bosqichma-bosqich: har bosqichdan keyin nimani tekshirish

| Bosqich | Tekshiring |
|---|---|
| 1. Assets + tuzilma | Sahifa server orqali ochiladi, dizayn o‘zgarmagan, favicon chiqadi, konsolda xato yo‘q; config to‘ldirilmasa sariq ogohlantirish chiqadi. |
| 2. Auth | Rozilik oynasi, Google kirish, `users/{uid}` yaratilishi, sarlavhada ism, chiqish. |
| 3. Formalar | 3 ta forma + qiziqish; rasm tekshiruvi; XSS sinovi; 5/kun limit; hammasi `pending`. |
| 4. Ommaviy ro‘yxatlar | Faqat approved; filtr/qidiruv/saralash; batafsil oyna; ♡ saqlash; “Mening sahifam”. |
| 5. Admin panel | B bo‘limidagi barcha bandlar. |
| 6. Xavfsizlik qoidalari | `npm run test:rules`; A bo‘limidagi “Xavfsizlik” bandlari; Console → Rules Playground. |
