-- ============================================================================
-- GetPro — приватность контактов и подбор заявок по профессиям.
--
-- 1) Публичное портфолио специалиста больше не раскрывает контакты.
--    `profiles` читается только владельцем и контрагентом по заказу;
--    всё публичное отдаётся через представление `public_profiles`,
--    где имя маскировано («Иван К.»), а телефон отсутствует вовсе.
--
-- 2) Открытую заявку видит только специалист с подходящей профессией:
--    сантехник не видит заявку на уборку и не может по ней откликнуться.
--
-- Правило из 0002 сохранено: межтабличные проверки — только через
-- SECURITY DEFINER-функции, иначе политики уходят в рекурсию (42P17).
--
-- Запускать в Supabase SQL Editor поверх 0003. Скрипт идемпотентен.
-- ============================================================================

-- ---------- Маскирование имени ----------------------------------------------
-- «Иван Петров» -> «Иван П.»; «Иван» -> «Иван»; пустое -> ''.
-- Регистр повышается только для латиницы/кириллицы; для иврита upper() — no-op.
create or replace function public.display_name(full_name text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  parts text[];
  n     integer;
begin
  parts := regexp_split_to_array(btrim(coalesce(full_name, '')), '\s+');
  n := array_length(parts, 1);
  if n is null or parts[1] = '' then
    return '';
  end if;
  if n = 1 then
    return parts[1];
  end if;
  return parts[1] || ' ' || upper(left(parts[n], 1)) || '.';
end;
$$;

-- ---------- Вспомогательные SECURITY DEFINER-функции ------------------------

-- Есть ли между текущим пользователем и `other` заказ (любой из двух ролей).
-- Только после этого стороны видят контакты друг друга.
create or replace function public.shares_order_with(other uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.orders o
     where (o.client_id = auth.uid()     and o.specialist_id = other)
        or (o.specialist_id = auth.uid() and o.client_id     = other)
  );
$$;

-- Является ли текущий пользователь специалистом с профессией `cat`.
create or replace function public.can_serve_category(cat text)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.profiles p
     where p.id = auth.uid()
       and p.role in ('specialist'::public.user_role, 'both'::public.user_role)
       and cat = any(p.professions)
  );
$$;

-- То же, но по заявке: категория берётся из самой заявки (в обход RLS).
create or replace function public.can_serve_request(req uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select public.can_serve_category((select r.category from public.requests r where r.id = req));
$$;

-- GIN-индекс по профессиям: используется can_serve_category и фильтром каталога.
create index if not exists profiles_professions_idx
  on public.profiles using gin (professions);

-- ---------- Публичное представление профиля ---------------------------------
-- security_invoker = off: представление исполняется с правами владельца и
-- обходит RLS таблицы `profiles`. Это единственный способ отдать публике
-- подмножество КОЛОНОК (RLS работает на уровне строк, не колонок).
-- Телефона здесь нет, `full_name` заменено на маскированное `display_name`.
drop view if exists public.public_profiles;
create view public.public_profiles with (security_invoker = off) as
  select
    p.id,
    p.role,
    public.display_name(p.full_name) as display_name,
    p.avatar_url,
    p.city,
    p.bio,
    p.professions,
    p.rating_avg,
    p.rating_count,
    p.created_at
  from public.profiles p;

grant select on public.public_profiles to anon, authenticated;

-- ---------- profiles: контакты только своему владельцу и контрагенту --------
drop policy if exists "profiles readable by everyone" on public.profiles;
drop policy if exists "profiles readable by self and counterparties" on public.profiles;
create policy "profiles readable by self and counterparties"
  on public.profiles for select using (
    id = auth.uid()
    or public.shares_order_with(id)
  );

-- ---------- requests: открытую заявку видит только подходящий специалист ----
drop policy if exists "requests visible" on public.requests;
create policy "requests visible"
  on public.requests for select using (
    client_id = auth.uid()
    or public.has_offer_on_request(id)
    or public.has_order_on_request(id)
    or (status = 'open' and public.can_serve_category(category))
  );

-- ---------- offers: откликнуться можно только по своей профессии -----------
drop policy if exists "specialist inserts own offer" on public.offers;
create policy "specialist inserts own offer"
  on public.offers for insert with check (
    specialist_id = auth.uid()
    and public.request_is_open(request_id)
    and public.can_serve_request(request_id)
  );

-- Обновить кэш схемы PostgREST, чтобы представление стало доступно сразу.
notify pgrst, 'reload schema';
