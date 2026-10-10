import "server-only";
import type { Locale } from "@/lib/constants";
import type { LandingContent } from "./types";

const IMG = (id: string) => `https://images.unsplash.com/${id}?w=1400&q=75&auto=format&fit=crop`;

type Key = "stores" | "volunteers" | "organizations" | "about";

const ru: Record<Key, LandingContent> = {
  stores: {
    metaTitle: "Для магазинов и заведений",
    eyebrow: "Для магазинов, кафе, ресторанов и пекарен",
    title: "Передавайте излишки, а не списывайте их",
    lead: "Пригодные продукты с подходящим к концу сроком годности могут накормить людей. Публикуйте предложения за пару минут — проверенные благотворительные организации заберут их сами или с помощью волонтёров.",
    image: IMG("photo-1542838132-92c53300491e"),
    cta: { label: "Зарегистрировать магазин", href: "/register?role=donor" },
    secondary: { label: "Правила безопасности", href: "/safety" },
    featuresTitle: "Что даёт платформа",
    features: [
      { icon: "recycle", title: "Меньше утилизации", text: "Пригодные продукты уходят людям, а не на свалку. Это снижает объём отходов и затраты на вывоз." },
      { icon: "clock", title: "Пара минут на предложение", text: "Фото, количество, срок годности, условия хранения и окно получения — всё в одной форме." },
      { icon: "history", title: "Прозрачная история", text: "Каждая передача фиксируется: кто, что, когда и сколько получил. Удобно для внутренней отчётности." },
      { icon: "shield", title: "Безопасность под контролем", text: "Система не пропустит просроченные продукты, а спорные предложения проверит модератор." },
    ],
    stepsTitle: "Как начать",
    steps: [
      { title: "Регистрация", text: "Укажите название, ИНН, адрес и контактное лицо." },
      { title: "Проверка", text: "Администратор проверяет данные организации — до этого можно готовить черновики." },
      { title: "Публикация", text: "Добавьте продукты, подтвердите целостность упаковки, маркировку и условия хранения." },
      { title: "Передача", text: "Подтвердите бронь, выдайте продукты получателю или волонтёру и отметьте выдачу." },
    ],
    lists: [
      {
        title: "Можно передавать",
        tone: "ok",
        items: [
          "Продукты в заводской упаковке с сохранённой маркировкой",
          "Продукты в пределах срока годности (окно получения должно закончиться не позже даты на упаковке)",
          "Овощи, фрукты и выпечку без признаков порчи",
          "Охлаждённые и замороженные продукты, хранившиеся при требуемой температуре",
        ],
      },
      {
        title: "Нельзя передавать",
        tone: "no",
        items: [
          "Продукты с истёкшим сроком годности",
          "Продукты с повреждённой, вздутой или вскрытой упаковкой",
          "Продукты без маркировки производителя",
          "Продукты, при хранении которых нарушался температурный режим",
          "Отозванную продукцию, алкоголь и табак",
        ],
      },
    ],
    note: "Платформа помогает соблюдать базовые правила безопасности, но не заменяет санитарные требования законодательства Республики Узбекистан. Ответственность за качество переданных продуктов несёт донор.",
    band: { title: "Готовы передать первые продукты?", text: "Регистрация бесплатна. Комиссий и скрытых платежей нет.", cta: "Зарегистрировать магазин", href: "/register?role=donor" },
  },
  volunteers: {
    metaTitle: "Волонтёрам",
    eyebrow: "Волонтёрская доставка",
    title: "Помогайте доставлять добро",
    lead: "У многих фондов нет собственного транспорта. Волонтёры забирают продукты у магазинов и доставляют их организациям — в удобное для себя время.",
    image: IMG("photo-1593113630400-ea4288922497"),
    cta: { label: "Стать волонтёром", href: "/register?role=volunteer" },
    secondary: { label: "Правила безопасности", href: "/safety" },
    featuresTitle: "Почему это удобно",
    features: [
      { icon: "map", title: "Задачи в вашем городе", text: "Укажите город в профиле — вы будете видеть и получать уведомления о задачах рядом." },
      { icon: "clock", title: "Гибкое время", text: "Каждая задача имеет согласованное окно получения. Берите только то, что успеваете." },
      { icon: "users", title: "Контакты сторон", text: "После того как вы взяли задачу, вам открываются телефоны магазина и организации." },
      { icon: "check", title: "Понятные статусы", text: "Отмечайте «забрал» и «доставил» — магазин и получатель видят прогресс в реальном времени." },
    ],
    stepsTitle: "Как это работает",
    steps: [
      { title: "Регистрация и проверка", text: "Администратор подтверждает профиль волонтёра — после этого открываются задачи." },
      { title: "Выбор задачи", text: "Посмотрите адреса, время, количество коробок и требования к температуре." },
      { title: "Забор продуктов", text: "Приезжайте к донору в согласованное время и отметьте получение в кабинете." },
      { title: "Доставка", text: "Передайте продукты организации и отметьте выполнение — получатель подтвердит получение." },
    ],
    lists: [
      {
        title: "Правила перевозки",
        tone: "info",
        items: [
          "Охлаждённые и замороженные продукты — только в термосумке или с хладоэлементами",
          "Не вскрывайте упаковку и не перекладывайте продукты",
          "Доставляйте в согласованное окно, без промежуточного хранения",
          "Если продукт выглядит испорченным — не доставляйте его и сообщите о проблеме",
          "Одновременно можно вести не более 3 задач",
        ],
      },
    ],
    band: { title: "Присоединяйтесь к команде волонтёров", text: "Даже одна доставка в неделю помогает десяткам людей.", cta: "Стать волонтёром", href: "/register?role=volunteer" },
  },
  organizations: {
    metaTitle: "Благотворительным организациям",
    eyebrow: "Для фондов, банков еды, социальных центров и приютов",
    title: "Продукты для ваших подопечных — рядом",
    lead: "Получайте бесплатные продукты от проверенных магазинов, кафе и пекарен вашего города. Бронируйте нужное, согласовывайте время и подтверждайте получение в одном кабинете.",
    image: IMG("photo-1608686207856-001b95cf60ca"),
    cta: { label: "Подать заявку", href: "/register?role=recipient" },
    secondary: { label: "Открыть каталог", href: "/catalog" },
    featuresTitle: "Возможности кабинета",
    features: [
      { icon: "sparkles", title: "Актуальный каталог", text: "Только опубликованные предложения от проверенных доноров с неистёкшим сроком годности." },
      { icon: "shield", title: "Честная очередь", text: "Защита от двойного резервирования и лимит активных броней на организацию." },
      { icon: "truck", title: "Доставка волонтёрами", text: "Если нет транспорта — отметьте «нужна доставка», и задачу возьмёт волонтёр." },
      { icon: "history", title: "История и отчётность", text: "Все полученные продукты сохраняются в истории передач." },
    ],
    stepsTitle: "Как получить продукты",
    steps: [
      { title: "Заявка", text: "Зарегистрируйте организацию: название, ИНН, адрес и контактное лицо." },
      { title: "Проверка", text: "Администратор подтверждает организацию и устанавливает лимит броней." },
      { title: "Бронирование", text: "Выберите продукт, количество и время. Магазин подтвердит бронь." },
      { title: "Получение", text: "Заберите продукты или дождитесь волонтёра и подтвердите получение." },
    ],
    lists: [
      {
        title: "Обязательства получателя",
        tone: "info",
        items: [
          "Продукты передаются бесплатно и не подлежат продаже",
          "Охлаждённые продукты перевозятся и хранятся при требуемой температуре",
          "Бронь отменяется заранее, если забрать продукты не получится",
          "При получении продукты проверяются; при сомнениях — отказ и жалоба",
          "Получение подтверждается в системе сразу после передачи",
        ],
      },
    ],
    band: { title: "Подключите вашу организацию", text: "Регистрация и использование платформы бесплатны.", cta: "Подать заявку", href: "/register?role=recipient" },
  },
  about: {
    metaTitle: "О проекте",
    eyebrow: "Социальный проект",
    title: "Добро рядом — спасаем еду",
    lead: "Каждый день в магазинах, кафе и пекарнях остаются пригодные продукты, которые не успели продать. Мы соединяем тех, у кого есть излишки, с теми, кто помогает людям, — быстро, безопасно и бесплатно.",
    image: IMG("photo-1593113646773-028c64a8f1b8"),
    cta: { label: "Открыть каталог", href: "/catalog" },
    secondary: { label: "Связаться с нами", href: "/#contact" },
    featuresTitle: "Наши принципы",
    features: [
      { icon: "shield", title: "Безопасность прежде всего", text: "Сроки годности, маркировка, упаковка и температурный режим проверяются автоматически и модераторами." },
      { icon: "heart", title: "Бесплатно для всех", text: "Платформа не продаёт продукты и не берёт комиссию ни с доноров, ни с получателей." },
      { icon: "building", title: "Проверенные участники", text: "Магазины и организации проходят проверку до публикации предложений и бронирования." },
      { icon: "users", title: "Защита данных", text: "Контакты видны только участникам подтверждённой передачи. Метаданные фотографий удаляются." },
    ],
    stepsTitle: "Как устроена платформа",
    steps: [
      { title: "Доноры", text: "Магазины, кафе, рестораны и пекарни публикуют излишки продуктов." },
      { title: "Модерация", text: "Правила безопасности и модераторы отсеивают неподходящие предложения." },
      { title: "Получатели", text: "Проверенные благотворительные организации бронируют нужное." },
      { title: "Волонтёры", text: "Помогают с доставкой, если у организации нет транспорта." },
    ],
    lists: [
      {
        title: "Что уже работает",
        tone: "ok",
        items: [
          "Каталог с поиском, фильтрами и картой пунктов передачи",
          "Кабинеты магазина, получателя, волонтёра и администратора",
          "Бронирование с защитой от двойного резервирования и лимитами",
          "Модерация, жалобы и немедленное снятие небезопасных предложений",
          "Интерфейс на русском и узбекском языках, светлая и тёмная темы",
        ],
      },
    ],
    band: { title: "Хотите помочь проекту?", text: "Расскажите о платформе магазинам и фондам вашего города или станьте волонтёром.", cta: "Оставить заявку", href: "/#contact" },
  },
};

const uz: Record<Key, LandingContent> = {
  stores: {
    metaTitle: "Do‘konlar va muassasalar uchun",
    eyebrow: "Do‘konlar, kafelar, restoranlar va novvoyxonalar uchun",
    title: "Ortiqcha mahsulotni hisobdan chiqarmang — ulashing",
    lead: "Yaroqlilik muddati tugashiga yaqin, ammo iste’molga yaroqli mahsulotlar odamlarni to‘ydirishi mumkin. Taklifni bir necha daqiqada joylang — tasdiqlangan xayriya tashkilotlari uni o‘zlari yoki volontyorlar yordamida olib ketadi.",
    image: IMG("photo-1542838132-92c53300491e"),
    cta: { label: "Do‘konni ro‘yxatdan o‘tkazish", href: "/register?role=donor" },
    secondary: { label: "Xavfsizlik qoidalari", href: "/safety" },
    featuresTitle: "Platforma nima beradi",
    features: [
      { icon: "recycle", title: "Kamroq chiqindi", text: "Yaroqli mahsulotlar axlatxonaga emas, odamlarga boradi. Bu chiqindi hajmi va olib chiqish xarajatlarini kamaytiradi." },
      { icon: "clock", title: "Taklif uchun bir necha daqiqa", text: "Rasm, miqdor, yaroqlilik muddati, saqlash shartlari va olib ketish vaqti — barchasi bitta shaklda." },
      { icon: "history", title: "Shaffof tarix", text: "Har bir topshiruv qayd etiladi: kim, nima, qachon va qancha oldi. Ichki hisobot uchun qulay." },
      { icon: "shield", title: "Xavfsizlik nazoratda", text: "Tizim muddati o‘tgan mahsulotni o‘tkazmaydi, munozarali takliflarni esa moderator tekshiradi." },
    ],
    stepsTitle: "Qanday boshlash kerak",
    steps: [
      { title: "Ro‘yxatdan o‘tish", text: "Nomi, STIR, manzil va mas’ul shaxsni ko‘rsating." },
      { title: "Tekshiruv", text: "Administrator tashkilot ma’lumotlarini tekshiradi — bungacha qoralama tayyorlash mumkin." },
      { title: "E’lon qilish", text: "Mahsulot qo‘shing, qadoq butunligi, yorliq va saqlash shartlarini tasdiqlang." },
      { title: "Topshirish", text: "Bandni tasdiqlang, mahsulotni qabul qiluvchi yoki volontyorga bering va belgilang." },
    ],
    lists: [
      {
        title: "Topshirish mumkin",
        tone: "ok",
        items: [
          "Zavod qadog‘idagi, yorlig‘i saqlangan mahsulotlar",
          "Yaroqlilik muddati doirasidagi mahsulotlar (olib ketish oynasi qadoqdagi sanadan kechikmasligi kerak)",
          "Buzilish belgilari bo‘lmagan sabzavot, meva va pishiriqlar",
          "Talab qilingan haroratda saqlangan sovutilgan va muzlatilgan mahsulotlar",
        ],
      },
      {
        title: "Topshirish mumkin emas",
        tone: "no",
        items: [
          "Yaroqlilik muddati o‘tgan mahsulotlar",
          "Qadog‘i shikastlangan, shishgan yoki ochilgan mahsulotlar",
          "Ishlab chiqaruvchi yorlig‘i bo‘lmagan mahsulotlar",
          "Saqlashda harorat rejimi buzilgan mahsulotlar",
          "Qaytarib olingan mahsulotlar, alkogol va tamaki",
        ],
      },
    ],
    note: "Platforma asosiy xavfsizlik qoidalariga rioya qilishga yordam beradi, ammo O‘zbekiston Respublikasi qonunchiligidagi sanitariya talablarining o‘rnini bosmaydi. Topshirilgan mahsulot sifati uchun donor javobgar.",
    band: { title: "Dastlabki mahsulotlarni topshirishga tayyormisiz?", text: "Ro‘yxatdan o‘tish bepul. Komissiya va yashirin to‘lovlar yo‘q.", cta: "Do‘konni ro‘yxatdan o‘tkazish", href: "/register?role=donor" },
  },
  volunteers: {
    metaTitle: "Volontyorlarga",
    eyebrow: "Volontyorlik yetkazib berish",
    title: "Yaxshilikni yetkazishga yordam bering",
    lead: "Ko‘plab jamg‘armalarda o‘z transporti yo‘q. Volontyorlar mahsulotlarni do‘konlardan olib, tashkilotlarga o‘zlariga qulay vaqtda yetkazadi.",
    image: IMG("photo-1593113630400-ea4288922497"),
    cta: { label: "Volontyor bo‘lish", href: "/register?role=volunteer" },
    secondary: { label: "Xavfsizlik qoidalari", href: "/safety" },
    featuresTitle: "Nega bu qulay",
    features: [
      { icon: "map", title: "Shahringizdagi vazifalar", text: "Profilda shaharni ko‘rsating — yaqindagi vazifalarni ko‘rasiz va ular haqida xabar olasiz." },
      { icon: "clock", title: "Moslashuvchan vaqt", text: "Har bir vazifaning kelishilgan olib ketish oynasi bor. Faqat ulgura oladiganingizni oling." },
      { icon: "users", title: "Tomonlar kontaktlari", text: "Vazifani olganingizdan so‘ng do‘kon va tashkilot telefonlari ochiladi." },
      { icon: "check", title: "Tushunarli holatlar", text: "«Oldim» va «yetkazdim» deb belgilang — do‘kon va qabul qiluvchi jarayonni real vaqtda ko‘radi." },
    ],
    stepsTitle: "Bu qanday ishlaydi",
    steps: [
      { title: "Ro‘yxatdan o‘tish va tekshiruv", text: "Administrator volontyor profilini tasdiqlaydi — shundan so‘ng vazifalar ochiladi." },
      { title: "Vazifani tanlash", text: "Manzillar, vaqt, qutilar soni va harorat talablarini ko‘ring." },
      { title: "Mahsulotni olish", text: "Kelishilgan vaqtda donorga boring va kabinetda olganingizni belgilang." },
      { title: "Yetkazish", text: "Mahsulotni tashkilotga topshiring va bajarilganini belgilang — qabul qiluvchi tasdiqlaydi." },
    ],
    lists: [
      {
        title: "Tashish qoidalari",
        tone: "info",
        items: [
          "Sovutilgan va muzlatilgan mahsulotlar — faqat termosumka yoki sovutish elementlari bilan",
          "Qadoqni ochmang va mahsulotlarni boshqa idishga solmang",
          "Kelishilgan oynada, oraliq saqlashsiz yetkazing",
          "Mahsulot buzilgan ko‘rinsa — yetkazmang va muammo haqida xabar bering",
          "Bir vaqtda 3 tadan ortiq vazifa olib bo‘lmaydi",
        ],
      },
    ],
    band: { title: "Volontyorlar jamoasiga qo‘shiling", text: "Haftasiga bitta yetkazish ham o‘nlab odamlarga yordam beradi.", cta: "Volontyor bo‘lish", href: "/register?role=volunteer" },
  },
  organizations: {
    metaTitle: "Xayriya tashkilotlariga",
    eyebrow: "Jamg‘armalar, oziq-ovqat banklari, ijtimoiy markazlar va boshpanalar uchun",
    title: "Qaramog‘ingizdagilar uchun mahsulotlar — yaqinda",
    lead: "Shahringizdagi tasdiqlangan do‘kon, kafe va novvoyxonalardan bepul mahsulot oling. Keraklisini band qiling, vaqtni kelishing va qabul qilishni bitta kabinetda tasdiqlang.",
    image: IMG("photo-1608686207856-001b95cf60ca"),
    cta: { label: "Ariza topshirish", href: "/register?role=recipient" },
    secondary: { label: "Katalogni ochish", href: "/catalog" },
    featuresTitle: "Kabinet imkoniyatlari",
    features: [
      { icon: "sparkles", title: "Dolzarb katalog", text: "Faqat tasdiqlangan donorlarning muddati o‘tmagan e’lon qilingan takliflari." },
      { icon: "shield", title: "Adolatli navbat", text: "Ikki marta band qilishdan himoya va tashkilot uchun faol bandlar limiti." },
      { icon: "truck", title: "Volontyorlar yetkazadi", text: "Transport bo‘lmasa — «yetkazish kerak» deb belgilang, vazifani volontyor oladi." },
      { icon: "history", title: "Tarix va hisobot", text: "Olingan barcha mahsulotlar topshiruvlar tarixida saqlanadi." },
    ],
    stepsTitle: "Mahsulotni qanday olish mumkin",
    steps: [
      { title: "Ariza", text: "Tashkilotni ro‘yxatdan o‘tkazing: nomi, STIR, manzil va mas’ul shaxs." },
      { title: "Tekshiruv", text: "Administrator tashkilotni tasdiqlaydi va bandlar limitini belgilaydi." },
      { title: "Band qilish", text: "Mahsulot, miqdor va vaqtni tanlang. Do‘kon bandni tasdiqlaydi." },
      { title: "Qabul qilish", text: "Mahsulotni olib keting yoki volontyorni kuting va qabul qilishni tasdiqlang." },
    ],
    lists: [
      {
        title: "Qabul qiluvchining majburiyatlari",
        tone: "info",
        items: [
          "Mahsulotlar bepul beriladi va sotilmaydi",
          "Sovutilgan mahsulotlar talab qilingan haroratda tashiladi va saqlanadi",
          "Olib keta olmasangiz, band oldindan bekor qilinadi",
          "Qabul qilishda mahsulot tekshiriladi; shubha bo‘lsa — rad etish va shikoyat",
          "Topshirilgandan so‘ng qabul qilish darhol tizimda tasdiqlanadi",
        ],
      },
    ],
    band: { title: "Tashkilotingizni ulang", text: "Ro‘yxatdan o‘tish va platformadan foydalanish bepul.", cta: "Ariza topshirish", href: "/register?role=recipient" },
  },
  about: {
    metaTitle: "Loyiha haqida",
    eyebrow: "Ijtimoiy loyiha",
    title: "Yaxshilik yonimizda — oziq-ovqatni asraymiz",
    lead: "Har kuni do‘kon, kafe va novvoyxonalarda sotilmay qolgan yaroqli mahsulotlar qoladi. Biz ortiqcha mahsuloti borlarni odamlarga yordam beradiganlar bilan bog‘laymiz — tez, xavfsiz va bepul.",
    image: IMG("photo-1593113646773-028c64a8f1b8"),
    cta: { label: "Katalogni ochish", href: "/catalog" },
    secondary: { label: "Biz bilan bog‘lanish", href: "/#contact" },
    featuresTitle: "Bizning tamoyillarimiz",
    features: [
      { icon: "shield", title: "Xavfsizlik birinchi o‘rinda", text: "Yaroqlilik muddati, yorliq, qadoq va harorat rejimi avtomatik hamda moderatorlar tomonidan tekshiriladi." },
      { icon: "heart", title: "Hamma uchun bepul", text: "Platforma mahsulot sotmaydi va na donorlardan, na qabul qiluvchilardan komissiya olmaydi." },
      { icon: "building", title: "Tasdiqlangan ishtirokchilar", text: "Do‘konlar va tashkilotlar takliflarni e’lon qilish va band qilishdan oldin tekshiruvdan o‘tadi." },
      { icon: "users", title: "Ma’lumotlar himoyasi", text: "Kontaktlar faqat tasdiqlangan topshiruv ishtirokchilariga ko‘rinadi. Rasmlar metama’lumotlari o‘chiriladi." },
    ],
    stepsTitle: "Platforma qanday tuzilgan",
    steps: [
      { title: "Donorlar", text: "Do‘konlar, kafelar, restoranlar va novvoyxonalar ortiqcha mahsulotlarni joylaydi." },
      { title: "Moderatsiya", text: "Xavfsizlik qoidalari va moderatorlar mos kelmaydigan takliflarni saralaydi." },
      { title: "Qabul qiluvchilar", text: "Tasdiqlangan xayriya tashkilotlari keraklisini band qiladi." },
      { title: "Volontyorlar", text: "Tashkilotda transport bo‘lmasa, yetkazishga yordam beradi." },
    ],
    lists: [
      {
        title: "Allaqachon ishlayotgan imkoniyatlar",
        tone: "ok",
        items: [
          "Qidiruv, filtrlar va topshirish nuqtalari xaritasi bilan katalog",
          "Do‘kon, qabul qiluvchi, volontyor va administrator kabinetlari",
          "Ikki marta band qilishdan himoya va limitlar bilan band qilish",
          "Moderatsiya, shikoyatlar va xavfli takliflarni darhol olib tashlash",
          "Rus va o‘zbek tillaridagi interfeys, yorug‘ va qorong‘i mavzular",
        ],
      },
    ],
    band: { title: "Loyihaga yordam bermoqchimisiz?", text: "Shahringizdagi do‘kon va jamg‘armalarga platforma haqida aytib bering yoki volontyor bo‘ling.", cta: "Ariza qoldirish", href: "/#contact" },
  },
};

export function getLanding(key: Key, locale: Locale): LandingContent {
  return (locale === "uz" ? uz : ru)[key];
}
