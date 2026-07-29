-- ============================================================================
-- GetPro — переписка заказчика и специалиста.
--
-- Диалог заводится на пару (заявка, специалист) — тот же ключ, что и
-- unique (request_id, specialist_id) у offers. Он рождается вместе с
-- предложением и переживает принятие: история не рвётся на «до» и «после».
-- Меняется не диалог, а его СТАДИЯ (thread_stage):
--
--   pre_order — заявка open, предложение active. Писать можно,
--               контакты запрещены (телефон и мессенджеры блокируются).
--   order     — по паре есть заказ (не cancelled). Писать можно,
--               фильтр снят: контакты и так раскрыты на /orders (0004).
--   closed    — предложение отклонено, заявка отменена/завершена без этого
--               специалиста. Только чтение: проигравшие не пишут дальше.
--
-- Правило приватности из 0004 продолжается здесь: до заказа стороны не знают
-- телефонов друг друга, и переписка не должна становиться обходным каналом.
-- Проверка на контакты стоит В БАЗЕ (триггер), а не только в server action:
-- server action можно обойти прямым POST в PostgREST, и тогда правило было бы
-- декорацией. Тот же алгоритм продублирован в src/lib/messages.ts —
-- меняешь один, меняй оба (как с лимитами картинок в 0005).
--
-- Правило из 0002 сохранено: межтабличные проверки — только через
-- SECURITY DEFINER-функции, иначе политики уходят в рекурсию (42P17).
--
-- Запускать в Supabase SQL Editor поверх 0005. Скрипт идемпотентен.
-- ============================================================================

-- ---------- Таблицы ---------------------------------------------------------
-- Диалог. client_id денормализован из requests: политика чтения должна
-- обходиться колонками самой таблицы, без обращения к requests (рекурсия).
create table if not exists public.conversations (
  id                      uuid primary key default gen_random_uuid(),
  request_id              uuid not null references public.requests (id) on delete cascade,
  specialist_id           uuid not null references public.profiles (id) on delete cascade,
  client_id               uuid not null references public.profiles (id) on delete cascade,
  last_message_at         timestamptz,
  last_sender_id          uuid references public.profiles (id) on delete set null,
  client_last_read_at     timestamptz,
  specialist_last_read_at timestamptz,
  created_at              timestamptz not null default now(),
  unique (request_id, specialist_id)             -- один диалог на пару
);

create index if not exists conversations_client_idx
  on public.conversations (client_id, last_message_at desc nulls last);
create index if not exists conversations_specialist_idx
  on public.conversations (specialist_id, last_message_at desc nulls last);
create index if not exists conversations_request_idx
  on public.conversations (request_id);

-- Сообщение. Только текст: фотография визитки прошла бы любой фильтр,
-- поэтому вложений в переписке нет вовсе (см. src/lib/messages.ts).
-- Лимит длины продублирован в MAX_MESSAGE_LENGTH — меняешь один, меняй оба.
create table if not exists public.messages (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade,
  body            text not null,
  flagged         boolean not null default false, -- «похоже на попытку дать контакт»
  created_at      timestamptz not null default now(),
  constraint messages_body_length check (
    char_length(btrim(body)) between 1 and 2000
  )
);

create index if not exists messages_conversation_idx
  on public.messages (conversation_id, created_at);

-- ============================================================================
-- Стадия диалога и права
-- ============================================================================

-- Стадия пары (заявка, специалист): 'pre_order' | 'order' | 'closed'.
-- SECURITY DEFINER: читает requests/offers/orders в обход RLS (правило 0002).
create or replace function public.thread_stage(req uuid, spec uuid)
returns text language sql security definer stable set search_path = public as $$
  select case
    when exists (
      select 1 from public.orders o
       where o.request_id = req
         and o.specialist_id = spec
         and o.status <> 'cancelled'::public.order_status
    ) then 'order'
    when exists (
      select 1
        from public.requests r
        join public.offers f on f.request_id = r.id
       where r.id = req
         and f.specialist_id = spec
         and r.status = 'open'::public.request_status
         and f.status = 'active'::public.offer_status
    ) then 'pre_order'
    else 'closed'
  end;
$$;

create or replace function public.conversation_stage(conv uuid)
returns text language sql security definer stable set search_path = public as $$
  select public.thread_stage(c.request_id, c.specialist_id)
    from public.conversations c
   where c.id = conv;
$$;

-- Участник диалога. Нужна SECURITY DEFINER-обёртка, потому что политика на
-- messages не может читать conversations напрямую (правило 0002).
create or replace function public.can_view_conversation(conv uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.conversations c
     where c.id = conv
       and (c.client_id = auth.uid() or c.specialist_id = auth.uid())
  );
$$;

create or replace function public.can_write_conversation(conv uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select public.can_view_conversation(conv)
     and public.conversation_stage(conv) in ('pre_order', 'order');
$$;

-- ============================================================================
-- Фильтр контактов
-- ============================================================================
-- Алгоритм повторяет detectContacts() из src/lib/messages.ts — порядок шагов,
-- пороги и списки слов должны совпадать. TS даёт мгновенную ошибку в форме,
-- эта функция — авторитетная проверка, которую не обойти прямым запросом.

-- Приведение к сравнимому виду: нижний регистр + арабо-индийские и
-- полноширинные цифры в ASCII (иначе «٠٥٠…» проехало бы мимо).
create or replace function public.normalize_for_contacts(body text)
returns text language sql immutable set search_path = public as $$
  select translate(
    lower(coalesce(body, '')),
    '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹０１２３４５６７８９',
    '012345678901234567890123456789'
  );
$$;

-- Похоже ли на номер телефона: последовательность из 7+ цифр,
-- разделённых пробелами, дефисами, скобками, точками или плюсом.
-- Даты, время и разряды тысяч выбрасываются заранее: в «28.07.2026» восемь
-- цифр, а «1 000 000» — это цена, а не телефон.
-- Известное ограничение: «050 123 456» (три группы по три) неотличимо от
-- разрядов тысяч и пропускается; любой дефис, плюс или скобка это ломает.
create or replace function public.looks_like_phone(body text)
returns boolean language plpgsql immutable set search_path = public as $$
declare
  t text;
begin
  t := public.normalize_for_contacts(body);

  -- Даты: 28.07.2026, 28/07, 2026-07-28. Шаблон узкий намеренно:
  -- «123-45-67» — это часть номера, а не дата.
  t := regexp_replace(
    t,
    '\y(\d{1,2}[./-]\d{1,2}[./-]\d{2,4}|\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[./]\d{1,2})\y',
    ' ',
    'g'
  );
  -- Время: 14:30, 14:30:00.
  t := regexp_replace(t, '\y\d{1,2}:\d{2}(:\d{2})?\y', ' ', 'g');

  -- Каждая найденная последовательность проверяется отдельно: целиком
  -- разряды тысяч («1 000 000», «1,250,000») — это цена, а не телефон.
  return exists (
    select 1
      from regexp_matches(t, '[+(]?\d[\d\s\-().+]{5,}\d', 'g') as g(run)
     where btrim(g.run[1]) !~ '^\d{1,3}([\s,]\d{3})+$'
       and char_length(regexp_replace(g.run[1], '[^0-9]', '', 'g')) >= 7
  );
end;
$$;

-- Жёсткая блокировка: e-mail, ссылки и домены, мессенджеры, @ник, телефон.
create or replace function public.contains_contact_info(body text)
returns boolean language plpgsql immutable set search_path = public as $$
declare
  t text := public.normalize_for_contacts(body);
begin
  -- E-mail.
  if t ~ '[[:alnum:]._%+-]+@[[:alnum:].-]+\.[[:alpha:]]{2,}' then
    return true;
  end if;
  -- Ссылки и голые домены.
  if t ~ '(https?://|www\.)' then
    return true;
  end if;
  -- После домена — пробел, знак препинания или конец строки: иначе
  -- «finished.Meet» и «done.Co-owner» читались бы как ссылки.
  if t ~ ('[[:alnum:]-]{2,}\.(com|net|org|io|me|co|ru|il|info|biz|site|link|xyz|app)'
       || '(\s|,|;|:|!|\?|\)|\]|/|$)') then
    return true;
  end if;
  -- Мессенджеры и соцсети (список синхронен MESSENGER_WORDS в messages.ts).
  if t ~ ('(t\.me|wa\.me|whatsapp|telegram|viber|signal|skype|zoom|messenger|instagram|facebook|imessage'
       || '|ватсап|вотсап|вацап|воцап|телеграм|телега|вайбер|скайп|инстаграм|фейсбук|телеграмм'
       || '|וואטסאפ|ווטסאפ|טלגרם|טלגראם|וייבר|סקייפ|אינסטגרם|פייסבוק)') then
    return true;
  end if;
  -- @ник (e-mail уже отсечён выше).
  if t ~ '(^|\s)@[[:alnum:]_.]{3,}' then
    return true;
  end if;
  -- Телефон.
  return public.looks_like_phone(t);
end;
$$;

-- Мягкий сигнал: сообщение не блокируем, но помечаем flagged — след для
-- будущей модерации. Слова «телефон», «позвони», «напиши мне» и т.п.
create or replace function public.mentions_contact_intent(body text)
returns boolean language plpgsql immutable set search_path = public as $$
declare
  t text := public.normalize_for_contacts(body);
begin
  return t ~ ('(phone|mobile|cell|call me|text me|dm me|off\s?-?platform'
           || '|телефон|номер|позвон|перезвон|наберу|набери|напиши мне|в личк|мимо сайта'
           || '|טלפון|נייד|תתקשר|להתקשר|מספר)');
end;
$$;

-- ============================================================================
-- Триггеры
-- ============================================================================

-- Диалог открывается вместе с предложением: писать без предложения нельзя,
-- поэтому insert-политики на conversations нет вовсе. Заодно исчезает гонка
-- на «ленивое создание» диалога двумя сторонами одновременно.
create or replace function public.open_conversation_for_offer()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_client uuid;
begin
  select r.client_id into v_client
    from public.requests r
   where r.id = new.request_id;

  insert into public.conversations (request_id, specialist_id, client_id)
  values (new.request_id, new.specialist_id, v_client)
  on conflict (request_id, specialist_id) do nothing;

  return new;
end;
$$;

drop trigger if exists offers_open_conversation on public.offers;
create trigger offers_open_conversation
  after insert on public.offers
  for each row execute function public.open_conversation_for_offer();

-- Проверка сообщения перед вставкой. Здесь же выставляется flagged: значение
-- от клиента игнорируется, подделать метку нельзя.
create or replace function public.messages_guard()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_stage text;
begin
  v_stage := public.conversation_stage(new.conversation_id);

  if v_stage is null or v_stage = 'closed' then
    raise exception 'Conversation is read-only' using errcode = 'GP001';
  end if;

  if v_stage = 'pre_order' then
    if public.contains_contact_info(new.body) then
      raise exception 'Contact details are not allowed before the order'
        using errcode = 'GP002';
    end if;
    new.flagged := public.mentions_contact_intent(new.body);
  else
    -- После принятия предложения контакты уже раскрыты — фильтра нет.
    new.flagged := false;
  end if;

  return new;
end;
$$;

drop trigger if exists messages_guard_before_insert on public.messages;
create trigger messages_guard_before_insert
  before insert on public.messages
  for each row execute function public.messages_guard();

-- Денормализация «последнее сообщение» — как rating_avg в 0001. Своё
-- сообщение считается прочитанным отправителем сразу.
create or replace function public.messages_touch_conversation()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.conversations c
     set last_message_at = new.created_at,
         last_sender_id  = new.sender_id,
         client_last_read_at = case
           when new.sender_id = c.client_id then new.created_at
           else c.client_last_read_at end,
         specialist_last_read_at = case
           when new.sender_id = c.specialist_id then new.created_at
           else c.specialist_last_read_at end
   where c.id = new.conversation_id;
  return null;
end;
$$;

drop trigger if exists messages_touch_conversation_after_insert on public.messages;
create trigger messages_touch_conversation_after_insert
  after insert on public.messages
  for each row execute function public.messages_touch_conversation();

-- ============================================================================
-- RPC: отметка о прочтении
-- ============================================================================
-- RLS работает по строкам, а не по колонкам: участнику нельзя разрешить
-- update только «своей» колонки прочтения. Поэтому — SECURITY DEFINER RPC,
-- как записи в orders (0001).
create or replace function public.mark_thread_read(p_conversation_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  c public.conversations;
begin
  select * into c from public.conversations where id = p_conversation_id;
  if not found then
    raise exception 'Conversation not found';
  end if;

  if c.client_id = auth.uid() then
    update public.conversations
       set client_last_read_at = now()
     where id = c.id;
  elsif c.specialist_id = auth.uid() then
    update public.conversations
       set specialist_last_read_at = now()
     where id = c.id;
  else
    raise exception 'Not authorized';
  end if;
end;
$$;

-- ============================================================================
-- Row Level Security
-- ============================================================================
alter table public.conversations enable row level security;
alter table public.messages      enable row level security;

-- conversations: видят только две стороны. Политика обходится колонками
-- самой таблицы — никаких обращений к requests, никакой рекурсии.
-- Insert/update/delete-политик нет: диалог создаёт триггер, отметку о
-- прочтении ставит RPC.
drop policy if exists "conversations visible to parties" on public.conversations;
create policy "conversations visible to parties"
  on public.conversations for select using (
    client_id = auth.uid() or specialist_id = auth.uid()
  );

-- messages: читают участники; пишет участник от своего имени и только пока
-- диалог не закрыт. История неизменна — update/delete-политик нет.
drop policy if exists "messages visible to parties" on public.messages;
create policy "messages visible to parties"
  on public.messages for select using (
    public.can_view_conversation(conversation_id)
  );

drop policy if exists "party sends message" on public.messages;
create policy "party sends message"
  on public.messages for insert with check (
    sender_id = auth.uid()
    and public.can_write_conversation(conversation_id)
  );

-- ============================================================================
-- Диалоги для уже поданных предложений
-- ============================================================================
insert into public.conversations (request_id, specialist_id, client_id)
select f.request_id, f.specialist_id, r.client_id
  from public.offers f
  join public.requests r on r.id = f.request_id
on conflict (request_id, specialist_id) do nothing;

-- ============================================================================
-- Realtime
-- ============================================================================
-- Новые сообщения приходят в открытый диалог сами. postgres_changes уважает
-- RLS, так что чужого не прилетит. conversations не публикуем: список
-- входящих рендерится на сервере, подписчиков у него нет.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename = 'messages'
  ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;

-- Обновить кэш схемы PostgREST, чтобы новые таблицы и RPC были видны сразу.
notify pgrst, 'reload schema';
