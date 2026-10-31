import type { Locale } from "@/lib/constants";

// Названия, описания и отзывы демо-товаров хранятся в базе на русском.
// Для узбекского интерфейса подставляем готовый перевод; всё, чего нет в словаре (например,
// товары, добавленные магазинами), показывается как введено автором.
const UZ: Record<string, string> = {
  // Организации
  "Пекарня «Тандыр и мука»": "«Tandir va un» novvoyxonasi",
  "Супермаркет «Свежий квартал»": "«Yangi kvartal» supermarketi",
  "Кафе «Зелёный дворик»": "«Yashil hovli» kafesi",
  "Магазин «Махалля маркет»": "«Mahalla market» do‘koni",
  "Фонд «Тёплый дом»": "«Iliq uy» jamg‘armasi",
  "Центр «Махалля помогает»": "«Mahalla yordam beradi» markazi",
  "Банк еды «Рядом»": "«Yonimizda» oziq-ovqat banki",

  // Названия
  "Хлеб пшеничный нарезной": "Bug‘doy noni (kesilgan)",
  "Лепёшки тандырные (нон)": "Tandir noni (patir)",
  "Круассаны со сливочным маслом": "Sariyog‘li kruassanlar",
  "Ржаной хлеб цельнозерновой": "Butun donli javdar noni",
  "Ассорти сладкой выпечки": "Shirin pishiriqlar assortisi",
  "Яблоки сезонные": "Mavsumiy olmalar",
  "Набор овощей: морковь, картофель, перец": "Sabzavotlar to‘plami: sabzi, kartoshka, qalampir",
  "Брокколи свежая": "Yangi brokkoli",
  "Молоко 3,2% (пакеты по 1 л)": "Sut 3,2% (1 litrli paketlar)",
  "Йогурт натуральный": "Tabiiy yogurt",
  "Яйца куриные С1": "Tovuq tuxumi C1",
  "Рис девзира": "Devzira guruchi",
  "Консервы овощные": "Sabzavot konservalari",
  "Бананы": "Bananlar",
  "Салаты в контейнерах": "Konteynerdagi salatlar",
  "Ланч-боксы с овощами и крупами": "Sabzavot va yormali lanch-bokslar",
  "Клубника": "Qulupnay",
  "Черешня": "Gilos",
  "Сыр твёрдый": "Qattiq pishloq",
  "Фруктовое ассорти": "Mevalar assortisi",
  "Хлеб и лепёшки": "Non va patir",
  "Овощи для социальной столовой": "Ijtimoiy oshxona uchun sabzavotlar",
  "Молочные продукты": "Sut mahsulotlari",
  "Фрукты": "Mevalar",
  "Выпечка": "Pishiriqlar",

  // Описания
  "Нарезной хлеб вчерашней выпечки в заводской упаковке. Мягкий, без признаков плесени.":
    "Kechagi pishiriqdagi kesilgan non, zavod qadog‘ida. Yumshoq, mog‘or belgilarisiz.",
  "Тандырные лепёшки, испечённые сегодня утром. Упакованы в пакеты по 5 штук.":
    "Bugun ertalab tandirda yopilgan nonlar. 5 donadan paketlarga solingan.",
  "Круассаны сегодняшней выпечки. Срок годности — до конца дня.":
    "Bugungi pishiriqdagi kruassanlar. Yaroqlilik muddati — kun oxirigacha.",
  "Ржано-пшеничный хлеб на закваске, в индивидуальной упаковке.":
    "Xamirturushli javdar-bug‘doy noni, alohida qadoqda.",
  "Булочки с изюмом, маком и корицей. Без кремовых начинок.":
    "Mayiz, ko‘knori va dolchinli bulochkalar. Kremli to‘ldirgichsiz.",
  "Яблоки с небольшими внешними дефектами кожуры. Отобраны вручную, гнилых нет.":
    "Po‘stlog‘ida kichik tashqi nuqsonlari bor olmalar. Qo‘lda saralangan, chirigani yo‘q.",
  "Овощи нестандартной формы — полностью пригодны для приготовления пищи.":
    "Nostandart shakldagi sabzavotlar — ovqat tayyorlash uchun to‘liq yaroqli.",
  "Брокколи с последней поставки, хранилась в холодильной витрине.":
    "Oxirgi yetkazib berishdagi brokkoli, sovutgichli vitrinada saqlangan.",
  "Пастеризованное молоко, упаковка без повреждений. Требует холодильника.":
    "Pasterizatsiya qilingan sut, qadoq shikastlanmagan. Muzlatgich talab etiladi.",
  "Йогурт в стаканчиках по 125 г. Срок годности истекает завтра.":
    "125 g stakanchalardagi yogurt. Yaroqlilik muddati ertaga tugaydi.",
  "Лотки по 30 штук, целые, без трещин. Остаток после переупаковки.":
    "30 tadan laganlar, butun, yoriqsiz. Qayta qadoqlashdan qolgan qoldiq.",
  "Мешки по 5 кг с потёртой внешней упаковкой. Внутренний пакет цел.":
    "5 kg qoplar, tashqi qadog‘i ishqalangan. Ichki paket butun.",
  "Банки с помятыми этикетками, без вздутия и следов коррозии.":
    "Yorliqlari g‘ijimlangan bankalar, shishmagan va zanglamagan.",
  "Спелые бананы — лучше использовать в ближайшие 1–2 дня.":
    "Pishgan bananlar — 1–2 kun ichida ishlatgan ma’qul.",
  "Салаты из свежих овощей без майонеза, приготовлены сегодня.":
    "Yangi sabzavotlardan mayonezsiz salatlar, bugun tayyorlangan.",
  "Ланч-боксы, приготовленные сегодня. Хранились в холодильнике при +4 °C.":
    "Bugun tayyorlangan lanch-bokslar. +4 °C da muzlatgichda saqlangan.",
  "Клубника для десертов: часть ягод мягкая, перебрана.":
    "Desertlar uchun qulupnay: ba’zi rezavorlar yumshoq, saralangan.",
  "Черешня из закупки на неделю, перебрана и охлаждена.":
    "Haftalik xariddan olingan gilos, saralangan va sovutilgan.",
  "Нарезанный куском сыр в вакуумной упаковке.":
    "Vakuumli qadoqdagi bo‘lak qilib kesilgan pishloq.",
  "Ананасы, манго, киви и виноград. Отличное состояние.":
    "Ananas, mango, kivi va uzum. A’lo holatda.",

  // Отзывы о передачах
  "Хлеб и лепёшки получили ещё тёплыми — раздали 40 семьям в махалле. Спасибо пекарне за регулярную помощь!":
    "Non va patirni hali issiqligida oldik — mahalladagi 40 ta oilaga tarqatdik. Novvoyxonaga doimiy yordami uchun rahmat!",
  "Овощи отличного качества: на неделю хватило на обеды для 120 подопечных центра.":
    "Sabzavotlar a’lo sifatli: markazning 120 nafar himoyalanuvchisiga bir haftalik tushlik yetdi.",
  "Молоко привезли в термосумке, всё по правилам. Дети из многодетных семей получили его в тот же день.":
    "Sut termosumkada keltirildi, hammasi qoidaga muvofiq. Ko‘p bolali oilalarning bolalari uni o‘sha kuni oldi.",
  "Фрукты раздали в доме престарелых. Всё было свежим — спасибо кафе за оперативность!":
    "Mevalar keksalar uyida tarqatildi. Hammasi yangi edi — kafega tezkorligi uchun rahmat!",
};

const UZ_ALLERGENS: Record<string, string> = {
  глютен: "kleykovina",
  молоко: "sut",
  яйца: "tuxum",
  мак: "ko‘knori",
};

/** Текст товара (название, описание, отзыв) на языке интерфейса */
export function localized<T extends string | null | undefined>(text: T, locale: Locale): T {
  if (!text || locale !== "uz") return text;
  return (UZ[text] ?? text) as T;
}

/** Аллергены: «глютен, молоко» → «kleykovina, sut» */
export function localizedAllergens<T extends string | null | undefined>(text: T, locale: Locale): T {
  if (!text || locale !== "uz") return text;
  return text
    .split(",")
    .map((part) => {
      const word = part.trim();
      return UZ_ALLERGENS[word.toLowerCase()] ?? word;
    })
    .join(", ") as T;
}
