import oferta from './oferta.json';
import type { ArtKey } from '@/lib/art';
import { CONTACT, DELIVERY, money } from '@/lib/config';
import type { Lang } from '@/lib/types';

export type Block = {
  id?: string; h: string; p?: string[]; yes?: string[]; no?: string[]; /** Heading, text and, on the page about the shop, the thing on the shelf. */ steps?: [string, string, ArtKey?][]; art?: ArtKey;
  table?: { head: string[]; rows: string[][] }; faq?: [string, string][];
};
export type Doc = { title: string; accent: string; intro: string; description: string; blocks: Block[]; contacts?: boolean };

/* Terms and copy below are taken from the matching pages of zandn.uz (24.12.2026). */
const body = [['XS', '82–86', '62–66', '86–90'], ['S', '86–90', '66–70', '90–94'], ['M', '90–94', '70–76', '94–98'], ['L', '94–100', '76–82', '98–104'], ['XL', '100–106', '82–90', '104–110'], ['XXL / 2XL', '106–112', '90–98', '110–116'], ['3XL', '112–118', '98–106', '116–122']];
const legs = [['28', '70–72', '88–90'], ['29', '72–74', '90–92'], ['30', '74–77', '92–95'], ['31', '77–80', '95–98'], ['32', '80–83', '98–101'], ['33', '83–86', '101–104'], ['34', '86–89', '104–107'], ['36', '91–94', '109–112'], ['38', '96–99', '114–117']];
const feet = [['36', '23.0'], ['37', '23.5'], ['38', '24.5'], ['39', '25.0'], ['40', '25.5'], ['41', '26.5'], ['42', '27.0'], ['43', '28.0'], ['44', '28.5'], ['45', '29.5']];
const prices = () => ({ uz: money(DELIVERY.price, 'uz').replace(/\u00a0/g, ' '), ru: money(DELIVERY.price, 'ru').replace(/\u00a0/g, ' ') });
const offer = (lang: Lang): Block[] => oferta[lang].map((s) => ({ h: s.h, p: s.p }));

const uz = (price = prices()): Record<string, Doc> => ({
  yetkazish: {
    title: 'Yetkazish', accent: 'va to‘lov', intro: 'Yetkazish narxi, muddati va to‘lov usullari.',
    description: `O‘zbekiston bo‘ylab yetkazish ${price.uz}, 1 000 000 so‘mdan yuqori xaridga bepul. To‘lov: Payme, Click, naqd yoki 3, 6, 12 oyga bo‘lib to‘lash.`,
    blocks: [
      { h: 'Buyurtma yo‘li', steps: [['Rasmiylashtirish', 'Model, o‘lcham va to‘lov usulini tanlaysiz.'], ['Tasdiqlash', 'Operator bir ish kuni ichida buyurtma ma’lumotlarini tekshiradi.'], ['Sifat nazorati', 'Mahsulot Xitoydagi hamkorimizda jo‘natishdan oldin tekshiriladi.'], ['Yo‘lda', 'Buyurtma kuzatuv bilan O‘zbekistonga yuboriladi.'], ['Yetkazish', 'Kuryer buyurtmani ko‘rsatilgan manzilga olib boradi.'], ['Qabul qilish', 'Komplektni tekshirib, mahsulotni qabul qilasiz.']] },
      { h: 'Narx va muddat', table: { head: ['Hudud', 'Narx', 'O‘zbekistonga kelgach'], rows: [['Toshkent shahri', price.uz, '1–2 ish kuni'], ['Viloyatlar', price.uz, '2–4 ish kuni'], ['1 000 000 so‘mdan yuqori', 'Bepul', 'Hududga qarab']] }, p: ['Xitoydan kelish odatda 7–14 kun. Bayram, bojxona yoki yirik savdo mavsumida muddat uzayishi mumkin; bunday holatda oldindan xabar beramiz.'] },
      { h: 'To‘lov usullari', yes: ['Payme orqali onlayn to‘lov', 'Click orqali onlayn to‘lov', 'Naqd: mavjud hududlarda, mahsulotni olganda', 'Bo‘lib to‘lash: 3, 6 yoki 12 oy'] },
      { h: 'Bo‘lib to‘lash', p: ['Boshlang‘ich to‘lovsiz. Yakuniy summa va oylik to‘lov rasmiylashtirishdan oldin ko‘rsatiladi. Quyida 1 000 000 so‘mlik xarid misoli.'], table: { head: ['Muddat', 'Ustama', 'Oyiga', 'Jami'], rows: [['3 oy', '10%', '367 000 so‘m', '1 100 000 so‘m'], ['6 oy', '20%', '200 000 so‘m', '1 200 000 so‘m'], ['12 oy', '35%', '113 000 so‘m', '1 350 000 so‘m']] } },
    ],
  },
  qaytarish: {
    title: 'Qaytarish', accent: 'shartlari', intro: 'Mos kelmagan mahsulotni qabul qilgan kundan boshlab 14 kun ichida qaytarishingiz mumkin.',
    description: 'Mahsulotni 14 kun ichida qaytarish shartlari: yorliq va qadoq saqlangan bo‘lishi kerak, pul 3–5 ish kunida qaytariladi.',
    blocks: [
      { h: '14 kunlik kafolat', p: ['Tovar ko‘rinishi, yorliqlar va qadoq saqlangan bo‘lsa, sabab ko‘rsatmasdan ham qaytarish mumkin.'] },
      { h: 'Qaytarish jarayoni', steps: [['Biz bilan bog‘laning', 'Telegram orqali yozing yoki qo‘ng‘iroq qilib, buyurtmada ko‘rsatgan ism va telefon raqamingizni ayting.'], ['Sababni ko‘rsating', 'O‘lcham, rang, bichim yoki sifatdan nima mos kelmaganini ayting.'], ['Mahsulotni topshiring', 'Kuryer olib ketadi yoki topshirish joyini operator bilan kelishasiz.'], ['Pulni qaytarib oling', 'Tekshiruvdan keyin mablag‘ 3–5 ish kuni ichida qaytariladi.']] },
      { h: 'Qaytarish mumkin', yes: ['Mahsulot ishlatilmagan va yuvilmagan', 'Yorliq va etiketkasi saqlangan', 'Asl qadoq saqlangan', '14 kunlik muddat o‘tmagan', 'O‘lcham, rang yoki bichim mos kelmagan', 'Ishlab chiqarish nuqsoni aniqlangan'] },
      { h: 'Qaytarib bo‘lmaydi', no: ['Ichki kiyim va paypoq, gigiyena sababli', 'Mahsulot ishlatilgan yoki yuvilgan', 'Yorliq olib tashlangan yoki shikastlangan', 'Mijoz aybi bilan shikastlangan', 'Individual buyurtma asosida tayyorlangan', '14 kundan ortiq vaqt o‘tgan'] },
      { h: 'Qaytarish xarajati', p: ['Nuqsonli mahsulotni qaytarish xarajatini do‘kon to‘laydi. Shunchaki mos kelmagan mahsulotni qaytarish xarajatini xaridor to‘laydi.'] },
    ],
  },
  'olcham-jadvali': {
    title: 'O‘lcham', accent: 'jadvali', intro: 'O‘zingizni santimetr lenta bilan o‘lchang va jadvaldan mos qatorni toping.',
    description: 'Kiyim, shim, jinsi va poyabzal o‘lchamlari santimetrda. O‘zingizni qanday o‘lchash bo‘yicha qisqa yo‘riqnoma.',
    blocks: [
      { h: 'Kiyim', p: ['Ko‘krak: eng keng joyidan, qo‘ltiq ostidan aylantirib. Bel: kindikdan biroz yuqoridagi eng ingichka joyidan. Son: eng keng joyidan.'], table: { head: ['O‘lcham', 'Ko‘krak, sm', 'Bel, sm', 'Son, sm'], rows: body } },
      { h: 'Shim va jinsi', p: ['Yorliqdagi raqam (28–38) bel aylanasini dyuymda bildiradi; jadvalda u santimetrga o‘girilgan.'], table: { head: ['O‘lcham', 'Bel, sm', 'Son, sm'], rows: legs } },
      { h: 'Oyoq kiyim', p: ['Kechqurun qog‘oz ustida tik turib, tovon va eng uzun barmoq uchini belgilang, oradagi masofani o‘lchang. Ikki oyoqni o‘lchab, kattaroq natijani oling.'], table: { head: ['EU', 'Oyoq uzunligi, sm'], rows: feet } },
      { h: 'Savollar', faq: [['Ikki o‘lcham orasida bo‘lsam-chi?', 'Kattarog‘ini oling.'], ['Jadval har bir mahsulotga to‘g‘ri keladimi?', 'Bu umumiy yo‘riqnoma: bichimga qarab o‘lcham farq qilishi mumkin. Shubha bo‘lsa, buyurtmadan oldin operatorga yozing.'], ['O‘lcham to‘g‘ri kelmasa nima qilaman?', 'Mahsulotni olgan kundan boshlab 14 kun ichida qaytarishingiz mumkin: u ishlatilmagan, yorliqlari va qadog‘i saqlangan bo‘lishi kerak.']] },
    ],
  },
  haqida: {
    title: 'Har bir tafsilotda', accent: 'betakrorlik', intro: 'Z&N kiyim va garderob aksessuarlarini Xitoydan buyurtma asosida yetkazuvchi onlayn do‘kon.',
    description: 'Z&N haqida: buyurtma asosida kiyim, ikki bosqichli sifat nazorati va 14 kunlik qaytarish.',
    blocks: [
      { h: 'Qanday tanlaymiz', art: 'cloth', p: ['Har bir model bichim, mato va amaliylik bo‘yicha tanlanadi. Kundalik asosiy buyumlardan tortib, uslubingizni ifodalovchi aksessuarlargacha: tanlov sizniki.', 'Vazifamiz: ishonchli yetkazish, aniq kuzatuv va professional servis bilan puxta yig‘ilgan garderob taqdim etish.'] },
      { h: 'Bizning standartlarimiz', steps: [['Tekshirilgan ishlab chiqaruvchilar', 'Kiyim, poyabzal va aksessuarlarni faqat ishonchli fabrikalardan olamiz.', 'thread'], ['Ikki bosqichli sifat nazorati', 'Mato, tikuv, rang va komplekt jo‘natishdan oldin tekshiriladi.', 'loupe'], ['Buyurtma holati', 'Buyurtmangiz qaysi bosqichda ekanini operatordan istalgan vaqtda so‘rashingiz mumkin.', 'bell'], ['Qulay to‘lov', 'Payme, Click, naqd yoki 3, 6, 12 oyga bo‘lib to‘lash.', 'wallet'], ['14 kunlik qaytarish', 'Mos kelmagan mahsulotni shartlar asosida qaytarish mumkin.', 'box']] },
    ],
  },
  aloqa: {
    title: 'Biz bilan', accent: 'bog‘laning', intro: 'Kolleksiya, o‘lcham yoki buyurtma haqida savolingiz bo‘lsa, shaxsiy konsultantimiz yordam beradi.', contacts: true,
    description: `Z&N bilan aloqa: ${CONTACT.phone}, Telegram @${CONTACT.telegram}, Instagram @${CONTACT.instagram}. Yetkazish, o‘lcham va qaytarish bo‘yicha javoblar.`,
    blocks: [
      { id: 'savollar', h: 'Ko‘p so‘raladigan savollar', faq: [['Buyurtma necha kunda keladi?', 'O‘zbekistonga odatda 7–14 kunda keladi, keyin Toshkent bo‘ylab 1–2 ish kuni, viloyatlarga 2–4 ish kuni.'], ['Mahsulotni qaytarsam bo‘ladimi?', 'Ha, tovar ko‘rinishi, yorliq va qadoq saqlangan bo‘lsa, 14 kun ichida qaytariladi.'], ['O‘lchamni qanday tanlayman?', 'O‘lcham jadvalidan foydalaning yoki operatorga yozing, mos bichimni tekshirishga yordam beramiz.'], ['Buyurtmani qayerdan kuzataman?', `Buyurtma holati va trek-kodini operatordan so‘rang: Telegram @${CONTACT.telegram} yoki ${CONTACT.phone}.`]] },
    ],
  },
  oferta: { title: 'Ommaviy', accent: 'oferta', intro: 'Oxirgi yangilanish: 24.12.2026', description: 'Z&N onlayn do‘konining ommaviy ofertasi: buyurtma, narx va to‘lov, yetkazish, qaytarish, shaxsiy ma’lumotlar.', blocks: [...offer('uz'), { h: 'Sotuvchi rekvizitlari', p: [`Telefon: ${[CONTACT.phone, CONTACT.phone2].filter(Boolean).join(', ')}`, `Email: ${CONTACT.email}`, `Telegram: @${CONTACT.telegram}`] }] },
  maxfiylik: {
    title: 'Maxfiylik', accent: 'siyosati', intro: 'Qaysi ma’lumotlarni olamiz va ular nimaga kerak.', description: 'Z&N shaxsiy ma’lumotlardan faqat buyurtmani bajarish uchun foydalanadi.',
    blocks: [
      { h: 'Buyurtma ma’lumotlari', p: ['Buyurtma berganda ism, telefon, manzil va buyurtma tarkibini so‘raymiz. Ular faqat buyurtmani bajarish maqsadida ishlatiladi.', 'Ma’lumotlar uchinchi shaxslarga berilmaydi, bundan yetkazib berish xizmatlari mustasno.'] },
      { h: 'Brauzeringizda saqlanadigan ma’lumot', p: ['Savat, sevimlilar, tanlagan o‘lchamingiz va yuborgan buyurtmalaringiz ro‘yxati shu qurilmadagi brauzeringizda saqlanadi. Brauzer ma’lumotlarini tozalasangiz, ular ham o‘chadi.'] },
      { h: 'Sizning huquqingiz', p: ['Istalgan vaqtda ma’lumotlaringizni o‘chirishni so‘rashingiz mumkin.', `Buning uchun yozing: ${CONTACT.email} yoki Telegramda @${CONTACT.telegram}.`] },
    ],
  },
});

const ru = (price = prices()): Record<string, Doc> => ({
  yetkazish: {
    title: 'Доставка', accent: 'и оплата', intro: 'Стоимость и сроки доставки, способы оплаты.',
    description: `Доставка по Узбекистану ${price.ru}, от 1 000 000 сум бесплатно. Оплата: Payme, Click, наличные или рассрочка на 3, 6, 12 месяцев.`,
    blocks: [
      { h: 'Путь заказа', steps: [['Оформление', 'Вы выбираете модель, размер и способ оплаты.'], ['Подтверждение', 'Оператор проверяет детали заказа в течение рабочего дня.'], ['Контроль качества', 'Товар проверяется у партнёра в Китае перед отправкой.'], ['В пути', 'Заказ отправляется в Узбекистан с отслеживанием.'], ['Доставка', 'Курьер передаёт заказ по указанному адресу.'], ['Получение', 'Вы проверяете комплектность и принимаете товар.']] },
      { h: 'Стоимость и сроки', table: { head: ['Регион', 'Стоимость', 'После прибытия'], rows: [['Ташкент', price.ru, '1–2 рабочих дня'], ['Регионы', price.ru, '2–4 рабочих дня'], ['Заказ от 1 000 000 сум', 'Бесплатно', 'Зависит от региона']] }, p: ['Доставка из Китая обычно занимает 7–14 дней. В праздники, при задержках на таможне или в сезон распродаж срок может увеличиться; мы заранее уведомим вас.'] },
      { h: 'Способы оплаты', yes: ['Онлайн через Payme', 'Онлайн через Click', 'Наличные при получении, в доступных регионах', 'Рассрочка на 3, 6 или 12 месяцев'] },
      { h: 'Условия рассрочки', p: ['Без первоначального взноса. Итоговая сумма и ежемесячный платёж показываются до оформления. Ниже пример для покупки на 1 000 000 сум.'], table: { head: ['Срок', 'Наценка', 'В месяц', 'Итого'], rows: [['3 мес.', '10%', '367 000 сум', '1 100 000 сум'], ['6 мес.', '20%', '200 000 сум', '1 200 000 сум'], ['12 мес.', '35%', '113 000 сум', '1 350 000 сум']] } },
    ],
  },
  qaytarish: {
    title: 'Условия', accent: 'возврата', intro: 'Неподошедший товар можно вернуть в течение 14 дней со дня получения.',
    description: 'Как вернуть товар в течение 14 дней: сохраните ярлыки и упаковку, деньги вернутся за 3–5 рабочих дней.',
    blocks: [
      { h: 'Гарантия возврата 14 дней', p: ['Если сохранены товарный вид, ярлыки и упаковка, вернуть товар можно без объяснения причины.'] },
      { h: 'Как оформить возврат', steps: [['Свяжитесь с нами', 'Напишите в Telegram или позвоните и назовите имя и телефон, указанные в заказе.'], ['Укажите причину', 'Расскажите, что не подошло: размер, цвет, посадка или качество.'], ['Передайте товар', 'Его заберёт курьер, либо вы договоритесь с оператором, куда его привезти.'], ['Получите возврат', 'После проверки деньги возвращаются в течение 3–5 рабочих дней.']] },
      { h: 'Можно вернуть', yes: ['Товар не использовался и не стирался', 'Сохранены ярлыки и этикетки', 'Сохранена оригинальная упаковка', 'Не прошло 14 дней', 'Не подошли размер, цвет или посадка', 'Обнаружен производственный дефект'] },
      { h: 'Нельзя вернуть', no: ['Нижнее бельё и носки по гигиеническим причинам', 'Товар использовался или стирался', 'Ярлык удалён или повреждён', 'Повреждение по вине покупателя', 'Товар изготовлен по индивидуальному заказу', 'Прошло более 14 дней'] },
      { h: 'Кто оплачивает возврат', p: ['Возврат товара с дефектом оплачивает магазин. Обратную доставку товара, который просто не подошёл, оплачивает покупатель.'] },
    ],
  },
  'olcham-jadvali': {
    title: 'Таблица', accent: 'размеров', intro: 'Снимите мерки сантиметровой лентой и найдите свою строку в таблице.',
    description: 'Размеры одежды, брюк, джинсов и обуви в сантиметрах и короткая инструкция, как снять мерки.',
    blocks: [
      { h: 'Одежда', p: ['Грудь: по самой широкой части, под мышками. Талия: самое узкое место чуть выше пупка. Бёдра: по самой широкой части.'], table: { head: ['Размер', 'Грудь, см', 'Талия, см', 'Бёдра, см'], rows: body } },
      { h: 'Брюки и джинсы', p: ['Число на ярлыке (28–38) означает обхват талии в дюймах; в таблице он переведён в сантиметры.'], table: { head: ['Размер', 'Талия, см', 'Бёдра, см'], rows: legs } },
      { h: 'Обувь', p: ['Вечером встаньте на лист бумаги, отметьте пятку и кончик самого длинного пальца и измерьте расстояние. Измерьте обе стопы и берите больший результат.'], table: { head: ['EU', 'Длина стопы, см'], rows: feet } },
      { h: 'Вопросы', faq: [['Я между двумя размерами. Какой брать?', 'Берите больший.'], ['Подходит ли таблица для каждого товара?', 'Это общий ориентир: размер может отличаться в зависимости от кроя. Если сомневаетесь, напишите оператору до заказа.'], ['Что делать, если размер не подошёл?', 'Товар можно вернуть в течение 14 дней со дня получения, если он не был в использовании и сохранены ярлыки и упаковка.']] },
    ],
  },
  haqida: {
    title: 'Эксклюзивность в каждой', accent: 'детали', intro: 'Z&N: онлайн-магазин одежды и гардеробных аксессуаров, которые мы привозим из Китая под заказ.',
    description: 'О магазине Z&N: одежда под заказ, двойной контроль качества и возврат в течение 14 дней.',
    blocks: [
      { h: 'Как мы выбираем', art: 'cloth', p: ['Каждую модель мы выбираем по крою, ткани и практичности. От повседневных вещей до аксессуаров, которые выражают ваш стиль, выбор за вами.', 'Наша задача: предложить продуманный гардероб, надёжную доставку, прозрачное отслеживание и профессиональный сервис.'] },
      { h: 'Наши стандарты', steps: [['Проверенные производители', 'Одежду, обувь и аксессуары берём только у надёжных фабрик.', 'thread'], ['Двухэтапный контроль качества', 'Перед отправкой проверяем ткань, швы, цвет и комплектацию.', 'loupe'], ['Статус заказа', 'У оператора всегда можно узнать, на каком этапе ваш заказ.', 'bell'], ['Удобная оплата', 'Payme, Click, наличные или рассрочка на 3, 6, 12 месяцев.', 'wallet'], ['Возврат в течение 14 дней', 'Неподошедший товар можно вернуть при соблюдении условий.', 'box']] },
    ],
  },
  aloqa: {
    title: 'Свяжитесь', accent: 'с нами', intro: 'Персональный консультант поможет с коллекцией, размером и вашим заказом.', contacts: true,
    description: `Контакты Z&N: ${CONTACT.phone}, Telegram @${CONTACT.telegram}, Instagram @${CONTACT.instagram}. Ответы о доставке, размерах и возврате.`,
    blocks: [
      { id: 'savollar', h: 'Частые вопросы', faq: [['Сколько занимает доставка?', 'В Узбекистан обычно 7–14 дней, затем 1–2 рабочих дня по Ташкенту или 2–4 рабочих дня по регионам.'], ['Можно вернуть товар?', 'Да, в течение 14 дней при сохранении товарного вида, ярлыков и упаковки.'], ['Как выбрать размер?', 'Откройте таблицу размеров или напишите оператору, мы поможем проверить посадку.'], ['Где отслеживать заказ?', `Статус и трек-код подскажет оператор: Telegram @${CONTACT.telegram} или ${CONTACT.phone}.`]] },
    ],
  },
  oferta: { title: 'Публичная', accent: 'оферта', intro: 'Последнее обновление: 24.12.2026', description: 'Публичная оферта интернет-магазина Z&N: заказ, цена и оплата, доставка, возврат, персональные данные.', blocks: [...offer('ru'), { h: 'Реквизиты продавца', p: [`Телефон: ${[CONTACT.phone, CONTACT.phone2].filter(Boolean).join(', ')}`, `Email: ${CONTACT.email}`, `Telegram: @${CONTACT.telegram}`] }] },
  maxfiylik: {
    title: 'Политика', accent: 'конфиденциальности', intro: 'Какие данные мы получаем и зачем они нужны.', description: 'Z&N использует персональные данные только для исполнения заказа.',
    blocks: [
      { h: 'Данные заказа', p: ['При оформлении мы просим имя, телефон, адрес и состав заказа. Они используются только для исполнения заказа.', 'Данные передаются только службам, участвующим в оплате и доставке.'] },
      { h: 'Что хранится в вашем браузере', p: ['Корзина, избранное, выбранный размер и список отправленных заказов хранятся в браузере на этом устройстве. Если очистить данные браузера, они тоже удалятся.'] },
      { h: 'Ваши права', p: ['Вы можете запросить исправление или удаление своих данных.', `Напишите нам: ${CONTACT.email} или в Telegram @${CONTACT.telegram}.`] },
    ],
  },
});

/** The pages as the code has them. What the panel has rewritten is laid over them in lib/pages.ts. */
export const docsOf = (lang: Lang) => (lang === 'ru' ? ru() : uz());
export const DOC_SLUGS = ['yetkazish', 'qaytarish', 'olcham-jadvali', 'haqida', 'aloqa', 'oferta', 'maxfiylik'];
