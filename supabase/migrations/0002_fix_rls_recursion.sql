-- ============================================================================
-- Патч: устранение бесконечной рекурсии в RLS-политиках (ошибка 42P17).
-- Политика requests ссылалась на offers, а offers — на requests, что вызывало
-- взаимную рекурсию. Проверки между таблицами вынесены в SECURITY DEFINER-
-- функции (они обходят RLS и разрывают цикл).
--
-- Запускать в Supabase SQL Editor поверх уже применённого 0001_init.sql.
-- Скрипт идемпотентен — можно выполнять повторно.
-- ============================================================================

-- Вспомогательные функции (обходят RLS -> нет рекурсии).
create or replace function public.is_request_owner(req uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.requests where id = req and client_id = auth.uid());
$$;

create or replace function public.has_offer_on_request(req uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.offers where request_id = req and specialist_id = auth.uid());
$$;

create or replace function public.has_order_on_request(req uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.orders where request_id = req and specialist_id = auth.uid());
$$;

create or replace function public.request_is_open(req uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.requests where id = req and status = 'open');
$$;

-- Пересоздаём проблемные политики без взаимных ссылок между таблицами.
drop policy if exists "requests visible" on public.requests;
create policy "requests visible"
  on public.requests for select using (
    status = 'open'
    or client_id = auth.uid()
    or public.has_offer_on_request(id)
    or public.has_order_on_request(id)
  );

drop policy if exists "offers visible to parties" on public.offers;
create policy "offers visible to parties"
  on public.offers for select using (
    specialist_id = auth.uid()
    or public.is_request_owner(request_id)
  );

drop policy if exists "specialist inserts own offer" on public.offers;
create policy "specialist inserts own offer"
  on public.offers for insert with check (
    specialist_id = auth.uid()
    and public.request_is_open(request_id)
  );
