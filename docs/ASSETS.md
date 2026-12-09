# Assets inventarizatsiyasi (0-bosqich)

Manba: `loyhalink_3.html` (492 qator, 116 KB).

## Natija qisqacha

| Tur | Soni | Nima qilindi |
|---|---|---|
| Base64 `data:` rasmlar | **0** | Prototipda base64 rasm yo‘q — ajratib olinadigan narsa topilmadi. |
| `<img>` (statik) | 0 | Prototipdagi yagona `<img>` JS shablon ichida edi (kartalar uchun). |
| CSS `background-image: url(...)` | 0 | Faqat gradientlar ishlatilgan; `url(#...)` lar SVG ichidagi gradient havolalari. |
| Inline SVG | 15 | **Inline qoldirildi** (logotip ×2, 3D personaj, 12 ta ikonka). |
| Tashqi rasmlar | 14 URL | Unsplash (pastda). Mahalliy fayl emas — yuklab olinmadi. |
| Tashqi shriftlar | 1 | Google Fonts (DM Sans, Manrope) — o‘zgarishsiz. |
| Yo‘qolgan mahalliy fayllar | **0** | Prototip hech qanday mahalliy faylga murojaat qilmaydi. |

## Inline SVG ro‘yxati (o‘z joyida qoldi)

1. Sarlavhadagi brend belgisi · 2. Footer brend belgisi
3. **3D personaj** (`.creator-figure`, gradientlar `bodyGrad`, `armGrad`, `headGrad`, `visorGrad`, `shineGrad`, `svgShadow` filtri)
4–6. Trust-strip ikonkalari (Loyihalar, Bilim bozori, Hamkorlik)
7–9. “Nega LOYHALINK?” kartalari ikonkalari
10–13. Moliyalashtirish turlari ikonkalari
14. Qidiruv ikonkasi (Marketplace, Loyihalar; Mutaxassislar uchun ham qo‘shildi) · 15. Menyu, “Mening sahifam”, Telegram, Email ikonkalari

Sfera, orbitalar, telefon maketi va suzuvchi kartalar — sof CSS (rasm emas).

## Yangi yaratilgan fayllar — `assets/images/`

| Fayl | Maqsad |
|---|---|
| `favicon.svg` | Brend belgisidan (gradient fon + oq “L↗”) yasalgan favicon. |
| `logo-mark.svg` | Brend belgisining oq varianti — admin panel va maxfiylik sahifasi sarlavhasida. |
| `placeholder-cover.svg` | Rasmsiz e’lonlar uchun to‘q muqova (prototipdagi `image-fallback` uslubida). |

## Tashqi rasmlar (Unsplash) — ro‘yxat, yuklab olinmagan

Prototipda demo ma’lumotlar uchun ishlatilgan. Endi ular faqat **NAMUNA seed** ma’lumotlarida (`scripts/seed.mjs`) `imageUrl` sifatida qoladi. Yuklanmasa, kartada avtomatik to‘q fon ko‘rsatiladi.

Mahsulotlar: `photo-1456324504439-367cee3b3c32`, `photo-1552664730-d307ca884978`, `photo-1460925895917-afdab827c52f`, `photo-1545235617-9465d2a55698`, `photo-1503676260728-1c00da094a0b`, `photo-1498050108023-c5249f4df085`
Loyihalar: `photo-1581092921461-eab62e97a780`, `photo-1573496359142-b8d87734a5a2`, `photo-1523240795612-9a054b0db644`, `photo-1558618666-fcd25c85cd64`, `photo-1507842217343-583bb7270b66`, `photo-1555507036-ab1f4038808a`
Eski forma “zaxira” rasmlari (endi ishlatilmaydi): `photo-1521737711867-e3b97375f902`, `photo-1498050108023-c5249f4df085`

To‘liq manzil shakli: `https://images.unsplash.com/<id>?auto=format&fit=crop&w=900&q=82`

> Agar namunalar uchun o‘z rasmlaringizni ishlatmoqchi bo‘lsangiz: fayllarni `assets/images/namuna/` ga qo‘ying va `scripts/seed.mjs` dagi `imageUrl` ni `assets/images/namuna/fayl.jpg` ga almashtiring.
