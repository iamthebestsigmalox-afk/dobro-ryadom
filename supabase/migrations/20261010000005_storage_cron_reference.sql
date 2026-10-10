-- =====================================================================
-- Хранилище фотографий, планировщик и справочник категорий
-- =====================================================================

-- ---------------------------------------------------------------------
-- Storage: фотографии продуктов
--  * публичное чтение (фото опубликованных предложений видны всем);
--  * загрузка только донором и только в папку своей организации;
--  * ограничение размера (5 МБ) и типов файлов (JPEG, PNG, WebP).
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "product_photos_insert_own_folder" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'product-photos'
    and (storage.foldername(name))[1] = (select public.my_org_id())::text
    and (select public.current_app_role()) = 'donor'
  );

create policy "product_photos_select_own_folder" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'product-photos'
    and (storage.foldername(name))[1] = (select public.my_org_id())::text
  );

create policy "product_photos_delete_own_folder" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'product-photos'
    and (storage.foldername(name))[1] = (select public.my_org_id())::text
  );

-- ---------------------------------------------------------------------
-- pg_cron: автоматическое снятие просроченных предложений и броней.
-- Если расширение недоступно, каталог всё равно скрывает просроченное
-- через RLS, а функцию можно вызывать вручную.
-- ---------------------------------------------------------------------
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('dobro-expire-overdue', '*/15 * * * *', 'select public.expire_overdue()');
exception when others then
  raise notice 'pg_cron is not available: %', sqlerrm;
end;
$$;

-- ---------------------------------------------------------------------
-- Справочник категорий (рабочие данные, не демо)
-- ---------------------------------------------------------------------
insert into public.categories (slug, name_ru, name_uz, icon, image_url, is_perishable, requires_review, default_storage, sort_order)
values
  ('bakery', 'Хлеб и выпечка', 'Non va pishiriqlar', 'croissant',
   'https://images.unsplash.com/photo-1509440159596-0249088772ff', false, false, 'ambient', 10),
  ('vegetables', 'Овощи и зелень', 'Sabzavotlar va ko''katlar', 'carrot',
   'https://images.unsplash.com/photo-1557844352-761f2565b576', false, false, 'ambient', 20),
  ('fruits', 'Фрукты и ягоды', 'Mevalar va rezavorlar', 'apple',
   'https://images.unsplash.com/photo-1610832958506-aa56368176cf', false, false, 'ambient', 30),
  ('dairy', 'Молочные продукты', 'Sut mahsulotlari', 'milk',
   'https://images.unsplash.com/photo-1550583724-b2692b85b150', true, false, 'chilled', 40),
  ('meat-fish', 'Мясо, птица и рыба', 'Go''sht, parranda va baliq', 'beef',
   'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f', true, true, 'chilled', 50),
  ('ready-meals', 'Готовая еда', 'Tayyor taomlar', 'soup',
   'https://images.unsplash.com/photo-1569420077790-afb136b3bb8c', true, true, 'chilled', 60),
  ('grocery', 'Бакалея и крупы', 'Baqqollik va yormalar', 'wheat',
   'https://images.unsplash.com/photo-1586201375761-83865001e31c', false, false, 'ambient', 70),
  ('canned', 'Консервы', 'Konservalar', 'package',
   'https://images.unsplash.com/photo-1584263347416-85a696b4eda7', false, false, 'ambient', 80),
  ('eggs', 'Яйца', 'Tuxum', 'egg',
   'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f', false, false, 'ambient', 90),
  ('sweets', 'Кондитерские изделия', 'Qandolat mahsulotlari', 'cake-slice',
   'https://images.unsplash.com/photo-1488477181946-6428a0291777', true, false, 'ambient', 100),
  ('frozen', 'Замороженные продукты', 'Muzlatilgan mahsulotlar', 'snowflake',
   'https://images.unsplash.com/photo-1488900128323-21503983a07e', false, false, 'frozen', 110),
  ('baby-food', 'Детское питание', 'Bolalar ovqati', 'baby',
   'https://images.unsplash.com/photo-1584473457406-6240486418e9', false, true, 'ambient', 120)
on conflict (slug) do nothing;
