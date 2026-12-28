import type { Lang } from './types';

const uz = {
  skip: 'Asosiy qismga o‘tish',
  nav: { catalog: 'Katalog', order: 'Buyurtma', about: 'Biz haqimizda', contact: 'Aloqa' },
  ui: {
    home: 'Bosh sahifa', search: 'Qidiruv', wishlist: 'Sevimlilar', cart: 'Savat', menu: 'Menyu', close: 'Yopish', language: 'Til', prev: 'Oldingi', next: 'Keyingi',
    addLong: 'Savatga qo‘shish', added: 'Savatga qo‘shildi', oneClick: 'Bir bosishda olish', chooseSize: 'O‘lchamni tanlang', size: 'O‘lcham', colour: 'Rang',
    qty: 'Soni', less: 'Kamaytirish', more: 'Ko‘paytirish', remove: 'O‘chirish', fav: 'Sevimlilarga qo‘shish', all: 'Hammasi',
    soldOut: 'Hozircha yo‘q', openMenu: 'Menyuni ochish', mySize: 'eslab qolingan o‘lchamingiz', pieces: 'ta buyum',
  },
  outfit: {
    title: 'Obraz yig‘ing', intro: 'Tokchalarni suring, kiyimlar almashadi. Yoqqanini bir bosishda savatga soling.', build: 'Obraz yig‘ish', shuffle: 'Boshqa obraz', put: 'Savatga', total: 'Jami',
    parts: { ust: 'Ustki kiyim', past: 'Shim', poyabzal: 'Poyabzal' }, samples: 'Namunalar narxga qo‘shilmaydi va savatga tushmaydi.', none: 'Bu obrazda hozir sotuvdagi buyum yo‘q. Tokchani suring yoki shunga o‘xshashini so‘rang.',
    description: 'Ustki kiyim, shim va poyabzalni tokchalarda almashtirib, o‘z obrazingizni yig‘ing va bir bosishda savatga soling.',
  },
  share: {
    title: 'Do‘stga yuborish', post: 'Post', story: 'Story', making: 'Rasm tayyorlanmoqda', failed: 'Rasm tayyorlanmadi. Havolani yuborishingiz mumkin.', send: 'Yuborish', save: 'Rasmni saqlash', copy: 'Havolani nusxalash', copied: 'Nusxalandi',
    text: 'Qara, senga yoqadimi?', outfit: 'Mening obrazim', picture: 'Yuboriladigan rasm',
  },
  drop: {
    left: 'Ochilishigacha', units: ['kun', 'soat', 'daqiqa', 'soniya'], opened: 'Kolleksiya ochildi', dark: 'Chiroqlar belgilangan vaqtda birin-ketin yonadi.', light: 'Buyumni bosing, kamera yaqinlashadi.', remind: 'Ochilganda xabar bering', soon: 'Tez orada',
    ask: 'Assalomu alaykum! Yangi kolleksiya ochilganda menga xabar bering:',
  },
  orders: {
    title: 'Buyurtmalarim', text: 'Shu qurilmadan yuborgan buyurtmalaringiz.', empty: 'Bu yerda hali buyurtma yo‘q', emptyText: 'Buyurtma berganingizdan so‘ng u shu sahifada ko‘rinadi. Boshqa qurilmadan yuborgan bo‘lsangiz, holatini operatordan so‘rang.',
    steps: [['Buyurtma', ''], ['Tasdiqlandi', ''], ['Sifat nazorati', ''], ['Yo‘lda', ''], ['Kuryerda', ''], ['Topshirildi', '']], ask: 'Holatini so‘rash', unknown: 'Keyingi bosqichni operator aytadi. Telegramdagi xabarni yuborganingizga ishonch hosil qiling.', viaApi: 'Operator bir ish kuni ichida bog‘lanadi.',
    remove: 'Ro‘yxatdan o‘chirish', number: 'Buyurtma', from: 'Sana', message: 'Assalomu alaykum! Buyurtmam qaysi bosqichda ekanini aytib bera olasizmi?', footer: 'Buyurtma holati',
  },
  reviews: { title: 'Xaridorlar fikri', photo: 'Xaridor surati' },
  stage: {
    tagline: 'Har bir tafsilotda betakrorlik', pick: 'Bo‘limni tanlang', everything: 'Barcha tokchalar', around: 'Yonidagi buyumlar', details: 'Batafsil', made: 'Buyurtma asosida, O‘zbekistonga 7–14 kunda',
    sample: 'Namuna', sampleText: 'Namuna: bu buyum hozir sotuvda yo‘q. Shunga o‘xshashini operatordan so‘rang.', sampleAsk: 'Telegramda so‘rash', views: 'Ko‘rinishlar', studio: 'Tokchada', other: 'Boshqa rang',
    turn: 'Aylantirish uchun suring', loupe: 'Matoni yaqindan ko‘rish', loupeOn: 'Linzani suring', tilt: 'Telefonni qiyshaytirib ko‘ring', goes: 'Bunga mos keladi', notify: 'Kelganda xabar bering', turnKeys: 'aylantirish uchun chap va o‘ng tugmalarni bosing', split: ['yoki 3 oyga bo‘lib: oyiga', 'gacha, jami'], filter: 'Filtr', none: 'Bu tokchalar hozircha bo‘sh', noneText: 'Yangi buyumlar tez orada qo‘yiladi. Boshqa bo‘limni ko‘ring.',
  },
  map: {
    title: 'Toshkentdan', accent: 'eshigingizgacha', text: 'Viloyatingizni tanlang: buyurtma O‘zbekistonga kelgach, qancha vaqtda va qanchaga yetib borishini ko‘rsatamiz.',
    pick: 'Viloyatni tanlang', days: 'O‘zbekistonga kelgach', dayUnit: 'ish kuni', price: 'Yetkazish narxi', free: 'dan bepul', lead: 'Tayyorlash va yo‘l', leadUnit: 'kun',
    note: 'Bayram, bojxona yoki katta savdo mavsumida muddat uzayishi mumkin, bu haqda oldindan xabar beramiz.', credit: 'Xarita: svg-maps, CC BY 4.0',
  },
  footer: {
    blurb: 'Har bir tafsilotda betakrorlik. Kiyimlar buyurtma asosida, O‘zbekiston bo‘ylab yetkazish bilan.',
    shop: 'Do‘kon', help: 'Xaridorlarga', contact: 'Aloqa', delivery: 'Yetkazish va to‘lov', returns: 'Qaytarish', sizes: 'O‘lcham jadvali', faq: 'Savol-javob',
    offer: 'Ommaviy oferta', privacy: 'Maxfiylik', rights: 'Barcha huquqlar himoyalangan.',
  },
  cart: {
    title: 'Savat', empty: 'Savat hozircha bo‘sh', emptyText: 'Yoqqan buyumni tanlang, o‘lchamini belgilang, u shu yerda turadi.', go: 'Katalogga o‘tish', total: 'Jami', apart: 'Yetkazib berish narxi bu summaga kirmagan.',
    checkout: 'Rasmiylashtirish', left: 'Bepul yetkazishgacha yana', reached: 'Yetkazish bepul', gone: 'Endi mavjud emas',
  },
  search: { placeholder: 'Masalan: jinsi, oq shim', none: 'Hech narsa topilmadi', noneText: 'Boshqa so‘z bilan urinib ko‘ring yoki katalogni oching.' },
  finder: { measure: ['Ko‘krak aylanasi', 'Bel aylanasi', 'Oyoq uzunligi'], unit: 'sm', pull: 'Lentani o‘z o‘lchamingizgacha suring', yours: 'Sizning o‘lchamingiz', keep: 'Shu o‘lchamni eslab qolish', kept: 'Eslab qolindi. Buyumlarda shu o‘lcham tanlangan bo‘ladi.' },
  wish: { title: 'Sevimlilar', empty: 'Hali hech narsa saqlanmagan', text: 'Buyumni ochib, yurakchani bossangiz, u shu yerda saqlanadi.' },
  catalog: {
    category: 'Bo‘lim', price: 'Narx, so‘m', from: 'dan', to: 'gacha', size: 'O‘lcham', colour: 'Rang', saleOnly: 'Faqat chegirmadagilar', sort: 'Saralash',
    sorts: { yangi: 'Tokcha tartibida', arzon: 'Avval arzon', qimmat: 'Avval qimmat' }, reset: 'Tozalash', filters: 'Filtrlar', show: 'Ko‘rsatish', none: 'Bu filtrga mos model yo‘q',
    noneText: 'Filtrlardan birini olib tashlang yoki hammasini tozalang.',
  },
  product: {
    sizeGuide: 'O‘lcham jadvali', tabs: ['Tavsif', 'Xususiyatlar', 'Yetkazish va qaytarish'], sku: 'Artikul', country: 'Ishlab chiqarilgan', othersNote: 'Boshqa ranglar mavjudligini operatordan so‘rang.',
    category: 'Bo‘lim', availability: 'Mavjudligi', availabilityValue: 'Buyurtma asosida, O‘zbekistonga 7–14 kunda', ask: 'O‘lcham bo‘yicha savol bormi? Telegramda yozing',
    points: ['Buyurtmangizdan so‘ng O‘zbekistonga 7–14 kunda keladi', 'Jo‘natishdan oldin buyumingiz suratini yuboramiz', '14 kun ichida qaytarish mumkin'],
  },
  checkout: {
    how: 'Qanday buyurtma beriladi', byTelegram: 'Telegramda yozish',
    steps: [['Buyum va o‘lchamni tanlang', 'Tokchadagi buyumni oching, o‘lchamini belgilang va savatga qo‘shing.'], ['Manzilingizni yozing', 'Savatda buyum bo‘lsa, ism, telefon, manzil va to‘lov usuli shu sahifada so‘raladi.'], ['Tayyor matnni Telegramda yuboring', 'Operator bir ish kuni ichida bog‘lanib tasdiqlaydi. Buyurtma O‘zbekistonga 7–14 kunda keladi.']],
    title: 'Buyurtmani', accent: 'rasmiylashtirish', contact: 'Kim qabul qiladi', deliver: 'Yetkazib berish', deliverYes: 'Yetkazib berish ham kerak', deliverNo: 'Qanday olishingizni operator bilan kelishasiz.', payment: 'To‘lov usuli', name: 'Ism va familiya', phone: 'Telefon', region: 'Viloyat yoki shahar', regionPick: 'Tanlang',
    street: 'Manzil', streetHint: 'Tuman, ko‘cha, uy, xonadon', comment: 'Izoh', optional: 'ixtiyoriy', summary: 'Buyurtmangiz', submit: 'Buyurtma berish', sending: 'Yuborilmoqda',
    agree: 'Tugmani bosib, siz', agreeLink: 'oferta shartlariga', agreeEnd: 'rozilik bildirasiz.', monthly: 'Oyiga', withMarkup: 'Ustama bilan jami',
    errors: { name: 'Ismingizni yozing', phone: 'Telefon raqamini to‘liq kiriting', region: 'Viloyatni tanlang', address: 'Manzilni yozing', cart: 'Savat bo‘sh yoki mahsulot tugagan', gone: 'bu buyum yoki o‘lcham endi yo‘q. Uni savatdan olib tashlab, qayta yuboring.', price: 'Narx yangilangan. Rozi bo‘lsangiz, yana bir marta bosing: endi jami', network: 'Aloqa uzildi. Qayta urinib ko‘ring yoki qo‘ng‘iroq qiling.' },
    doneTitle: 'Buyurtma', doneAccent: 'qabul qilindi', doneText: 'Operator bir ish kuni ichida bog‘lanib, buyurtmani tasdiqlaydi.', number: 'Buyurtma raqami',
    tgTitle: 'Bitta qadam', tgAccent: 'qoldi', tgText: 'Buyurtma matni tayyor. Uni Telegramda operatorga yuboring, shundan keyin buyurtma qabul qilinadi.', tgSend: 'Telegramda yuborish', tgCopy: 'Matnni nusxalash', tgCopied: 'Nusxalandi', edit: 'O‘zgartirish', tgCall: 'Yoki qo‘ng‘iroq qiling', back: 'Do‘konga qaytish',
    quickText: 'Ism va telefon raqamingizni qoldiring, qolganini operator so‘rab oladi.', quickSubmit: 'So‘rov yuborish',
  },
  errors: { title: 'Sahifa', accent: 'topilmadi', text: 'Havola eskirgan yoki mahsulot sotuvdan olingan bo‘lishi mumkin.', load: 'Katalog hozir yuklanmadi', loadText: 'Bir daqiqadan so‘ng qayta urinib ko‘ring yoki Telegramda yozing.', retry: 'Qayta urinish' },
};

const ru: typeof uz = {
  skip: 'Перейти к содержанию',
  nav: { catalog: 'Каталог', order: 'Заказ', about: 'О нас', contact: 'Контакты' },
  ui: {
    home: 'Главная', search: 'Поиск', wishlist: 'Избранное', cart: 'Корзина', menu: 'Меню', close: 'Закрыть', language: 'Язык', prev: 'Назад', next: 'Вперёд',
    addLong: 'В корзину', added: 'Добавлено в корзину', oneClick: 'Купить в 1 клик', chooseSize: 'Выберите размер', size: 'Размер', colour: 'Цвет',
    qty: 'Количество', less: 'Меньше', more: 'Больше', remove: 'Удалить', fav: 'Добавить в избранное', all: 'Все',
    soldOut: 'Нет в наличии', openMenu: 'Открыть меню', mySize: 'ваш сохранённый размер', pieces: 'шт.',
  },
  outfit: {
    title: 'Соберите образ', intro: 'Листайте полки, вещи меняются. Понравилось: положите всё в корзину одним нажатием.', build: 'Собрать образ', shuffle: 'Другой образ', put: 'В корзину', total: 'Итого',
    parts: { ust: 'Верх', past: 'Брюки', poyabzal: 'Обувь' }, samples: 'Образцы не входят в сумму и не попадают в корзину.', none: 'В этом образе пока нет вещей в продаже. Полистайте полку или спросите о похожих.',
    description: 'Меняйте верх, брюки и обувь на полках, соберите свой образ и положите его в корзину одним нажатием.',
  },
  share: {
    title: 'Отправить другу', post: 'Пост', story: 'Сторис', making: 'Готовим картинку', failed: 'Картинка не получилась. Можно отправить ссылку.', send: 'Отправить', save: 'Сохранить картинку', copy: 'Скопировать ссылку', copied: 'Скопировано',
    text: 'Смотри, как тебе?', outfit: 'Мой образ', picture: 'Картинка для отправки',
  },
  drop: {
    left: 'До открытия', units: ['дн.', 'ч.', 'мин.', 'сек.'], opened: 'Коллекция открыта', dark: 'В назначенное время лампы загорятся одна за другой.', light: 'Нажмите на вещь, и камера приблизится.', remind: 'Сообщить об открытии', soon: 'Скоро',
    ask: 'Здравствуйте! Сообщите мне, когда откроется новая коллекция:',
  },
  orders: {
    title: 'Мои заказы', text: 'Заказы, отправленные с этого устройства.', empty: 'Здесь пока нет заказов', emptyText: 'После оформления заказ появится на этой странице. Если вы заказывали с другого устройства, статус подскажет оператор.',
    steps: [['Заказ', ''], ['Подтверждён', ''], ['Контроль качества', ''], ['В пути', ''], ['У курьера', ''], ['Получен', '']], ask: 'Узнать статус', unknown: 'Следующий этап подскажет оператор. Проверьте, что сообщение в Telegram отправлено.', viaApi: 'Оператор свяжется в течение рабочего дня.',
    remove: 'Убрать из списка', number: 'Заказ', from: 'Дата', message: 'Здравствуйте! Подскажите, пожалуйста, на каком этапе мой заказ?', footer: 'Статус заказа',
  },
  reviews: { title: 'Отзывы покупателей', photo: 'Фото покупателя' },
  stage: {
    tagline: 'Эксклюзивность в каждой детали', pick: 'Выберите раздел', everything: 'Все полки', around: 'Соседние вещи', details: 'Подробнее', made: 'Под заказ, в Узбекистан за 7–14 дней',
    sample: 'Образец', sampleText: 'Образец: этой вещи сейчас нет в продаже. О похожих спросите у оператора.', sampleAsk: 'Спросить в Telegram', views: 'Виды', studio: 'На полке', other: 'Другой цвет',
    turn: 'Потяните, чтобы повернуть', loupe: 'Рассмотреть ткань', loupeOn: 'Двигайте линзу', tilt: 'Наклоните телефон', goes: 'С этим сочетается', notify: 'Сообщить, когда появится', turnKeys: 'поворачивается стрелками влево и вправо', split: ['или в рассрочку на 3 мес.: до', 'в месяц, всего'], filter: 'Фильтр', none: 'Эти полки пока пусты', noneText: 'Скоро здесь появятся новые вещи. Посмотрите другой раздел.',
  },
  map: {
    title: 'Из Ташкента', accent: 'до вашей двери', text: 'Выберите регион: покажем, за сколько дней и за какую сумму заказ доедет после прибытия в Узбекистан.',
    pick: 'Выберите регион', days: 'После прибытия в Узбекистан', dayUnit: 'рабочих дня', price: 'Стоимость доставки', free: 'и больше: бесплатно', lead: 'Подготовка и путь', leadUnit: 'дней',
    note: 'В праздники, при задержках на таможне или в сезон распродаж срок может увеличиться, мы предупредим заранее.', credit: 'Карта: svg-maps, CC BY 4.0',
  },
  footer: {
    blurb: 'Эксклюзивность в каждой детали. Одежда под заказ с доставкой по Узбекистану.',
    shop: 'Магазин', help: 'Покупателям', contact: 'Контакты', delivery: 'Доставка и оплата', returns: 'Возврат', sizes: 'Таблица размеров', faq: 'Вопросы и ответы',
    offer: 'Публичная оферта', privacy: 'Конфиденциальность', rights: 'Все права защищены.',
  },
  cart: {
    title: 'Корзина', empty: 'Корзина пока пуста', emptyText: 'Выберите вещь и размер, и она появится здесь.', go: 'Перейти в каталог', total: 'Итого', apart: 'Стоимость доставки в сумму не входит.',
    checkout: 'Оформить заказ', left: 'До бесплатной доставки', reached: 'Доставка бесплатно', gone: 'Больше не продаётся',
  },
  search: { placeholder: 'Например: джинсы, белые брюки', none: 'Ничего не нашлось', noneText: 'Попробуйте другое слово или откройте каталог.' },
  finder: { measure: ['Обхват груди', 'Обхват талии', 'Длина стопы'], unit: 'см', pull: 'Потяните ленту до своей мерки', yours: 'Ваш размер', keep: 'Запомнить этот размер', kept: 'Запомнили. На вещах он будет выбран сразу.' },
  wish: { title: 'Избранное', empty: 'Пока ничего не сохранено', text: 'Откройте вещь и нажмите на сердечко, и она сохранится здесь.' },
  catalog: {
    category: 'Раздел', price: 'Цена, сум', from: 'от', to: 'до', size: 'Размер', colour: 'Цвет', saleOnly: 'Только со скидкой', sort: 'Сортировка',
    sorts: { yangi: 'Как на полке', arzon: 'Сначала дешевле', qimmat: 'Сначала дороже' }, reset: 'Сбросить', filters: 'Фильтры', show: 'Показать', none: 'Нет моделей под этот фильтр',
    noneText: 'Уберите один из фильтров или сбросьте все.',
  },
  product: {
    sizeGuide: 'Таблица размеров', tabs: ['Описание', 'Характеристики', 'Доставка и возврат'], sku: 'Артикул', country: 'Страна производства', othersNote: 'Наличие других цветов уточните у оператора.',
    category: 'Раздел', availability: 'Наличие', availabilityValue: 'Под заказ, в Узбекистан за 7–14 дней', ask: 'Вопрос по размеру? Напишите в Telegram',
    points: ['После заказа приходит в Узбекистан за 7–14 дней', 'Перед отправкой пришлём фото вашей вещи', 'Возврат в течение 14 дней'],
  },
  checkout: {
    how: 'Как сделать заказ', byTelegram: 'Написать в Telegram',
    steps: [['Выберите вещь и размер', 'Откройте вещь на полке, отметьте размер и добавьте в корзину.'], ['Укажите адрес', 'Когда в корзине есть вещь, здесь появятся поля для имени, телефона, адреса и способа оплаты.'], ['Отправьте готовый текст в Telegram', 'Оператор свяжется в течение рабочего дня и подтвердит заказ. В Узбекистан он приходит за 7–14 дней.']],
    title: 'Оформление', accent: 'заказа', contact: 'Кто получает', deliver: 'Доставка', deliverYes: 'Нужна доставка', deliverNo: 'Как забрать заказ, договоритесь с оператором.', payment: 'Способ оплаты', name: 'Имя и фамилия', phone: 'Телефон', region: 'Регион или город', regionPick: 'Выберите',
    street: 'Адрес', streetHint: 'Район, улица, дом, квартира', comment: 'Комментарий', optional: 'необязательно', summary: 'Ваш заказ', submit: 'Оформить заказ', sending: 'Отправляем',
    agree: 'Нажимая кнопку, вы принимаете', agreeLink: 'условия оферты', agreeEnd: '', monthly: 'В месяц', withMarkup: 'Итого с наценкой',
    errors: { name: 'Укажите имя', phone: 'Введите номер телефона полностью', region: 'Выберите регион', address: 'Укажите адрес', cart: 'Корзина пуста или товар закончился', gone: 'этой вещи или размера больше нет. Уберите её из корзины и отправьте ещё раз.', price: 'Цена обновилась. Если согласны, нажмите ещё раз: теперь всего', network: 'Нет соединения. Попробуйте ещё раз или позвоните нам.' },
    doneTitle: 'Заказ', doneAccent: 'принят', doneText: 'Оператор свяжется с вами в течение рабочего дня и подтвердит заказ.', number: 'Номер заказа',
    tgTitle: 'Остался', tgAccent: 'один шаг', tgText: 'Текст заказа готов. Отправьте его оператору в Telegram, после этого заказ будет принят.', tgSend: 'Отправить в Telegram', tgCopy: 'Скопировать текст', tgCopied: 'Скопировано', edit: 'Изменить', tgCall: 'Или позвоните', back: 'Вернуться в магазин',
    quickText: 'Оставьте имя и телефон, остальное уточнит оператор.', quickSubmit: 'Отправить заявку',
  },
  errors: { title: 'Страница', accent: 'не найдена', text: 'Возможно, ссылка устарела или товар снят с продажи.', load: 'Каталог сейчас не загрузился', loadText: 'Попробуйте через минуту или напишите нам в Telegram.', retry: 'Повторить' },
};

export type Dict = typeof uz;
export const dicts: Record<Lang, Dict> = { uz, ru };
export const dict = (lang: Lang) => dicts[lang];

/** 1 модель, 2 модели, 5 моделей. Uzbek has one form. */
export function models(n: number, lang: Lang) {
  if (lang === 'uz') return `${n} ta model`;
  const a = n % 10, b = n % 100;
  return `${n} ${a === 1 && b !== 11 ? 'модель' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'модели' : 'моделей'}`;
}
