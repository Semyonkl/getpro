-- ============================================================================
-- GetPro — маркетплейс заявок на услуги специалистов
-- Полная инициализация БД: типы, таблицы, индексы, RLS, триггеры, RPC.
-- Запускать в Supabase SQL Editor (или через supabase db push).
-- ============================================================================

-- ---------- Enums -----------------------------------------------------------
create type public.user_role     as enum ('client', 'specialist', 'both');
create type public.request_status as enum ('open', 'assigned', 'completed', 'cancelled');
create type public.offer_status   as enum ('active', 'accepted', 'declined', 'expired');
create type public.order_status   as enum ('in_progress', 'completed', 'cancelled');

-- ---------- profiles --------------------------------------------------------
-- Расширяет auth.users. id совпадает с auth.users.id.
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  role          public.user_role not null default 'client',
  full_name     text not null default '',
  avatar_url    text,
  phone         text,
  city          text,
  bio           text,                       -- описание для специалиста
  professions   text[] not null default '{}', -- профессии специалиста
  rating_avg    numeric(3,2) not null default 0,   -- денормализовано (триггер)
  rating_count  integer not null default 0,        -- денормализовано (триггер)
  created_at    timestamptz not null default now()
);

-- ---------- requests (заявки заказчиков) ------------------------------------
create table public.requests (
  id                uuid primary key default gen_random_uuid(),
  client_id         uuid not null references public.profiles (id) on delete cascade,
  title             text not null,
  description       text not null,
  category          text not null,            -- тип работы / профессия
  city              text,
  address_hint      text,
  desired_time_from timestamptz,
  desired_time_to   timestamptz,
  budget_hint       numeric(12,2),            -- необязательный ориентир бюджета
  status            public.request_status not null default 'open',
  created_at        timestamptz not null default now()
);
create index requests_status_idx    on public.requests (status);
create index requests_category_idx  on public.requests (category);
create index requests_client_idx    on public.requests (client_id);
create index requests_created_idx   on public.requests (created_at desc);

-- ---------- offers (предложения специалистов) -------------------------------
create table public.offers (
  id            uuid primary key default gen_random_uuid(),
  request_id    uuid not null references public.requests (id) on delete cascade,
  specialist_id uuid not null references public.profiles (id) on delete cascade,
  price         numeric(12,2) not null check (price >= 0),
  message       text not null default '',
  valid_until   timestamptz not null,        -- срок действия предложения
  status        public.offer_status not null default 'active',
  created_at    timestamptz not null default now(),
  unique (request_id, specialist_id)          -- одно предложение на заявку
);
create index offers_request_idx    on public.offers (request_id);
create index offers_specialist_idx on public.offers (specialist_id);

-- ---------- orders (заказы = принятые предложения) --------------------------
create table public.orders (
  id            uuid primary key default gen_random_uuid(),
  request_id    uuid not null references public.requests (id) on delete cascade,
  offer_id      uuid not null references public.offers (id)   on delete cascade,
  client_id     uuid not null references public.profiles (id) on delete cascade,
  specialist_id uuid not null references public.profiles (id) on delete cascade,
  agreed_price  numeric(12,2) not null,
  status        public.order_status not null default 'in_progress',
  created_at    timestamptz not null default now(),
  completed_at  timestamptz,
  unique (request_id)                         -- один заказ на заявку
);
create index orders_client_idx     on public.orders (client_id);
create index orders_specialist_idx on public.orders (specialist_id);

-- ---------- reviews (отзывы) ------------------------------------------------
create table public.reviews (
  id                   uuid primary key default gen_random_uuid(),
  order_id             uuid not null references public.orders (id) on delete cascade,
  author_id            uuid not null references public.profiles (id) on delete cascade,
  target_specialist_id uuid not null references public.profiles (id) on delete cascade,
  rating               integer not null check (rating between 1 and 5),
  comment              text not null default '',
  created_at           timestamptz not null default now(),
  unique (order_id)                           -- один отзыв на заказ
);
create index reviews_target_idx on public.reviews (target_specialist_id);

-- ============================================================================
-- Триггеры
-- ============================================================================

-- Автосоздание профиля при регистрации пользователя.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Пересчёт рейтинга специалиста после изменения отзывов.
create or replace function public.recalc_specialist_rating()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  target uuid := coalesce(new.target_specialist_id, old.target_specialist_id);
begin
  update public.profiles p
     set rating_avg = coalesce((
           select round(avg(r.rating)::numeric, 2)
             from public.reviews r
            where r.target_specialist_id = target), 0),
         rating_count = (
           select count(*)
             from public.reviews r
            where r.target_specialist_id = target)
   where p.id = target;
  return null;
end;
$$;

create trigger reviews_recalc_rating
  after insert or update or delete on public.reviews
  for each row execute function public.recalc_specialist_rating();

-- ============================================================================
-- RPC: атомарное принятие предложения
-- ============================================================================
-- Заказчик принимает предложение: offer -> accepted, остальные -> declined,
-- request -> assigned, создаётся order. Всё в одной транзакции.
create or replace function public.accept_offer(p_offer_id uuid)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  v_offer   public.offers;
  v_request public.requests;
  v_order_id uuid;
begin
  select * into v_offer from public.offers where id = p_offer_id for update;
  if not found then
    raise exception 'Offer not found';
  end if;

  select * into v_request from public.requests where id = v_offer.request_id for update;
  if not found then
    raise exception 'Request not found';
  end if;

  -- Только владелец заявки может принять предложение.
  if v_request.client_id <> auth.uid() then
    raise exception 'Not authorized';
  end if;

  if v_request.status <> 'open' then
    raise exception 'Request is not open';
  end if;

  if v_offer.status <> 'active' then
    raise exception 'Offer is not active';
  end if;

  update public.offers
     set status = 'accepted'
   where id = v_offer.id;

  update public.offers
     set status = 'declined'
   where request_id = v_request.id
     and id <> v_offer.id
     and status = 'active';

  update public.requests
     set status = 'assigned'
   where id = v_request.id;

  insert into public.orders (request_id, offer_id, client_id, specialist_id, agreed_price)
  values (v_request.id, v_offer.id, v_request.client_id, v_offer.specialist_id, v_offer.price)
  returning id into v_order_id;

  return v_order_id;
end;
$$;

-- RPC: завершение заказа заказчиком.
create or replace function public.complete_order(p_order_id uuid)
returns void
language plpgsql
security definer set search_path = public
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if v_order.client_id <> auth.uid() then
    raise exception 'Not authorized';
  end if;
  if v_order.status <> 'in_progress' then
    raise exception 'Order is not in progress';
  end if;

  update public.orders
     set status = 'completed', completed_at = now()
   where id = v_order.id;

  update public.requests
     set status = 'completed'
   where id = v_order.request_id;
end;
$$;

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.requests enable row level security;
alter table public.offers   enable row level security;
alter table public.orders   enable row level security;
alter table public.reviews  enable row level security;

-- Вспомогательные SECURITY DEFINER-функции для проверок между таблицами.
-- Важно: они обходят RLS и тем самым РАЗРЫВАЮТ рекурсию политик
-- (requests ссылается на offers, offers — на requests и т.д.).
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

-- profiles: читают все (каталог/профили публичны); менять — только свой.
create policy "profiles readable by everyone"
  on public.profiles for select using (true);
create policy "users update own profile"
  on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- requests:
--  * открытые заявки видят все авторизованные (лента специалистов);
--  * свои заявки заказчик видит всегда;
--  * специалист видит заявки, по которым у него есть предложение/заказ.
create policy "requests visible"
  on public.requests for select using (
    status = 'open'
    or client_id = auth.uid()
    or public.has_offer_on_request(id)
    or public.has_order_on_request(id)
  );
create policy "client inserts own request"
  on public.requests for insert with check (client_id = auth.uid());
create policy "client updates own request"
  on public.requests for update using (client_id = auth.uid()) with check (client_id = auth.uid());

-- offers:
--  * специалист видит свои предложения; заказчик — предложения на свои заявки.
create policy "offers visible to parties"
  on public.offers for select using (
    specialist_id = auth.uid()
    or public.is_request_owner(request_id)
  );
create policy "specialist inserts own offer"
  on public.offers for insert with check (
    specialist_id = auth.uid()
    and public.request_is_open(request_id)
  );
create policy "specialist updates own offer"
  on public.offers for update using (specialist_id = auth.uid()) with check (specialist_id = auth.uid());

-- orders: видят только участники (заказчик или специалист).
create policy "orders visible to parties"
  on public.orders for select using (
    client_id = auth.uid() or specialist_id = auth.uid()
  );
-- Вставка/обновление orders — только через SECURITY DEFINER RPC, прямой доступ закрыт.

-- reviews: читают все; вставляет заказчик по завершённому заказу.
create policy "reviews readable by everyone"
  on public.reviews for select using (true);
create policy "client inserts review for completed order"
  on public.reviews for insert with check (
    author_id = auth.uid()
    and exists (
      select 1 from public.orders o
       where o.id = order_id
         and o.client_id = auth.uid()
         and o.specialist_id = target_specialist_id
         and o.status = 'completed'
    )
  );

-- ============================================================================
-- Realtime: публикуем таблицы для подписок
-- ============================================================================
alter publication supabase_realtime add table public.requests;
alter publication supabase_realtime add table public.offers;
