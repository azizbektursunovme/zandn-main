# Z&N onlayn do‘koni

Next.js 16 (App Router) sayti. Butun do‘kon bitta devor: kiyimlar shisha tokchalarda turadi, bosilganda kamera o‘sha buyumga yaqinlashadi. O‘zbekcha sahifalar ildizda (`/katalog`), ruschasi `/ru` ostida.

## Ishga tushirish

```
npm install
npm run dev
npm run build
npm run start
```

`npm run typecheck` kodni tekshiradi.

## Sozlamalar (`.env.local`)

| O‘zgaruvchi | Vazifasi | Standart |
| --- | --- | --- |
| `STORE_ORIGIN` | Mahsulotlar olinadigan do‘kon API manzili | `https://zandn.uz` |
| `NEXT_PUBLIC_SITE_URL` | Saytning ochiq manzili (canonical, sitemap, OG) | `https://zandn.uz` |
| `ORDER_API_URL` | Buyurtma yuboriladigan backend manzili | yo‘q |
| `ORDER_API_TOKEN` | Shu backend uchun `Bearer` token | yo‘q |
| `ORDER_STATUS_URL` | Buyurtma holati so‘raladigan manzil | yo‘q |
| `DATA_DIR` | `store.json` va yuklangan suratlar turadigan papka | `data` |
| `ADMIN_PASSWORD` | Panel paroli, kamida 10 belgi. Berilmasa, panel yopiq turadi | yo‘q |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob kaliti. Berilsa, ma’lumot va suratlar papkada emas, shu xotirada turadi | yo‘q |

Yangi sayt `zandn.uz` domeniga qo‘yilsa, `STORE_ORIGIN` eski do‘konning boshqa manziliga (masalan, subdomen) o‘zgartirilishi shart. Aks holda sayt o‘zidan mahsulot so‘raydi.

## Boshqaruv paneli

Manzili `/admin`. Parol `ADMIN_PASSWORD` dan olinadi, 14 kun eslab qolinadi. Parol almashtirilsa, hamma joyda qaytadan kirish so‘raladi. Har bir saqlash saytni darhol yangilaydi.

- **Mahsulotlar**: «+» bosib qo‘shish, tahrirlash, tartiblash, yashirish, nusxa olish, chegirma, o‘chirish. Surat brauzerning o‘zida fondan ajratiladi (`lib/cutout.ts`), tashqi xizmat ishlatilmaydi. 3D model, video, GIF yoki atrofidan olingan suratlar 360° aylanishga o‘tkaziladi (pastda). Eski do‘kon mahsuloti tahrirlansa, shu id bilan nusxasi ochiladi va API’dagi narx o‘rnini bosadi.
- **Sayt qismlari**: `lib/site.ts` dagi `SITE_PARTS`. Yangi qism qo‘shilsa, shu ro‘yxatga yozib, komponentda `on('kalit')` bilan o‘rang.
- **Matnlar, Do‘kon, Kolleksiya, Fikrlar, O‘chirilganlar**.

Kodi: `app/admin/`, `components/admin/`, `app/api/admin/`, `lib/session.ts` (kirish), `lib/clean.ts` (tekshirish), `lib/storage.ts` (xotira). `brands` ro‘yxatidagi brend nomi bor mahsulot saqlanmaydi. Ikki oynada bir vaqtda o‘zgartirilsa, eskirgan oynadagi saqlash rad etiladi.

## Tokchalarda nima turadi

Bosh sahifadagi har bir tokcha bitta bo‘limning birinchi buyumi, bosilganda o‘sha bo‘lim devori ochiladi. Bo‘limlar va ularning tartibi: `lib/sections.ts`.

Buyumlar uch joydan keladi:

1. **Do‘kon API’si.** Nom, narx, chegirma, o‘lcham, rang va qoldiq jonli do‘kondan olinadi, har 5 daqiqada yangilanadi. Faqat `content/catalog-policy.json` dagi `approved` ro‘yxatidagilar chiqadi.
2. **`data/store.json`.** Qo‘lda qo‘shilgan buyumlar, tokcha tartibi va sozlamalar. Fayl ixtiyoriy, bo‘lmasa sayt odatdagidek ishlaydi. Admin panel shu faylni boshqaradi.
3. **Namunalar** (`content/samples.json`). Tokcha bo‘sh turmasligi uchun namuna buyumlar. Narxi yo‘q, sotib olinmaydi, qidiruv tizimlariga berilmaydi. O‘chirilgan: paneldagi «Namuna buyumlar» tugmasi bilan qaytadi.

`data/store.json` ko‘rinishi:

```json
{
  "items": [
    {
      "id": "own-1", "slug": "kok-polo-1", "group": "polo",
      "name": { "uz": "Ko‘k polo", "ru": "Синее поло" },
      "price": 250000, "oldPrice": null, "stock": 5,
      "sizes": ["M", "L"], "colours": ["Ko‘k"],
      "images": [{ "src": "/products/own-1.webp", "w": 1300, "h": 1500, "kind": "studio" }]
    }
  ],
  "hidden": ["s-polo-1"],
  "order": { "polo": ["own-1", "s-polo-2"] },
  "settings": { "samples": false },
  "matches": { "own-1": ["zn-2253", "s-poyabzal-1"] },
  "drop": { "at": "2027-03-01T18:00:00+05:00", "title": { "uz": "Bahor", "ru": "Весна" }, "items": ["own-1"] },
  "reviews": [{ "id": "r1", "name": "Ism", "city": "Toshkent", "text": "…", "date": "2027-03-10", "product": "own-1", "photo": { "src": "/reviews/r1.webp", "w": 900, "h": 1200 } }]
}
```

Fayl buzilgan yoki yozuvi to‘liq bo‘lmasa, o‘sha yozuv tashlab ketiladi, sayt ishlashda davom etadi.


- `hidden`: tokchadan olib qo‘yiladigan do‘kon buyumlari va namunalar.
- `order`: bo‘lim ichidagi tartib. Birinchisi bosh sahifada ham turadi.
- `settings.samples`: `true` bo‘lsa, namunalar tokchaga qaytadi. Yozilmasa, ular ko‘rinmaydi.
- `colours`: `lib/colours.ts` dagi rang nomlari.
- `matches`: «Bunga mos keladi» ro‘yxati qo‘lda. Yozilmagan buyumga `lib/match.ts` bo‘lim va rangga qarab o‘zi tanlaydi.
- `drop`: belgilangan vaqtda ochiladigan kolleksiya. Vaqti kelguncha buyumlari ko‘rinmaydi va sotilmaydi, `/yangi` sahifasida qorong‘i tokcha va sanoq turadi. Yozilmasa, sahifa ham, havolasi ham yo‘q.
- `site`: o‘chirilgan qismlar, bo‘limlar, aloqa, yetkazish, to‘lov va qisqa yozuvlar. `docs`: panelda o‘zgartirilgan sahifalar. `trash`: o‘chirilganlar. `rev`: har saqlashda o‘sadigan raqam.
- `reviews`: faqat haqiqiy xaridorlarning fikri. Bo‘sh bo‘lsa, blok umuman chiqmaydi. `hidden: true` bitta fikrni yashiradi.

### `catalog-policy.json`

- `approved`: brendsiz, surati qo‘lda tekshirilgan mahsulotlar. Har birida tokcha surati, `group` (bo‘lim) va `country` (ishlab chiqarilgan mamlakat) ham shu yerda yoziladi.
- `rejected`: nomida brend yo‘q, lekin suratida begona brend belgisi bor mahsulotlar va sababi.
- `brands`: nomida shu so‘zlardan biri bo‘lsa, mahsulot tasdiqlangan bo‘lsa ham chiqmaydi.

Do‘konga yangi mahsulot qo‘shilganda:

1. `npm run catalog:review` tekshirilmagan brendsiz mahsulotlarni ko‘rsatadi.
2. Suratda begona brend yorlig‘i, logotipi yoki naqshi yo‘qligini ko‘zdan kechiring.
3. Suratlarni `public/products/` ga qo‘yib, mahsulotni `approved` ga yozing.
4. `npm run build` qiling va saytni qayta ishga tushiring.

`content/retired.json`: eski do‘kondagi, endi chiqmaydigan mahsulotlar manzillari. Ular katalogga yo‘naltiriladi.

## Suratlar

- **Tokcha surati**: shaffof fonli `.webp`, uzun tomoni 1500–1700 px, atrofida bo‘sh joysiz qirqilgan (buyum rasmning pastki chetiga tegib tursin). Shunda u tokchada to‘g‘ri turadi va kattalashganda tiniq qoladi.
- **`fit`** (0–1): buyum tokchaning qancha qismini egallashi. Kepka yoki kamar kabi mayda narsalar uchun kamaytiriladi.
- **360° aylanish, paneldan**: «+» → «3D model yoki video». 3D: GLB, GLTF, FBX, OBJ, USDZ, STL, PLY, 3MF, DAE, 3DS. Video: MP4, MOV, WebM. Yana GIF, 8 tadan ko‘p surat va bularning ZIP arxivi. Hammasi brauzerning o‘zida kadrlarga aylanadi (`components/admin/files.ts`, `model.ts`, `turn.ts`), xotirada `uploads/<id>/00.webp` … bo‘lib turadi va `/media/<id>/00.webp` dan beriladi. 3D faylning o‘zi saqlanmaydi, shuning uchun do‘konda 3D kutubxona yuklanmaydi.
- **360° aylanish, qo‘lda**: `public/spin/<id>/00.webp` … `35.webp` va buyumda `spin` maydoni: `base` (papka), `count` (rasmlar soni), `w`, `h` (bitta rasm o‘lchami), `at` (kadrning tokcha suratiga nisbatan chap, yuqori, en va bo‘yi).
- **Rasmni almashtirganda** yangi fayl nomi bering (masalan, `…-2.webp`), chunki brauzerlar eskisini eslab qoladi. `public/` ga rasm qo‘shilgach, saytni qayta ishga tushiring.
- **Boshqa sahifalardagi buyumlar** (telefon, konvert, quti va hokazo): `public/stage/art/`, ro‘yxati `lib/art.ts` da. «Biz haqimizda» sahifasida qaysi matn yonida qaysi buyum turishi `content/docs.ts` da yoziladi.
- **Ulashish surati** ixtiyoriy: `public/og/<id>.jpg`, 1200×630.

## Buyurtmalar

Savat va sevimlilar xaridorning brauzerida saqlanadi. `POST /api/order` narxlarni do‘kon katalogidan qayta hisoblaydi, brauzerdan kelgan narxga ishonmaydi. Namunani buyurtma qilib bo‘lmaydi.

- `ORDER_API_URL` berilgan bo‘lsa, buyurtma JSON ko‘rinishida shu manzilga boradi. Javobdagi `number` yoki `id` xaridorga buyurtma raqami sifatida ko‘rsatiladi. Buyurtma qabul qilinmasa, backend 2xx bo‘lmagan javob qaytarishi shart, aks holda xaridor buyurtma o‘tdi deb o‘ylaydi.
- Berilmagan bo‘lsa, xaridor tayyor matnni Telegramda operatorga o‘zi yuboradi. Sayt buni «Bitta qadam qoldi» deb ko‘rsatadi.

Yuboriladigan JSON maydonlari: `key` (takror yuborilganini aniqlash uchun), `kind`, `fullName`, `phone`, `delivery` (yetkazib berish kerakmi, `true`/`false`), `region` va `address` (faqat yetkazish kerak bo‘lsa), `comment`, `payment`, `instalment`, `subtotal` (mahsulotlar narxi, yetkazishsiz), `items[] { productId, quantity, size, color, price }`.

**Buyurtma holati.** `/buyurtmalarim` shu brauzerdan yuborilgan buyurtmalarni ko‘rsatadi (ism va telefon saqlanmaydi). `ORDER_STATUS_URL` berilsa, sayt unga `?key=<buyurtma kaliti>` bilan murojaat qiladi va `{"status": "new" | "confirmed" | "checked" | "shipped" | "courier" | "delivered"}` javobini kutadi. Berilmasa, xaridor operatordan so‘raydi, sayt holatni o‘zidan to‘qimaydi.

## Dizayn tizimi

Barcha rang, harf, oraliq, vaqt va yorug‘lik qiymatlari `app/tokens.css` da. Ko‘rinishi `/dizayn` sahifasida (qidiruvga berilmaydi): ranglar, harflar, tugmalar, harakat, buyumlar, kun va tun, kolleksiya ochilishi.

Devor yorug‘ligi xaridorning soatiga qarab o‘zgaradi (`lib/light.ts` `--h` ni qo‘yadi, qolganini `tokens.css` hisoblaydi).

## Eski sayt havolalari

`/katalog?kategoriya=…`, `?lang=ru`, `/savat` va `/brend` yangi sahifalarga yo‘naltiriladi (`proxy.ts`, `next.config.ts`). Mahsulot manzillari o‘zgarmagan.

## Matnlar

- `lib/dict.ts`: interfeys matnlari (uz va ru).
- `content/docs.ts`, `content/oferta.json`: ma’lumot sahifalari.
- `lib/config.ts`: aloqa, yetkazish narxi va muddati, viloyatlar, to‘lov usullari.

## Boshqa sahifalar

`components/show/` ichida: `Journey` (Biz haqimizda), `ContactWall` (Aloqa), `Route` (buyurtma yo‘li), `SizeFinder` (o‘lcham topish), `Parcel` (buyurtmani qutiga solish), `Prop` (tokchadagi bitta buyum). Xarita `components/DeliveryMap.tsx`, tugmalarning kursorga javobi `components/Touch.tsx`. Ko‘rinishi `app/show.css` da. Matnlar va jadvallar `content/docs.ts` dan o‘qiladi, o‘lcham topish ham o‘sha jadval bilan ishlaydi.

`Outfit` (`/obraz`, obraz yig‘ish), `Drop` (`/yangi`), `components/Orders.tsx`, `components/Voices.tsx` (fikrlar), `components/ShareDialog.tsx` va `lib/card.ts` (do‘stga yuboriladigan rasm). Ko‘rinishi `app/more.css` da.

## Kamera

`components/stage/` ichida. `Stage` sahifalar orasida yo‘qolmaydigan devor, `moves.ts` yaqinlashish va uzoqlashish harakati, `Closeup` bitta buyum, `Spin` 360° aylanish (buyum ostidagi tutqich bilan), `useDrag` buyumni qo‘l yoki sichqoncha bilan surib yonidagisiga o‘tish (devor, bitta buyum, obraz tokchalari), `Loupe` lupa, `useTilt` telefon qiyshayganda buyumning og‘ishi, `Goes` mos buyumlar. Tashqi animatsiya kutubxonasi yo‘q, brauzerning o‘zi ishlatiladi. Tizimda «harakatni kamaytirish» yoqilgan bo‘lsa, sahifalar kamerasiz almashadi.

Xarita shakllari: [svg-maps](https://github.com/VictorCazanave/svg-maps), CC BY 4.0.

## Vercel

Loyiha: `zandn-main`, manzil https://zandn-main.vercel.app. Yangilash: shu papkada `vercel deploy --prod --yes`. `NEXT_PUBLIC_SITE_URL` berilmasa, sayt Vercel bergan manzilni (domen ulansa, domenni) ishlatadi. zandn.uz shu loyihaga ulansa, `STORE_ORIGIN` eski do'konning yangi manzilini ko'rsatishi shart. Vercel'da doimiy disk yo'q, shuning uchun panel saqlashi uchun yopiq (private) Blob xotira ulanadi va `ADMIN_PASSWORD` beriladi. `data/` papkasi joylashga kirmaydi.
