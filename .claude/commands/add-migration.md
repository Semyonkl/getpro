---
description: Создаёт SQL-миграцию Supabase с RLS через агента supabase-migration
argument-hint: <что менять в схеме, напр. "таблица complaints с RLS">
---

Запусти агента `supabase-migration` (через Task tool) со следующей задачей:

Изменение схемы: **$ARGUMENTS**

Требования:
- новый файл `supabase/migrations/NNNN_*.sql` со следующим последовательным номером;
- идемпотентный SQL, включённый RLS и политики select/insert/update/delete;
- межтабличные проверки — через `SECURITY DEFINER`-функции (не допускать рекурсии 42P17, урок из `0002`);
- в конце показать полный SQL и напомнить, что применять его нужно вручную в Supabase SQL Editor.

После завершения предложи запустить агента `rls-security-reviewer` для проверки новых политик.
