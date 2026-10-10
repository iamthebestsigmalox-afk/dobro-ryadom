/**
 * Демонстрационные данные «Добро рядом».
 *
 *   npm run seed:demo            — пересоздать демо-данные
 *   npm run seed:demo -- --clean — только удалить демо-данные
 *
 * Все демо-записи помечены is_demo = true и на сайте показываются с меткой «Демо».
 * Демо-аккаунты используют домен @demo.dobro-ryadom.test (зарезервированная зона .test).
 * Скрипт отказывается работать с удалённой базой без флага --allow-remote.
 */
import { config } from "dotenv";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "../src/lib/supabase/database.types";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const PASSWORD = process.env.DEMO_PASSWORD ?? "DemoPass2026";
const DOMAIN = "demo.dobro-ryadom.test";
const args = new Set(process.argv.slice(2));

if (!URL || !SERVICE_KEY || !ANON_KEY) {
  console.error("Укажите NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY и SUPABASE_SERVICE_ROLE_KEY в .env.local");
  process.exit(1);
}
if (!/127\.0\.0\.1|localhost/.test(URL) && !args.has("--allow-remote")) {
  console.error(`База ${URL} не локальная. Чтобы загрузить демо-данные в неё, добавьте флаг --allow-remote.`);
  process.exit(1);
}

const admin = createClient<Database>(URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

const UNSPLASH = (id: string) => `https://images.unsplash.com/${id}`;
const TASHKENT_TZ = "+05:00";

function tashkentDate(offsetDays: number): string {
  const now = new Date();
  const local = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(now);
  const d = new Date(`${local}T12:00:00${TASHKENT_TZ}`);
  d.setDate(d.getDate() + offsetDays);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tashkent" }).format(d);
}

function daysAgo(n: number, hour = 14): string {
  return new Date(`${tashkentDate(-n)}T${String(hour).padStart(2, "0")}:00:00${TASHKENT_TZ}`).toISOString();
}

type DemoUser = {
  key: string;
  role: "donor" | "recipient" | "volunteer" | "admin";
  full_name: string;
  phone: string;
  city: string;
  verify?: boolean;
  org?: {
    org_type: string;
    name: string;
    legal_name: string;
    tax_id: string;
    city: string;
    address: string;
    lat: number;
    lng: number;
    working_hours?: string;
    description?: string;
  };
};

const USERS: DemoUser[] = [
  { key: "admin", role: "admin", full_name: "Демо Администратор", phone: "+998 90 000 00 01", city: "tashkent" },
  {
    key: "bakery",
    role: "donor",
    full_name: "Дилноза Каримова",
    phone: "+998 90 000 00 02",
    city: "tashkent",
    org: {
      org_type: "bakery",
      name: "Демо-пекарня «Тандыр и мука»",
      legal_name: "ООО «Тандыр и мука» (демо)",
      tax_id: "300000002",
      city: "tashkent",
      address: "Юнусабад, 4-й квартал, 12 (демо-адрес)",
      lat: 41.3486,
      lng: 69.2869,
      working_hours: "Ежедневно 07:00–21:00",
      description: "Пекарня полного цикла: хлеб, лепёшки и выпечка. Передаём нераспроданное за день.",
    },
  },
  {
    key: "market",
    role: "donor",
    full_name: "Алишер Рахимов",
    phone: "+998 90 000 00 03",
    city: "tashkent",
    org: {
      org_type: "supermarket",
      name: "Демо-супермаркет «Свежий квартал»",
      legal_name: "ООО «Свежий квартал» (демо)",
      tax_id: "300000003",
      city: "tashkent",
      address: "Чиланзар, 9-й квартал, 5 (демо-адрес)",
      lat: 41.2856,
      lng: 69.2034,
      working_hours: "Ежедневно 08:00–23:00",
      description: "Супермаркет у дома. Овощи, фрукты, молочная продукция и бакалея.",
    },
  },
  {
    key: "cafe",
    role: "donor",
    full_name: "Шахзод Юсупов",
    phone: "+998 90 000 00 04",
    city: "samarkand",
    org: {
      org_type: "cafe",
      name: "Демо-кафе «Зелёный дворик»",
      legal_name: "ЧП «Зелёный дворик» (демо)",
      tax_id: "300000004",
      city: "samarkand",
      address: "ул. Университетская, 3 (демо-адрес)",
      lat: 39.6548,
      lng: 66.9628,
      working_hours: "Пн–Сб 09:00–22:00",
      description: "Кафе здоровой еды: салаты, ланч-боксы, фрукты.",
    },
  },
  {
    key: "newshop",
    role: "donor",
    full_name: "Нодира Азимова",
    phone: "+998 90 000 00 05",
    city: "bukhara",
    verify: false,
    org: {
      org_type: "grocery",
      name: "Демо-магазин «Махалля маркет»",
      legal_name: "ЧП «Махалля маркет» (демо)",
      tax_id: "300000005",
      city: "bukhara",
      address: "ул. Накшбанди, 20 (демо-адрес)",
      lat: 39.7747,
      lng: 64.4286,
      working_hours: "Ежедневно 08:00–20:00",
    },
  },
  {
    key: "fund",
    role: "recipient",
    full_name: "Гульнара Саидова",
    phone: "+998 90 000 00 06",
    city: "tashkent",
    org: {
      org_type: "charity",
      name: "Демо-фонд «Тёплый дом»",
      legal_name: "ННО «Тёплый дом» (демо)",
      tax_id: "300000006",
      city: "tashkent",
      address: "Мирабад, ул. Афросиаб, 7 (демо-адрес)",
      lat: 41.2952,
      lng: 69.2787,
      working_hours: "Пн–Пт 09:00–18:00",
      description: "Помогаем многодетным семьям и одиноким пожилым людям продуктовыми наборами.",
    },
  },
  {
    key: "center",
    role: "recipient",
    full_name: "Бахтиёр Назаров",
    phone: "+998 90 000 00 07",
    city: "tashkent",
    org: {
      org_type: "social_center",
      name: "Демо-центр «Махалля помогает»",
      legal_name: "ННО «Махалля помогает» (демо)",
      tax_id: "300000007",
      city: "tashkent",
      address: "Сергели, 6-й квартал, 14 (демо-адрес)",
      lat: 41.2275,
      lng: 69.2189,
      working_hours: "Ежедневно 10:00–19:00",
      description: "Социальная столовая и пункт выдачи продуктов.",
    },
  },
  {
    key: "foodbank",
    role: "recipient",
    full_name: "Ойбек Хамидов",
    phone: "+998 90 000 00 08",
    city: "samarkand",
    org: {
      org_type: "food_bank",
      name: "Демо-банк еды «Рядом»",
      legal_name: "ННО «Банк еды Рядом» (демо)",
      tax_id: "300000008",
      city: "samarkand",
      address: "ул. Рудаки, 41 (демо-адрес)",
      lat: 39.6461,
      lng: 66.9437,
      working_hours: "Пн–Сб 09:00–17:00",
    },
  },
  { key: "volunteer", role: "volunteer", full_name: "Мадина Турсунова", phone: "+998 90 000 00 09", city: "tashkent" },
  { key: "volunteer2", role: "volunteer", full_name: "Жасур Эргашев", phone: "+998 90 000 00 10", city: "samarkand", verify: false },
];

type DemoProduct = {
  org: string;
  title: string;
  category: string;
  quantity: number;
  unit: "kg" | "pcs" | "l" | "box" | "pack";
  weight_kg?: number;
  boxes?: number;
  expiryIn: number;
  expiry_kind?: "use_by" | "best_before";
  storage?: "ambient" | "chilled" | "frozen";
  temp?: [number | null, number];
  photo: string;
  description: string;
  allergens?: string;
  status?: "published" | "pending_review" | "draft";
  reviewed?: boolean;
};

const PRODUCTS: DemoProduct[] = [
  { org: "bakery", title: "Хлеб пшеничный нарезной", category: "bakery", quantity: 25, unit: "pcs", weight_kg: 12.5, boxes: 2, expiryIn: 1, photo: "photo-1598373182133-52452f7691ef", description: "Нарезной хлеб вчерашней выпечки в заводской упаковке. Мягкий, без признаков плесени.", allergens: "глютен" },
  { org: "bakery", title: "Лепёшки тандырные (нон)", category: "bakery", quantity: 40, unit: "pcs", weight_kg: 20, boxes: 3, expiryIn: 1, photo: "photo-1509440159596-0249088772ff", description: "Тандырные лепёшки, испечённые сегодня утром. Упакованы в пакеты по 5 штук.", allergens: "глютен" },
  { org: "bakery", title: "Круассаны со сливочным маслом", category: "bakery", quantity: 30, unit: "pcs", weight_kg: 2.4, boxes: 1, expiryIn: 0, photo: "photo-1555507036-ab1f4038808a", description: "Круассаны сегодняшней выпечки. Срок годности — до конца дня.", allergens: "глютен, молоко, яйца" },
  { org: "bakery", title: "Ржаной хлеб цельнозерновой", category: "bakery", quantity: 15, unit: "pcs", weight_kg: 9, boxes: 1, expiryIn: 2, photo: "photo-1549931319-a545dcf3bc73", description: "Ржано-пшеничный хлеб на закваске, в индивидуальной упаковке.", allergens: "глютен" },
  { org: "bakery", title: "Ассорти сладкой выпечки", category: "sweets", quantity: 20, unit: "pcs", weight_kg: 2, boxes: 1, expiryIn: 1, photo: "photo-1568254183919-78a4f43a2877", description: "Булочки с изюмом, маком и корицей. Без кремовых начинок.", allergens: "глютен, молоко, яйца, мак" },
  { org: "market", title: "Яблоки сезонные", category: "fruits", quantity: 60, unit: "kg", boxes: 4, expiryIn: 6, expiry_kind: "best_before", photo: "photo-1567306226416-28f0efdc88ce", description: "Яблоки с небольшими внешними дефектами кожуры. Отобраны вручную, гнилых нет." },
  { org: "market", title: "Набор овощей: морковь, картофель, перец", category: "vegetables", quantity: 45, unit: "kg", boxes: 3, expiryIn: 5, expiry_kind: "best_before", photo: "photo-1579113800032-c38bd7635818", description: "Овощи нестандартной формы — полностью пригодны для приготовления пищи." },
  { org: "market", title: "Брокколи свежая", category: "vegetables", quantity: 8, unit: "kg", boxes: 1, expiryIn: 3, photo: "photo-1615485290382-441e4d049cb5", description: "Брокколи с последней поставки, хранилась в холодильной витрине." },
  { org: "market", title: "Молоко 3,2% (пакеты по 1 л)", category: "dairy", quantity: 24, unit: "l", boxes: 2, expiryIn: 2, storage: "chilled", temp: [2, 6], photo: "photo-1550583724-b2692b85b150", description: "Пастеризованное молоко, упаковка без повреждений. Требует холодильника.", allergens: "молоко", reviewed: true },
  { org: "market", title: "Йогурт натуральный", category: "dairy", quantity: 36, unit: "pcs", weight_kg: 4.5, boxes: 2, expiryIn: 1, storage: "chilled", temp: [2, 6], photo: "photo-1571212515416-fef01fc43637", description: "Йогурт в стаканчиках по 125 г. Срок годности истекает завтра.", allergens: "молоко", status: "pending_review" },
  { org: "market", title: "Яйца куриные С1", category: "eggs", quantity: 180, unit: "pcs", weight_kg: 10.8, boxes: 2, expiryIn: 10, photo: "photo-1582722872445-44dc5f7e3c8f", description: "Лотки по 30 штук, целые, без трещин. Остаток после переупаковки." },
  { org: "market", title: "Рис девзира", category: "grocery", quantity: 50, unit: "kg", boxes: 2, expiryIn: 45, expiry_kind: "best_before", photo: "photo-1586201375761-83865001e31c", description: "Мешки по 5 кг с потёртой внешней упаковкой. Внутренний пакет цел." },
  { org: "market", title: "Консервы овощные", category: "canned", quantity: 48, unit: "pcs", weight_kg: 24, boxes: 2, expiryIn: 20, expiry_kind: "best_before", photo: "photo-1584263347416-85a696b4eda7", description: "Банки с помятыми этикетками, без вздутия и следов коррозии." },
  { org: "market", title: "Бананы", category: "fruits", quantity: 25, unit: "kg", boxes: 2, expiryIn: 2, photo: "photo-1528825871115-3581a5387919", description: "Спелые бананы — лучше использовать в ближайшие 1–2 дня." },
  { org: "cafe", title: "Салаты в контейнерах", category: "ready-meals", quantity: 20, unit: "pcs", weight_kg: 6, boxes: 1, expiryIn: 1, storage: "chilled", temp: [2, 6], photo: "photo-1512621776951-a57141f2eefd", description: "Салаты из свежих овощей без майонеза, приготовлены сегодня.", status: "pending_review" },
  { org: "cafe", title: "Ланч-боксы с овощами и крупами", category: "ready-meals", quantity: 15, unit: "pcs", weight_kg: 6, boxes: 1, expiryIn: 1, storage: "chilled", temp: [2, 6], photo: "photo-1569420077790-afb136b3bb8c", description: "Ланч-боксы, приготовленные сегодня. Хранились в холодильнике при +4 °C.", reviewed: true },
  { org: "cafe", title: "Клубника", category: "fruits", quantity: 6, unit: "kg", boxes: 1, expiryIn: 1, photo: "photo-1601004890684-d8cbf643f5f2", description: "Клубника для десертов: часть ягод мягкая, перебрана." },
  { org: "cafe", title: "Черешня", category: "fruits", quantity: 10, unit: "kg", boxes: 1, expiryIn: 2, photo: "photo-1559181567-c3190ca9959b", description: "Черешня из закупки на неделю, перебрана и охлаждена." },
  { org: "cafe", title: "Сыр твёрдый", category: "dairy", quantity: 4, unit: "kg", boxes: 1, expiryIn: 7, storage: "chilled", temp: [2, 6], photo: "photo-1486297678162-eb2a19b0a32d", description: "Нарезанный куском сыр в вакуумной упаковке.", allergens: "молоко" },
  { org: "cafe", title: "Фруктовое ассорти", category: "fruits", quantity: 18, unit: "kg", boxes: 2, expiryIn: 3, photo: "photo-1619566636858-adf3ef46400b", description: "Ананасы, манго, киви и виноград. Отличное состояние." },
];

// Завершённые передачи прошлых дней (для истории и статистики)
const HISTORY = [
  { donor: "bakery", recipient: "fund", title: "Хлеб и лепёшки", category: "bakery", quantity: 60, unit: "pcs" as const, weight_kg: 30, ago: 12, photo: "photo-1517433670267-08bbd4be890f", note: "Хлеб и лепёшки получили ещё тёплыми — раздали 40 семьям в махалле. Спасибо пекарне за регулярную помощь!" },
  { donor: "market", recipient: "center", title: "Овощи для социальной столовой", category: "vegetables", quantity: 80, unit: "kg" as const, ago: 7, photo: "photo-1557844352-761f2565b576", note: "Овощи отличного качества: на неделю хватило на обеды для 120 подопечных центра." },
  { donor: "market", recipient: "fund", title: "Молочные продукты", category: "dairy", quantity: 30, unit: "l" as const, ago: 4, photo: "photo-1550583724-b2692b85b150", note: "Молоко привезли в термосумке, всё по правилам. Дети из многодетных семей получили его в тот же день.", storage: "chilled" as const },
  { donor: "cafe", recipient: "foodbank", title: "Фрукты", category: "fruits", quantity: 25, unit: "kg" as const, ago: 2, photo: "photo-1610832958506-aa56368176cf", note: "Фрукты раздали в доме престарелых. Всё было свежим — спасибо кафе за оперативность!" },
  { donor: "bakery", recipient: "center", title: "Выпечка", category: "bakery", quantity: 35, unit: "pcs" as const, weight_kg: 7, ago: 1, photo: "photo-1568254183919-78a4f43a2877", note: null },
];

function fail(step: string, error: { message: string } | null) {
  if (error) {
    console.error(`✗ ${step}: ${error.message}`);
    process.exit(1);
  }
}

async function clean() {
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  fail("listUsers", error);
  const demoUsers = data.users.filter((u) => u.email?.endsWith(`@${DOMAIN}`));
  // Сначала удаляем бизнес-данные (каскадно через организации), затем пользователей
  await admin.from("organizations").delete().eq("is_demo", true);
  for (const u of demoUsers) {
    const { error: delError } = await admin.auth.admin.deleteUser(u.id);
    fail(`deleteUser ${u.email}`, delError);
  }
  console.log(`✓ Удалено демо-аккаунтов: ${demoUsers.length}`);
}

async function signedInClient(email: string): Promise<SupabaseClient<Database>> {
  const client = createClient<Database>(URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  fail(`signIn ${email}`, error);
  return client;
}

async function seed() {
  const ids: Record<string, { user: string; org?: string; email: string }> = {};

  for (const u of USERS) {
    const email = `${u.key}@${DOMAIN}`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: {
        role: u.role === "admin" ? "volunteer" : u.role,
        full_name: u.full_name,
        phone: u.phone,
        city: u.city,
        locale: "ru",
        ...(u.org ? { org: { ...u.org, contact_name: u.full_name, contact_phone: u.phone } } : {}),
      },
    });
    fail(`createUser ${email}`, error);
    ids[u.key] = { user: data.user!.id, email };

    const { error: profileError } = await admin
      .from("profiles")
      .update({ is_demo: true, role: u.role, is_verified: u.role === "volunteer" ? u.verify !== false : false })
      .eq("id", data.user!.id);
    fail("profile", profileError);

    if (u.org) {
      const { data: org, error: orgError } = await admin
        .from("organizations")
        .update({
          is_demo: true,
          ...(u.verify === false ? {} : { status: "verified" as const, verified_at: daysAgo(30), verified_by: ids.admin?.user ?? null }),
        })
        .eq("owner_id", data.user!.id)
        .select("id")
        .single();
      fail("organization", orgError);
      ids[u.key].org = org!.id;
    }
  }
  console.log(`✓ Демо-аккаунты: ${USERS.length}`);

  const { data: categories } = await admin.from("categories").select("id, slug");
  const cat = (slug: string) => categories!.find((c) => c.slug === slug)!.id;
  const orgInfo = Object.fromEntries(USERS.filter((u) => u.org).map((u) => [u.key, u.org!]));

  const now = Date.now();
  const productIds: Record<string, string> = {};
  const rows = PRODUCTS.map((p) => {
    const org = orgInfo[p.org];
    const expiry = tashkentDate(p.expiryIn);
    const endOfExpiry = new Date(`${expiry}T23:30:00${TASHKENT_TZ}`).getTime();
    const until = Math.min(endOfExpiry, now + 3 * 86_400_000);
    return {
      organization_id: ids[p.org].org!,
      created_by: ids[p.org].user,
      category_id: cat(p.category),
      title: p.title,
      description: p.description,
      quantity: p.quantity,
      quantity_available: p.quantity,
      unit: p.unit,
      weight_kg: p.weight_kg ?? null,
      boxes_count: p.boxes ?? null,
      production_date: tashkentDate(Math.min(0, p.expiryIn - 3)),
      expiry_date: expiry,
      expiry_kind: p.expiry_kind ?? "use_by",
      storage: p.storage ?? "ambient",
      temp_min: p.temp?.[0] ?? null,
      temp_max: p.temp?.[1] ?? null,
      packaging_intact: true,
      labeling_present: true,
      storage_confirmed: true,
      allergens: p.allergens ?? null,
      city: org.city,
      pickup_address: org.address,
      lat: org.lat + (Math.random() - 0.5) * 0.004,
      lng: org.lng + (Math.random() - 0.5) * 0.004,
      pickup_from: new Date(now - 3_600_000).toISOString(),
      pickup_until: new Date(until).toISOString(),
      pickup_notes: "Подойдите к администратору смены, назовите номер брони.",
      photos: [UNSPLASH(p.photo)],
      status: p.status ?? "published",
      reviewed_at: p.reviewed ? daysAgo(0, 9) : null,
      reviewed_by: p.reviewed ? ids.admin.user : null,
      is_demo: true,
    };
  }).filter((r) => new Date(r.pickup_until).getTime() > now + 30 * 60_000);

  for (const row of rows) {
    const { data, error } = await admin.from("products").insert(row).select("id, title").single();
    fail(`product ${row.title}`, error);
    productIds[data!.title] = data!.id;
  }
  console.log(`✓ Предложения: ${rows.length}`);

  for (const h of HISTORY) {
    const donor = orgInfo[h.donor];
    const expiry = tashkentDate(-h.ago + 1);
    const { data: product, error } = await admin
      .from("products")
      .insert({
        organization_id: ids[h.donor].org!,
        created_by: ids[h.donor].user,
        category_id: cat(h.category),
        title: h.title,
        description: "Завершённая демо-передача.",
        quantity: h.quantity,
        quantity_available: 0,
        unit: h.unit,
        weight_kg: "weight_kg" in h ? (h.weight_kg ?? null) : null,
        expiry_date: expiry,
        storage: "storage" in h && h.storage ? h.storage : "ambient",
        temp_min: "storage" in h && h.storage ? 2 : null,
        temp_max: "storage" in h && h.storage ? 6 : null,
        packaging_intact: true,
        labeling_present: true,
        storage_confirmed: true,
        city: donor.city,
        pickup_address: donor.address,
        lat: donor.lat,
        lng: donor.lng,
        pickup_from: daysAgo(h.ago, 9),
        pickup_until: daysAgo(h.ago, 20),
        photos: [UNSPLASH(h.photo)],
        status: "completed",
        published_at: daysAgo(h.ago, 9),
        is_demo: true,
      })
      .select("id")
      .single();
    fail(`history product ${h.title}`, error);

    const { error: resError } = await admin.from("reservations").insert({
      product_id: product!.id,
      donor_org_id: ids[h.donor].org!,
      recipient_org_id: ids[h.recipient].org!,
      created_by: ids[h.recipient].user,
      quantity: h.quantity,
      status: "completed",
      pickup_at: daysAgo(h.ago, 15),
      confirmed_at: daysAgo(h.ago, 11),
      handed_over_at: daysAgo(h.ago, 15),
      completed_at: daysAgo(h.ago, 17),
      receipt_note: h.note,
      share_story: Boolean(h.note),
      cold_chain_confirmed: "storage" in h && Boolean(h.storage),
      is_demo: true,
      created_at: daysAgo(h.ago, 10),
    });
    fail(`history reservation ${h.title}`, resError);
  }
  console.log(`✓ Завершённые передачи: ${HISTORY.length}`);

  // Активные процессы — через настоящие RPC-функции от имени пользователей
  const inTwoHours = new Date(now + 2 * 3_600_000).toISOString();
  const fund = await signedInClient(ids.fund.email);
  const center = await signedInClient(ids.center.email);
  const market = await signedInClient(ids.market.email);

  const apples = productIds["Яблоки сезонные"];
  const milk = productIds["Молоко 3,2% (пакеты по 1 л)"];
  const bread = productIds["Хлеб пшеничный нарезной"];
  const bananas = productIds["Бананы"];

  if (apples) {
    const { data: r1, error } = await fund.rpc("reserve_product", {
      p_product_id: apples,
      p_quantity: 15,
      p_pickup_at: inTwoHours,
      p_needs_delivery: true,
      p_comment: "У фонда нет машины — просим доставку волонтёром.",
    });
    fail("reserve apples", error);
    fail("confirm apples", (await market.rpc("reservation_action", { p_reservation_id: r1!, p_action: "confirm", p_note: "Коробки у служебного входа.", p_boxes: 2 })).error);
  }
  if (milk) {
    const { data: r2, error } = await fund.rpc("reserve_product", {
      p_product_id: milk,
      p_quantity: 6,
      p_pickup_at: inTwoHours,
      p_cold_chain_confirmed: true,
      p_comment: "Заберём сами, есть термосумка.",
    });
    fail("reserve milk", error);
    fail("confirm milk", (await market.rpc("reservation_action", { p_reservation_id: r2!, p_action: "confirm" })).error);
    fail("hand over milk", (await market.rpc("reservation_action", { p_reservation_id: r2!, p_action: "hand_over" })).error);
  }
  if (bread) {
    fail(
      "reserve bread",
      (await center.rpc("reserve_product", { p_product_id: bread, p_quantity: 10, p_pickup_at: inTwoHours, p_comment: "Для социальной столовой." })).error,
    );
  }
  if (bananas) {
    fail(
      "complaint",
      (
        await center.from("complaints").insert({
          reporter_id: ids.center.user,
          product_id: bananas,
          reason: "wrong_info",
          details: "На фото зелёные бананы, а по описанию спелые — просим уточнить состояние (демо-жалоба).",
        })
      ).error,
    );
  }

  const demoOrgs = Object.values(ids).map((i) => i.org).filter(Boolean) as string[];
  await admin.from("reservations").update({ is_demo: true }).in("recipient_org_id", demoOrgs);
  await admin.from("deliveries").update({ is_demo: true }).in("recipient_org_id", demoOrgs);
  console.log("✓ Брони, доставка и жалоба созданы через RPC");

  console.log(`\nДемо-аккаунты (пароль для всех: ${PASSWORD}):`);
  for (const u of USERS) {
    const note = u.verify === false ? " — ожидает проверки" : "";
    console.log(`  ${u.role.padEnd(9)} ${ids[u.key].email}${note}`);
  }
}

async function main() {
  await clean();
  if (!args.has("--clean")) await seed();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
