-- Убирает слово «Демо» из названий, адресов и текстов, которые уже лежат в базе.
-- Запуск: Supabase Studio (http://127.0.0.1:54323) → SQL Editor → вставить → Run.

update public.organizations
set name = upper(left(regexp_replace(name, '^Демо-', ''), 1)) || substr(regexp_replace(name, '^Демо-', ''), 2)
where name like 'Демо-%';

update public.organizations
set address = regexp_replace(address, ' \(демо-адрес\)$', '')
where address like '%(демо-адрес)';

update public.organization_private
set legal_name = regexp_replace(legal_name, ' \(демо\)$', '')
where legal_name like '%(демо)';

update public.profiles set full_name = 'Администратор' where full_name = 'Демо Администратор';

update public.products set description = 'Завершённая передача.' where description = 'Завершённая демо-передача.';

update public.complaints set details = regexp_replace(details, ' \(демо-жалоба\)', '') where details like '%(демо-жалоба)%';
