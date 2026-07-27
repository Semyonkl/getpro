// ============================================================================
// GetPro — сидер демо-специалистов для ручного тестирования.
//
// Создаёт N специалистов (по умолчанию 100) из New York и Los Angeles через
// Supabase Admin API (service_role): создаётся auth.users → триггер
// handle_new_user создаёт profiles → скрипт дополняет профиль (role, city,
// professions, bio, phone). Все аккаунты можно логинить общим паролем.
//
// Запуск (проще всего через npm — там уже стоит нужный флаг TLS):
//   npm run seed:specialists                 # создать (по умолчанию 100)
//   npm run seed:specialists -- --reset      # удалить засеянных и создать заново
//   npm run seed:specialists -- --clean      # только удалить засеянных
//   SEED_COUNT=50 npm run seed:specialists
//
// Или напрямую. В корпоративной сети с TLS-инспекцией (self-signed CA в цепочке)
// ОБЯЗАТЕЛЕН флаг --use-system-ca, иначе fetch падает с SELF_SIGNED_CERT_IN_CHAIN:
//   node --use-system-ca scripts/seed-specialists.mjs
//   node --use-system-ca scripts/seed-specialists.mjs --reset
//
// Требуется в .env.local:
//   NEXT_PUBLIC_SUPABASE_URL=...
//   SUPABASE_SERVICE_ROLE_KEY=...   (Supabase → Settings → API → service_role)
// service_role — секрет, даёт полный доступ в обход RLS. .env.local в .gitignore.
// ============================================================================

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

// ---------- конфигурация ----------------------------------------------------
const COUNT = Number(process.env.SEED_COUNT ?? 100);
const PASSWORD = process.env.SEED_PASSWORD ?? "Test1234!";
const EMAIL_DOMAIN = "getpro.test";
const EMAIL_PREFIX = "spec"; // spec001@getpro.test … удобно для очистки по LIKE
const CONCURRENCY = 8;

const args = new Set(process.argv.slice(2));
const CLEAN_ONLY = args.has("--clean");
const RESET = args.has("--reset");

// Города только из ТЗ. Хранятся стабильными КЛЮЧАМИ (как в profile-form),
// отображаемое имя берётся из словаря (dict.cities[key]).
const CITY_KEYS = ["new_york", "los_angeles"];
const CITY_LABEL = { new_york: "New York", los_angeles: "Los Angeles" };

// Ключи профессий = CATEGORY_KEYS из src/lib/i18n/config.ts (без "other").
// Держать синхронно с config.ts.
const PROFESSIONS = [
  "plumber",
  "electrician",
  "handyman",
  "carpenter",
  "painter",
  "tiler",
  "furniture_assembly",
  "cleaning",
  "hvac",
  "mover",
  "appliance_repair",
];
const PROFESSION_LABEL = {
  plumber: "plumber",
  electrician: "electrician",
  handyman: "handyman",
  carpenter: "carpenter",
  painter: "painter",
  tiler: "tiler",
  furniture_assembly: "furniture assembly specialist",
  cleaning: "cleaning pro",
  hvac: "HVAC technician",
  mover: "mover",
  appliance_repair: "appliance repair technician",
};

const FIRST_NAMES = [
  "James", "Mary", "Robert", "Patricia", "John", "Jennifer", "Michael",
  "Linda", "David", "Elizabeth", "William", "Barbara", "Richard", "Susan",
  "Joseph", "Jessica", "Thomas", "Karen", "Carlos", "Maria", "Daniel",
  "Nancy", "Matthew", "Lisa", "Anthony", "Betty", "Mark", "Sandra",
  "Luis", "Ashley", "Steven", "Kimberly", "Andrew", "Emily", "Jose",
  "Donna", "Kevin", "Michelle", "Brian", "Carol", "Angela", "Miguel",
  "Deshawn", "Priya", "Wei", "Ivan", "Sofia", "Omar", "Grace", "Noah",
];
const LAST_NAMES = [
  "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller",
  "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez",
  "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin",
  "Lee", "Perez", "Thompson", "White", "Harris", "Sanchez", "Clark",
  "Ramirez", "Lewis", "Robinson", "Walker", "Young", "Allen", "King",
  "Wright", "Scott", "Torres", "Nguyen", "Hill", "Flores", "Green",
  "Adams", "Nelson", "Baker", "Hall", "Rivera", "Campbell", "Cohen",
];

// ---------- утилиты ---------------------------------------------------------
function loadEnv() {
  const url = new URL("../.env.local", import.meta.url);
  let text = "";
  try {
    text = readFileSync(url, "utf8");
  } catch {
    fail(`.env.local не найден по пути ${url.pathname}`);
  }
  const env = {};
  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const key = t.slice(0, eq).trim();
    let val = t.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

function fail(msg) {
  console.error(`\n✗ ${msg}\n`);
  process.exit(1);
}

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

function pad3(n) {
  return String(n).padStart(3, "0");
}

function pickProfessions() {
  const n = randInt(1, 3);
  const pool = [...PROFESSIONS];
  const out = [];
  for (let i = 0; i < n && pool.length; i++) {
    out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return out;
}

function makeBio(profs, cityKey) {
  const years = randInt(2, 20);
  const primary = PROFESSION_LABEL[profs[0]];
  const city = CITY_LABEL[cityKey];
  const extra =
    profs.length > 1
      ? ` Also available for ${profs
          .slice(1)
          .map((p) => PROFESSION_LABEL[p])
          .join(" and ")} work.`
      : "";
  return `Licensed ${primary} based in ${city} with ${years} years of experience. Reliable, tidy, and fairly priced.${extra}`;
}

function makePhone() {
  return `+1 (${randInt(200, 989)}) ${randInt(200, 999)}-${pad3(
    randInt(0, 999)
  )}${randInt(0, 9)}`;
}

// Простой пул с ограниченной параллельностью.
async function runPool(items, limit, worker) {
  const results = [];
  let i = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      results[idx] = await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
  return results;
}

async function listSeedUsers(admin) {
  const found = [];
  let page = 1;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) fail(`listUsers: ${error.message}`);
    const batch = data.users.filter((u) =>
      (u.email ?? "").startsWith(`${EMAIL_PREFIX}`) &&
      (u.email ?? "").endsWith(`@${EMAIL_DOMAIN}`)
    );
    found.push(...batch);
    if (data.users.length < 1000) break;
    page++;
  }
  return found;
}

async function cleanup(admin) {
  const users = await listSeedUsers(admin);
  if (!users.length) {
    console.log("Нет засеянных специалистов для удаления.");
    return;
  }
  console.log(`Удаляю ${users.length} засеянных специалистов…`);
  let removed = 0;
  await runPool(users, CONCURRENCY, async (u) => {
    const { error } = await admin.auth.admin.deleteUser(u.id);
    if (error) console.error(`  ✗ ${u.email}: ${error.message}`);
    else removed++;
  });
  console.log(`✓ Удалено: ${removed}`);
}

// ---------- основной сценарий -----------------------------------------------
const env = loadEnv();
const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE = env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL) fail("В .env.local нет NEXT_PUBLIC_SUPABASE_URL");
if (!SERVICE_ROLE) {
  fail(
    "В .env.local нет SUPABASE_SERVICE_ROLE_KEY.\n" +
      "  Возьми его в Supabase → Settings → API → Project API keys → service_role (secret)\n" +
      "  и добавь строкой:  SUPABASE_SERVICE_ROLE_KEY=eyJ...\n" +
      "  (это секрет с полным доступом; .env.local уже в .gitignore)"
  );
}

const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { autoRefreshToken: false, persistSession: false },
});

if (CLEAN_ONLY) {
  await cleanup(admin);
  process.exit(0);
}

if (RESET) {
  await cleanup(admin);
}

console.log(`Создаю ${COUNT} специалистов (пароль у всех: ${PASSWORD})…\n`);

const indices = Array.from({ length: COUNT }, (_, k) => k + 1);
const stats = { created: 0, skipped: 0, failed: 0, new_york: 0, los_angeles: 0 };

await runPool(indices, CONCURRENCY, async (n) => {
  const email = `${EMAIL_PREFIX}${pad3(n)}@${EMAIL_DOMAIN}`;
  const fullName = `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
  const cityKey = CITY_KEYS[n % 2]; // чётные/нечётные → примерно 50/50 NY/LA
  const professions = pickProfessions();

  // 1. auth.users (+ профиль через триггер handle_new_user)
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });

  if (error) {
    if (/already.*registered|already.*exists/i.test(error.message)) {
      stats.skipped++;
      console.log(`  ~ ${email} уже существует — пропуск`);
    } else {
      stats.failed++;
      console.error(`  ✗ ${email}: ${error.message}`);
    }
    return;
  }

  const userId = data.user.id;

  // 2. дополняем профиль до специалиста
  const { error: upErr } = await admin
    .from("profiles")
    .update({
      role: "specialist",
      full_name: fullName,
      city: cityKey,
      phone: makePhone(),
      bio: makeBio(professions, cityKey),
      professions,
      // рейтинги оставляем 0 (rating_avg / rating_count по умолчанию)
    })
    .eq("id", userId);

  if (upErr) {
    stats.failed++;
    console.error(`  ✗ ${email} (профиль): ${upErr.message}`);
    return;
  }

  stats.created++;
  stats[cityKey]++;
  console.log(`  ✓ ${email}  ${fullName}  [${cityKey}]  ${professions.join(", ")}`);
});

console.log(
  `\n✓ Готово. Создано: ${stats.created}` +
    ` (NY: ${stats.new_york}, LA: ${stats.los_angeles})` +
    `${stats.skipped ? `, пропущено: ${stats.skipped}` : ""}` +
    `${stats.failed ? `, ошибок: ${stats.failed}` : ""}`
);
console.log(
  `Логин: ${EMAIL_PREFIX}001…${EMAIL_PREFIX}${pad3(COUNT)}@${EMAIL_DOMAIN} / пароль ${PASSWORD}`
);
console.log(`Очистить:  node scripts/seed-specialists.mjs --clean`);
