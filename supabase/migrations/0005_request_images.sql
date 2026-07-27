-- ============================================================================
-- GetPro — фотографии к заявке.
--
-- Заказчик прикладывает к заявке до 6 снимков («вот такой кран течёт»).
-- Файлы лежат в приватном бакете Storage `request-images`, в таблице
-- хранятся только пути: `requests.images text[]`.
--
-- Приватность как в 0004: бакет НЕ публичный, ссылки выдаются подписанные
-- (createSignedUrls), а право на чтение объекта совпадает с правом видеть
-- саму заявку — сантехник не подсмотрит фото из заявки на уборку.
--
-- Правило из 0002 сохранено: межтабличные проверки (storage.objects ->
-- requests) — только через SECURITY DEFINER-функции.
--
-- Запускать в Supabase SQL Editor поверх 0004. Скрипт идемпотентен.
-- ============================================================================

-- ---------- Колонка с путями к файлам ---------------------------------------
alter table public.requests
  add column if not exists images text[] not null default '{}';

-- Путь строится как `{client_id}/{request_id}/{index}.{ext}` (см. src/lib/images.ts).
-- Проверка не даёт заказчику записать в свою заявку чужой путь: подписать
-- ссылку он всё равно не смог бы (политика ниже), но мусор в данных не нужен.
create or replace function public.request_images_ok(
  imgs  text[],
  owner uuid,
  req   uuid
)
returns boolean
language sql
immutable
set search_path = public
as $$
  select coalesce(array_length(imgs, 1), 0) <= 6
     and coalesce(
           bool_and(p like (owner::text || '/' || req::text || '/%')),
           true
         )
    from unnest(coalesce(imgs, '{}'::text[])) as p;
$$;

alter table public.requests drop constraint if exists requests_images_valid;
alter table public.requests
  add constraint requests_images_valid
  check (public.request_images_ok(images, client_id, id));

-- Поиск заявки по пути файла (нужен политике чтения в Storage).
create index if not exists requests_images_idx
  on public.requests using gin (images);

-- ---------- Бакет -----------------------------------------------------------
-- Приватный: доступ только через подписанные ссылки, выданные тому, кто
-- прошёл RLS-политику чтения. Лимит и типы дублируют src/lib/images.ts.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'request-images',
  'request-images',
  false,
  5242880,                                        -- 5 МБ на файл
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------- Кто может видеть файл -------------------------------------------
-- Право на файл = право видеть заявку, в которой он приложен. Условия
-- повторяют политику "requests visible" (0004). SECURITY DEFINER обязателен:
-- политика на storage.objects не может читать public.requests напрямую.
create or replace function public.can_view_request_image(p_path text)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.requests r
     where p_path = any (r.images)
       and (
         r.client_id = auth.uid()
         or public.has_offer_on_request(r.id)
         or public.has_order_on_request(r.id)
         or (r.status = 'open' and public.can_serve_category(r.category))
       )
  );
$$;

-- ---------- Политики Storage ------------------------------------------------
-- Загрузка: только в свою папку `{auth.uid()}/…`. Заявки в момент загрузки
-- ещё нет (id генерируется в server action), поэтому проверяем владельца папки.
drop policy if exists "request images uploaded to own folder" on storage.objects;
create policy "request images uploaded to own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'request-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Чтение: владелец файла (в т.ч. до вставки заявки) или тот, кому видна заявка.
drop policy if exists "request images visible to request viewers" on storage.objects;
create policy "request images visible to request viewers"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'request-images'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.can_view_request_image(name)
    )
  );

-- Удаление: только своё (откат неудачной публикации заявки).
drop policy if exists "request images removed by owner" on storage.objects;
create policy "request images removed by owner"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'request-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Обновить кэш схемы PostgREST, чтобы новая колонка была видна сразу.
notify pgrst, 'reload schema';
