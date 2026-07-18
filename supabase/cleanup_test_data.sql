-- Удаляет тестовые аккаунты и все связанные данные (заявки, предложения,
-- заказы, отзывы удаляются каскадом по внешним ключам on delete cascade).
-- Запускать в Supabase SQL Editor при необходимости очистки.
delete from auth.users
where email in ('client.test@getpro.dev', 'master.test@getpro.dev');
