-- =====================================================================
-- «Добро рядом» — схема базы данных
-- Таблицы: профили, организации, категории, продукты, бронирования,
-- доставки, уведомления, жалобы, журнал модерации, заявки партнёров.
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- Перечисления
-- ---------------------------------------------------------------------
create type public.user_role as enum ('donor', 'recipient', 'volunteer', 'admin');
create type public.org_kind as enum ('donor', 'recipient');
create type public.org_status as enum ('pending', 'verified', 'rejected', 'suspended');
create type public.org_type as enum (
  'supermarket', 'grocery', 'cafe', 'restaurant', 'bakery', 'producer', 'other_donor',
  'charity', 'food_bank', 'social_center', 'shelter', 'other_recipient'
);
create type public.storage_type as enum ('ambient', 'chilled', 'frozen');
create type public.expiry_kind as enum ('use_by', 'best_before');
create type public.product_unit as enum ('kg', 'pcs', 'l', 'box', 'pack');
create type public.product_status as enum (
  'draft', 'pending_review', 'published', 'reserved', 'completed', 'expired', 'removed', 'blocked'
);
create type public.reservation_status as enum (
  'pending', 'confirmed', 'rejected', 'cancelled', 'in_transit', 'delivered', 'completed', 'expired'
);
create type public.delivery_status as enum ('open', 'assigned', 'picked_up', 'delivered', 'cancelled');
create type public.complaint_reason as enum (
  'expired', 'damaged_packaging', 'storage_violation', 'wrong_info', 'no_show', 'fraud', 'other'
);
create type public.complaint_status as enum ('open', 'in_review', 'resolved', 'dismissed');

-- ---------------------------------------------------------------------
-- Общие функции
-- ---------------------------------------------------------------------

-- Текущая дата в Узбекистане (UTC+5). Используется во всех проверках сроков годности.
create or replace function public.today_uz()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Tashkent')::date;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Профили пользователей (1:1 с auth.users)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text not null default '' check (char_length(full_name) <= 120),
  phone text check (phone is null or phone ~ '^\+?[0-9 ()-]{7,20}$'),
  role public.user_role not null default 'volunteer',
  city text check (city is null or char_length(city) <= 60),
  locale text not null default 'ru' check (locale in ('ru', 'uz')),
  -- Для волонтёров: допуск к доставкам после проверки администратором
  is_verified boolean not null default false,
  is_blocked boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Организации: доноры (магазины, кафе, пекарни) и получатели (фонды)
-- ---------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  kind public.org_kind not null,
  org_type public.org_type not null,
  name text not null check (char_length(name) between 2 and 160),
  description text check (char_length(description) <= 2000),
  city text not null check (char_length(city) between 2 and 60),
  address text not null check (char_length(address) between 5 and 300),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  working_hours text check (char_length(working_hours) <= 200),
  status public.org_status not null default 'pending',
  status_reason text check (char_length(status_reason) <= 1000),
  verified_at timestamptz,
  verified_by uuid references public.profiles (id) on delete set null,
  -- Максимум одновременно активных броней для организации-получателя
  reservation_limit int not null default 5 check (reservation_limit between 0 and 100),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint org_type_matches_kind check (
    (kind = 'donor' and org_type in ('supermarket', 'grocery', 'cafe', 'restaurant', 'bakery', 'producer', 'other_donor'))
    or (kind = 'recipient' and org_type in ('charity', 'food_bank', 'social_center', 'shelter', 'other_recipient'))
  )
);

create index organizations_status_idx on public.organizations (status, kind);
create index organizations_city_idx on public.organizations (city);

create trigger organizations_updated_at before update on public.organizations
  for each row execute function public.set_updated_at();

-- Реквизиты и контакты организации — закрытые данные, видны только
-- владельцу, администраторам и контрагентам по активной брони.
create table public.organization_private (
  organization_id uuid primary key references public.organizations (id) on delete cascade,
  legal_name text not null check (char_length(legal_name) between 2 and 200),
  -- ИНН (СТИР) юрлица — 9 цифр, ПИНФЛ ИП — 14 цифр
  tax_id text not null check (tax_id ~ '^[0-9]{9}([0-9]{5})?$'),
  contact_name text not null check (char_length(contact_name) between 2 and 120),
  contact_phone text not null check (contact_phone ~ '^\+?[0-9 ()-]{7,20}$'),
  contact_email text check (contact_email is null or contact_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  sanitary_info text check (char_length(sanitary_info) <= 300),
  updated_at timestamptz not null default now()
);

create trigger organization_private_updated_at before update on public.organization_private
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Категории продуктов
-- ---------------------------------------------------------------------
create table public.categories (
  id int generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name_ru text not null check (char_length(name_ru) between 2 and 80),
  name_uz text not null check (char_length(name_uz) between 2 and 80),
  icon text not null default 'package' check (char_length(icon) <= 40),
  image_url text check (char_length(image_url) <= 500),
  -- Скоропортящаяся категория: короткий срок → ручная модерация
  is_perishable boolean not null default false,
  -- Все предложения категории проходят ручную модерацию
  requires_review boolean not null default false,
  -- Минимальные требования к хранению (chilled/frozen запрещают комнатную температуру)
  default_storage public.storage_type not null default 'ambient',
  sort_order int not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Продукты (предложения доноров)
-- ---------------------------------------------------------------------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  category_id int not null references public.categories (id),
  title text not null check (char_length(title) between 3 and 120),
  description text check (char_length(description) <= 2000),
  quantity numeric(10, 2) not null check (quantity > 0 and quantity <= 100000),
  quantity_available numeric(10, 2) not null check (quantity_available >= 0),
  unit public.product_unit not null,
  -- Ориентировочный общий вес (кг) — для статистики спасённых продуктов
  weight_kg numeric(10, 2) check (weight_kg is null or (weight_kg >= 0 and weight_kg <= 100000)),
  boxes_count int check (boxes_count is null or boxes_count between 0 and 1000),
  production_date date,
  expiry_date date not null,
  expiry_kind public.expiry_kind not null default 'use_by',
  storage public.storage_type not null default 'ambient',
  temp_min numeric(4, 1) check (temp_min is null or temp_min between -40 and 30),
  temp_max numeric(4, 1) check (temp_max is null or temp_max between -40 and 30),
  -- Обязательные подтверждения донора
  packaging_intact boolean not null default false,
  labeling_present boolean not null default false,
  storage_confirmed boolean not null default false,
  allergens text check (char_length(allergens) <= 300),
  city text not null check (char_length(city) between 2 and 60),
  pickup_address text not null check (char_length(pickup_address) between 5 and 300),
  lat double precision check (lat between -90 and 90),
  lng double precision check (lng between -180 and 180),
  pickup_from timestamptz not null,
  pickup_until timestamptz not null,
  pickup_notes text check (char_length(pickup_notes) <= 500),
  -- Пути в Storage (bucket product-photos) или https-ссылки демо-данных
  photos text[] not null default '{}' check (coalesce(array_length(photos, 1), 0) <= 5),
  status public.product_status not null default 'draft',
  review_flags text[] not null default '{}',
  moderation_note text check (char_length(moderation_note) <= 1000),
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  published_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint pickup_window_valid check (pickup_until > pickup_from),
  constraint quantity_available_valid check (quantity_available <= quantity),
  constraint temp_range_valid check (temp_min is null or temp_max is null or temp_min <= temp_max)
);

create index products_status_expiry_idx on public.products (status, expiry_date);
create index products_org_idx on public.products (organization_id, created_at desc);
create index products_category_idx on public.products (category_id);
create index products_city_idx on public.products (city);
create index products_title_trgm_idx on public.products using gin (title extensions.gin_trgm_ops);

create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Бронирования
-- ---------------------------------------------------------------------
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  donor_org_id uuid not null references public.organizations (id) on delete cascade,
  recipient_org_id uuid not null references public.organizations (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  quantity numeric(10, 2) not null check (quantity > 0),
  status public.reservation_status not null default 'pending',
  needs_delivery boolean not null default false,
  pickup_at timestamptz not null,
  boxes_count int check (boxes_count is null or boxes_count between 1 and 1000),
  comment text check (char_length(comment) <= 500),
  donor_note text check (char_length(donor_note) <= 500),
  cold_chain_confirmed boolean not null default false,
  -- Отзыв получателя при подтверждении (публикуется только с согласия)
  receipt_note text check (char_length(receipt_note) <= 1000),
  share_story boolean not null default false,
  confirmed_at timestamptz,
  handed_over_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Защита от двойного резервирования: одна активная бронь организации на продукт
create unique index reservations_one_active_per_org
  on public.reservations (product_id, recipient_org_id)
  where status in ('pending', 'confirmed', 'in_transit', 'delivered');

create index reservations_recipient_idx on public.reservations (recipient_org_id, created_at desc);
create index reservations_donor_idx on public.reservations (donor_org_id, created_at desc);
create index reservations_product_idx on public.reservations (product_id);
create index reservations_status_idx on public.reservations (status);

create trigger reservations_updated_at before update on public.reservations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Доставки (задачи волонтёров)
-- ---------------------------------------------------------------------
create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null unique references public.reservations (id) on delete cascade,
  volunteer_id uuid references public.profiles (id) on delete set null,
  status public.delivery_status not null default 'open',
  -- Денормализованные данные: волонтёр видит задачу до того, как стал участником брони
  product_title text not null,
  donor_org_id uuid not null references public.organizations (id) on delete cascade,
  recipient_org_id uuid not null references public.organizations (id) on delete cascade,
  donor_name text not null,
  recipient_name text not null,
  city text not null,
  pickup_address text not null,
  pickup_lat double precision,
  pickup_lng double precision,
  dropoff_address text not null,
  dropoff_lat double precision,
  dropoff_lng double precision,
  window_start timestamptz not null,
  window_end timestamptz not null,
  boxes_count int not null default 1 check (boxes_count between 1 and 1000),
  requires_cold_chain boolean not null default false,
  notes text check (char_length(notes) <= 500),
  volunteer_note text check (char_length(volunteer_note) <= 500),
  assigned_at timestamptz,
  picked_up_at timestamptz,
  delivered_at timestamptz,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index deliveries_status_city_idx on public.deliveries (status, city);
create index deliveries_volunteer_idx on public.deliveries (volunteer_id, status);

create trigger deliveries_updated_at before update on public.deliveries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Уведомления (внутри платформы)
-- ---------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (char_length(type) <= 60),
  payload jsonb not null default '{}'::jsonb,
  link text check (char_length(link) <= 300),
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------------------------------------------------------------------
-- Жалобы
-- ---------------------------------------------------------------------
create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  organization_id uuid references public.organizations (id) on delete cascade,
  reason public.complaint_reason not null,
  details text not null check (char_length(details) between 10 and 2000),
  status public.complaint_status not null default 'open',
  resolution text check (char_length(resolution) <= 1000),
  handled_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  constraint complaint_has_target check (product_id is not null or organization_id is not null)
);

create index complaints_status_idx on public.complaints (status, created_at desc);
create index complaints_product_idx on public.complaints (product_id);

-- ---------------------------------------------------------------------
-- Журнал модерации (аудит действий администраторов и системы)
-- ---------------------------------------------------------------------
create table public.moderation_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (char_length(action) <= 60),
  target_type text not null check (target_type in ('organization', 'product', 'complaint', 'category', 'user', 'reservation', 'delivery')),
  target_id text not null,
  reason text check (char_length(reason) <= 1000),
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index moderation_logs_created_idx on public.moderation_logs (created_at desc);
create index moderation_logs_target_idx on public.moderation_logs (target_type, target_id);

-- ---------------------------------------------------------------------
-- Заявки на подключение партнёров (форма на главной)
-- ---------------------------------------------------------------------
create table public.contact_requests (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  organization text check (char_length(organization) <= 160),
  phone text not null check (phone ~ '^\+?[0-9 ()-]{7,20}$'),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  city text check (char_length(city) <= 60),
  kind text not null default 'partner' check (kind in ('store', 'charity', 'volunteer', 'partner', 'other')),
  message text check (char_length(message) <= 2000),
  status text not null default 'new' check (status in ('new', 'processed')),
  created_at timestamptz not null default now()
);
