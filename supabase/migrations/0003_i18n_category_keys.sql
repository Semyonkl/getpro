-- ============================================================================
-- GetPro — интернационализация: перевод категорий на стабильные ключи.
-- Раньше requests.category и profiles.professions[] хранили русский текст
-- («Сантехник» и т.п.). Теперь хранится язык-независимый ключ («plumber»),
-- а отображаемое имя берётся из словаря приложения (src/lib/i18n).
-- Идемпотентно: значения, уже являющиеся ключами, не меняются.
-- ============================================================================

-- ---------- requests.category (text) ----------------------------------------
update public.requests set category = case category
  when 'Сантехник'       then 'plumber'
  when 'Электрик'        then 'electrician'
  when 'Мастер на час'   then 'handyman'
  when 'Плотник'         then 'carpenter'
  when 'Маляр'           then 'painter'
  when 'Плиточник'       then 'tiler'
  when 'Сборщик мебели'  then 'furniture_assembly'
  when 'Клининг'         then 'cleaning'
  when 'Кондиционеры'    then 'hvac'
  when 'Грузчик'         then 'mover'
  when 'Ремонт техники'  then 'appliance_repair'
  when 'Другое'          then 'other'
  else category
end
where category in (
  'Сантехник','Электрик','Мастер на час','Плотник','Маляр','Плиточник',
  'Сборщик мебели','Клининг','Кондиционеры','Грузчик','Ремонт техники','Другое'
);

-- ---------- profiles.professions (text[]) -----------------------------------
-- Каждый элемент массива переводим по той же таблице соответствий,
-- сохраняя порядок; неизвестные значения оставляем как есть.
update public.profiles p
set professions = sub.arr
from (
  select p2.id,
         coalesce(
           array_agg(coalesce(m.key, u.val) order by u.ord),
           '{}'
         ) as arr
  from public.profiles p2,
       unnest(p2.professions) with ordinality as u(val, ord)
  left join (values
    ('Сантехник',      'plumber'),
    ('Электрик',       'electrician'),
    ('Мастер на час',  'handyman'),
    ('Плотник',        'carpenter'),
    ('Маляр',          'painter'),
    ('Плиточник',      'tiler'),
    ('Сборщик мебели', 'furniture_assembly'),
    ('Клининг',        'cleaning'),
    ('Кондиционеры',   'hvac'),
    ('Грузчик',        'mover'),
    ('Ремонт техники', 'appliance_repair'),
    ('Другое',         'other')
  ) as m(ru, key) on m.ru = u.val
  group by p2.id
) as sub
where p.id = sub.id
  and array_length(p.professions, 1) is not null;
