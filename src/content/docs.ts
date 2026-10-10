import "server-only";
import type { Locale } from "@/lib/constants";
import type { DocContent } from "./types";

type Key = "safety" | "privacy" | "terms";

const UPDATED = "2026-10-10";

const ru: Record<Key, DocContent> = {
  safety: {
    title: "Правила безопасности продуктов",
    lead: "Эти правила обязательны для всех участников платформы. Часть из них проверяется автоматически на сервере — нарушить их технически невозможно.",
    updated: UPDATED,
    sections: [
      {
        title: "1. Сроки годности",
        paragraphs: [
          "На упаковке встречаются два вида дат: «употребить до» (use by) — после этой даты продукт нельзя употреблять в пищу; «лучше употребить до» (best before) — дата, до которой производитель гарантирует лучшие качества.",
        ],
        items: [
          "Продукты с истёкшим сроком годности (любого вида даты) опубликовать нельзя — система отклоняет такие предложения.",
          "Окно получения должно закончиться не позже дня окончания срока годности.",
          "Срок годности опубликованного продукта можно только сократить, но не продлить.",
          "Предложения автоматически снимаются с публикации после окончания срока годности или окна получения; связанные брони отменяются.",
        ],
      },
      {
        title: "2. Упаковка и маркировка",
        items: [
          "Перед публикацией донор подтверждает, что упаковка цела: нет вздутия, протечек, вмятин и следов вскрытия.",
          "Должна сохраниться маркировка производителя с датой и составом.",
          "Обязательно хотя бы одно фото продукта; рекомендуется добавить фото маркировки.",
          "Аллергены указываются в отдельном поле.",
        ],
      },
      {
        title: "3. Температурный режим",
        items: [
          "Охлаждённые продукты: от −1 до +8 °C (рекомендуется +2…+6 °C). Указание диапазона обязательно.",
          "Замороженные продукты: −18 °C и ниже. Повторная заморозка после размораживания запрещена.",
          "Категории «Молочные продукты», «Мясо, птица и рыба», «Готовая еда» нельзя передавать при комнатной температуре.",
          "Для продуктов с холодовой цепью получатель подтверждает при бронировании, что сможет перевезти и хранить их при нужной температуре.",
          "Волонтёры перевозят такие продукты только в термосумке или с хладоэлементами.",
        ],
      },
      {
        title: "4. Ручная модерация",
        paragraphs: ["Предложение автоматически отправляется на проверку модератору, если:"],
        items: [
          "это одна из первых публикаций нового магазина;",
          "категория требует проверки (мясо, рыба, готовая еда, детское питание);",
          "скоропортящийся продукт истекает сегодня или завтра;",
          "у продукта с холодовой цепью слишком длинное окно получения;",
          "на предложение поступили жалобы.",
        ],
      },
      {
        title: "5. Что запрещено передавать",
        items: [
          "Продукты с истёкшим сроком годности.",
          "Продукты с повреждённой или вскрытой упаковкой, без маркировки.",
          "Продукты, хранившиеся с нарушением температурного режима.",
          "Отозванную производителем продукцию.",
          "Продукты домашнего приготовления, алкоголь и табачные изделия.",
        ],
      },
      {
        title: "6. Получение и жалобы",
        items: [
          "Получатель осматривает продукты при получении. При сомнениях в безопасности — отказывается от получения и отправляет жалобу.",
          "При двух жалобах на безопасность (или трёх по другим причинам) предложение автоматически снимается на проверку.",
          "Модератор может немедленно заблокировать предложение: активные брони отменяются, а организации, уже получившие продукт, получают срочное предупреждение не использовать его в пищу.",
        ],
      },
      {
        title: "7. Ответственность",
        paragraphs: [
          "Правила платформы не заменяют санитарно-эпидемиологические требования законодательства Республики Узбекистан. Донор отвечает за качество и безопасность переданных продуктов, получатель — за их хранение и дальнейшую раздачу.",
        ],
      },
    ],
  },
  privacy: {
    title: "Политика конфиденциальности",
    lead: "Мы собираем только данные, необходимые для работы платформы, и показываем их только тем, кому они нужны для передачи продуктов.",
    updated: UPDATED,
    sections: [
      {
        title: "Какие данные мы обрабатываем",
        items: [
          "Аккаунт: e-mail, имя, телефон, город, выбранный язык.",
          "Организация: название, тип, адрес, координаты точки получения, юридическое название, ИНН/ПИНФЛ, контактное лицо и телефон.",
          "Предложения, брони, доставки, жалобы и журнал действий модераторов.",
          "Фотографии продуктов. Перед загрузкой фото сжимаются в браузере, метаданные (включая геолокацию) удаляются.",
        ],
      },
      {
        title: "Кто видит данные",
        items: [
          "Всем посетителям: название и адрес проверенных организаций, опубликованные предложения.",
          "Контакты организации (контактное лицо, телефон, e-mail) — только контрагенту после подтверждения брони, назначенному волонтёру и администраторам.",
          "Имя и телефон волонтёра — только участникам доставки, которую он взял.",
          "Реквизиты (ИНН, юридическое название) — только владельцу организации и администраторам.",
          "Ограничения доступа реализованы на уровне базы данных (Row Level Security), а не только в интерфейсе.",
        ],
      },
      {
        title: "Cookie",
        paragraphs: [
          "Используются только необходимые cookie: сессия входа и выбранный язык. Рекламные и аналитические трекеры не используются.",
        ],
      },
      {
        title: "Хранение и защита",
        items: [
          "Данные хранятся в базе Supabase (PostgreSQL). Регион хранения определяет оператор при развёртывании.",
          "Пароли хранятся только в виде хэша; доступ к данным — по защищённому соединению.",
          "Оператор платформы обязан соблюдать Закон Республики Узбекистан «О персональных данных», в том числе требования к месту хранения персональных данных граждан.",
        ],
      },
      {
        title: "Ваши права",
        paragraphs: [
          "Вы можете изменить свои данные в настройках профиля и в профиле организации. Чтобы удалить аккаунт или получить копию данных, напишите администрации через форму обратной связи.",
        ],
      },
    ],
  },
  terms: {
    title: "Условия использования",
    lead: "Используя платформу, вы соглашаетесь с этими условиями и с правилами безопасности продуктов.",
    updated: UPDATED,
    sections: [
      {
        title: "1. О платформе",
        paragraphs: [
          "«Добро рядом» — бесплатный сервис, который помогает передавать пригодные продукты от доноров благотворительным организациям. Платформа не продаёт продукты, не является их владельцем и не берёт комиссию.",
        ],
      },
      {
        title: "2. Участники и проверка",
        items: [
          "Магазины и заведения (доноры), благотворительные организации (получатели) и волонтёры регистрируются самостоятельно.",
          "Организации и волонтёры получают доступ к ключевым функциям после проверки администратором.",
          "Участник обязан указывать достоверные данные и обновлять их при изменении.",
        ],
      },
      {
        title: "3. Обязательства доноров",
        items: [
          "Публиковать только безопасные продукты с действующим сроком годности, целой упаковкой и маркировкой.",
          "Соблюдать условия хранения до момента передачи.",
          "Своевременно отвечать на брони и снимать предложение с публикации, если продукт стал непригоден.",
        ],
      },
      {
        title: "4. Обязательства получателей",
        items: [
          "Использовать продукты только для безвозмездной помощи — перепродажа запрещена.",
          "Соблюдать условия перевозки и хранения, забирать продукты в согласованное время.",
          "Подтверждать получение в системе и сообщать о проблемах с безопасностью.",
        ],
      },
      {
        title: "5. Обязательства волонтёров",
        items: [
          "Брать только те задачи, которые можно выполнить в согласованное время.",
          "Не вскрывать упаковку, соблюдать температурный режим при перевозке.",
          "Отмечать статусы доставки достоверно.",
        ],
      },
      {
        title: "6. Модерация",
        paragraphs: [
          "Администрация вправе проверять предложения, снимать их с публикации, блокировать небезопасные предложения, приостанавливать работу организаций и блокировать аккаунты при нарушении правил. Действия модераторов фиксируются в журнале.",
        ],
      },
      {
        title: "7. Ответственность",
        paragraphs: [
          "Платформа предоставляет инструменты для передачи продуктов и проверки базовых правил безопасности, но не проверяет продукты физически. Ответственность за качество продуктов несёт донор, за хранение и раздачу — получатель.",
        ],
      },
    ],
  },
};

const uz: Record<Key, DocContent> = {
  safety: {
    title: "Mahsulot xavfsizligi qoidalari",
    lead: "Ushbu qoidalar platformaning barcha ishtirokchilari uchun majburiy. Ularning bir qismi serverda avtomatik tekshiriladi — ularni texnik jihatdan buzib bo‘lmaydi.",
    updated: UPDATED,
    sections: [
      {
        title: "1. Yaroqlilik muddati",
        paragraphs: [
          "Qadoqda ikki xil sana uchraydi: «iste’mol qilish muddati» (use by) — bu sanadan keyin mahsulotni iste’mol qilib bo‘lmaydi; «eng yaxshisi ... gacha iste’mol qiling» (best before) — ishlab chiqaruvchi eng yaxshi sifatni kafolatlaydigan sana.",
        ],
        items: [
          "Yaroqlilik muddati o‘tgan mahsulotlarni (sana turidan qat’i nazar) e’lon qilib bo‘lmaydi — tizim bunday takliflarni rad etadi.",
          "Olib ketish oynasi yaroqlilik muddati tugaydigan kundan kechikmay yakunlanishi kerak.",
          "E’lon qilingan mahsulotning muddatini faqat qisqartirish mumkin, uzaytirib bo‘lmaydi.",
          "Yaroqlilik muddati yoki olib ketish oynasi tugagach, takliflar avtomatik ravishda e’londan olinadi; bog‘liq bandlar bekor qilinadi.",
        ],
      },
      {
        title: "2. Qadoq va yorliq",
        items: [
          "E’lon qilishdan oldin donor qadoq butunligini tasdiqlaydi: shishish, oqish, ezilish va ochilgan izlar yo‘q.",
          "Ishlab chiqaruvchining sana va tarkib ko‘rsatilgan yorlig‘i saqlanishi kerak.",
          "Kamida bitta mahsulot rasmi majburiy; yorliq rasmini qo‘shish tavsiya etiladi.",
          "Allergenlar alohida maydonda ko‘rsatiladi.",
        ],
      },
      {
        title: "3. Harorat rejimi",
        items: [
          "Sovutilgan mahsulotlar: −1 dan +8 °C gacha (tavsiya: +2…+6 °C). Oraliqni ko‘rsatish majburiy.",
          "Muzlatilgan mahsulotlar: −18 °C va undan past. Eritilgandan keyin qayta muzlatish taqiqlanadi.",
          "«Sut mahsulotlari», «Go‘sht, parranda va baliq», «Tayyor taomlar» toifalarini xona haroratida topshirib bo‘lmaydi.",
          "Sovuq zanjirli mahsulotlar uchun qabul qiluvchi band qilishda ularni kerakli haroratda tashiy va saqlay olishini tasdiqlaydi.",
          "Volontyorlar bunday mahsulotlarni faqat termosumka yoki sovutish elementlari bilan tashiydi.",
        ],
      },
      {
        title: "4. Qo‘lda moderatsiya",
        paragraphs: ["Taklif quyidagi hollarda avtomatik ravishda moderator tekshiruviga yuboriladi:"],
        items: [
          "bu yangi do‘konning dastlabki e’lonlaridan biri bo‘lsa;",
          "toifa tekshiruvni talab qilsa (go‘sht, baliq, tayyor taom, bolalar ovqati);",
          "tez buziladigan mahsulot muddati bugun yoki ertaga tugasa;",
          "sovuq zanjirli mahsulotning olib ketish oynasi juda uzun bo‘lsa;",
          "taklif ustidan shikoyatlar kelib tushsa.",
        ],
      },
      {
        title: "5. Topshirish taqiqlanadi",
        items: [
          "Yaroqlilik muddati o‘tgan mahsulotlar.",
          "Qadog‘i shikastlangan yoki ochilgan, yorlig‘i yo‘q mahsulotlar.",
          "Harorat rejimi buzilgan holda saqlangan mahsulotlar.",
          "Ishlab chiqaruvchi tomonidan qaytarib olingan mahsulotlar.",
          "Uyda tayyorlangan mahsulotlar, alkogol va tamaki mahsulotlari.",
        ],
      },
      {
        title: "6. Qabul qilish va shikoyatlar",
        items: [
          "Qabul qiluvchi mahsulotni olishda ko‘zdan kechiradi. Xavfsizlikka shubha bo‘lsa — qabul qilishdan bosh tortadi va shikoyat yuboradi.",
          "Xavfsizlik bo‘yicha ikkita (yoki boshqa sabablar bo‘yicha uchta) shikoyat tushsa, taklif avtomatik ravishda tekshiruvga olinadi.",
          "Moderator taklifni darhol bloklashi mumkin: faol bandlar bekor qilinadi, mahsulotni olgan tashkilotlar esa uni iste’mol qilmaslik haqida shoshilinch ogohlantirish oladi.",
        ],
      },
      {
        title: "7. Javobgarlik",
        paragraphs: [
          "Platforma qoidalari O‘zbekiston Respublikasi qonunchiligidagi sanitariya-epidemiologiya talablarining o‘rnini bosmaydi. Topshirilgan mahsulot sifati va xavfsizligi uchun donor, uni saqlash va tarqatish uchun qabul qiluvchi javobgar.",
        ],
      },
    ],
  },
  privacy: {
    title: "Maxfiylik siyosati",
    lead: "Biz faqat platforma ishlashi uchun zarur ma’lumotlarni yig‘amiz va ularni faqat mahsulot topshirish uchun kerak bo‘lganlarga ko‘rsatamiz.",
    updated: UPDATED,
    sections: [
      {
        title: "Qanday ma’lumotlarni qayta ishlaymiz",
        items: [
          "Akkaunt: e-mail, ism, telefon, shahar, tanlangan til.",
          "Tashkilot: nomi, turi, manzili, olib ketish nuqtasi koordinatalari, yuridik nomi, STIR/JShShIR, mas’ul shaxs va telefon.",
          "Takliflar, bandlar, yetkazishlar, shikoyatlar va moderatorlar amallari jurnali.",
          "Mahsulot rasmlari. Yuklashdan oldin rasmlar brauzerda siqiladi, metama’lumotlar (jumladan geolokatsiya) o‘chiriladi.",
        ],
      },
      {
        title: "Ma’lumotlarni kim ko‘radi",
        items: [
          "Barcha tashrif buyuruvchilar: tasdiqlangan tashkilotlar nomi va manzili, e’lon qilingan takliflar.",
          "Tashkilot kontaktlari (mas’ul shaxs, telefon, e-mail) — faqat band tasdiqlangandan so‘ng kontragentga, biriktirilgan volontyorga va administratorlarga.",
          "Volontyor ismi va telefoni — faqat u olgan yetkazish ishtirokchilariga.",
          "Rekvizitlar (STIR, yuridik nomi) — faqat tashkilot egasi va administratorlarga.",
          "Kirish cheklovlari faqat interfeysda emas, ma’lumotlar bazasi darajasida (Row Level Security) amalga oshirilgan.",
        ],
      },
      {
        title: "Cookie",
        paragraphs: ["Faqat zarur cookie ishlatiladi: kirish sessiyasi va tanlangan til. Reklama va analitika trekerlari ishlatilmaydi."],
      },
      {
        title: "Saqlash va himoya",
        items: [
          "Ma’lumotlar Supabase (PostgreSQL) bazasida saqlanadi. Saqlash hududini operator joylashtirishda belgilaydi.",
          "Parollar faqat xesh ko‘rinishida saqlanadi; ma’lumotlarga himoyalangan ulanish orqali kiriladi.",
          "Platforma operatori O‘zbekiston Respublikasining «Shaxsga doir ma’lumotlar to‘g‘risida»gi Qonuniga, jumladan fuqarolarning shaxsiy ma’lumotlarini saqlash joyiga oid talablarga rioya qilishi shart.",
        ],
      },
      {
        title: "Sizning huquqlaringiz",
        paragraphs: [
          "Ma’lumotlaringizni profil sozlamalari va tashkilot profilida o‘zgartirishingiz mumkin. Akkauntni o‘chirish yoki ma’lumotlar nusxasini olish uchun qayta aloqa shakli orqali ma’muriyatga yozing.",
        ],
      },
    ],
  },
  terms: {
    title: "Foydalanish shartlari",
    lead: "Platformadan foydalanib, siz ushbu shartlar va mahsulot xavfsizligi qoidalariga rozilik bildirasiz.",
    updated: UPDATED,
    sections: [
      {
        title: "1. Platforma haqida",
        paragraphs: [
          "«Yaxshilik yonimizda» — yaroqli mahsulotlarni donorlardan xayriya tashkilotlariga topshirishga yordam beradigan bepul xizmat. Platforma mahsulot sotmaydi, ularning egasi emas va komissiya olmaydi.",
        ],
      },
      {
        title: "2. Ishtirokchilar va tekshiruv",
        items: [
          "Do‘konlar va muassasalar (donorlar), xayriya tashkilotlari (qabul qiluvchilar) va volontyorlar mustaqil ro‘yxatdan o‘tadi.",
          "Tashkilotlar va volontyorlar asosiy imkoniyatlardan administrator tekshiruvidan so‘ng foydalanadi.",
          "Ishtirokchi haqqoniy ma’lumot ko‘rsatishi va o‘zgarganda yangilashi shart.",
        ],
      },
      {
        title: "3. Donorlarning majburiyatlari",
        items: [
          "Faqat amaldagi yaroqlilik muddati, butun qadoq va yorlig‘i bor xavfsiz mahsulotlarni joylash.",
          "Topshirgunga qadar saqlash shartlariga rioya qilish.",
          "Bandlarga o‘z vaqtida javob berish va mahsulot yaroqsiz bo‘lib qolsa, taklifni e’londan olish.",
        ],
      },
      {
        title: "4. Qabul qiluvchilarning majburiyatlari",
        items: [
          "Mahsulotlardan faqat beg‘araz yordam uchun foydalanish — qayta sotish taqiqlanadi.",
          "Tashish va saqlash shartlariga rioya qilish, mahsulotni kelishilgan vaqtda olib ketish.",
          "Qabul qilishni tizimda tasdiqlash va xavfsizlik muammolari haqida xabar berish.",
        ],
      },
      {
        title: "5. Volontyorlarning majburiyatlari",
        items: [
          "Faqat kelishilgan vaqtda bajarish mumkin bo‘lgan vazifalarni olish.",
          "Qadoqni ochmaslik, tashishda harorat rejimiga rioya qilish.",
          "Yetkazish holatlarini haqqoniy belgilash.",
        ],
      },
      {
        title: "6. Moderatsiya",
        paragraphs: [
          "Ma’muriyat takliflarni tekshirish, e’londan olish, xavfli takliflarni bloklash, qoidalar buzilganda tashkilotlar faoliyatini to‘xtatish va akkauntlarni bloklash huquqiga ega. Moderatorlar amallari jurnalda qayd etiladi.",
        ],
      },
      {
        title: "7. Javobgarlik",
        paragraphs: [
          "Platforma mahsulot topshirish va asosiy xavfsizlik qoidalarini tekshirish vositalarini taqdim etadi, ammo mahsulotlarni jismonan tekshirmaydi. Mahsulot sifati uchun donor, saqlash va tarqatish uchun qabul qiluvchi javobgar.",
        ],
      },
    ],
  },
};

export function getDoc(key: Key, locale: Locale): DocContent {
  return (locale === "uz" ? uz : ru)[key];
}
