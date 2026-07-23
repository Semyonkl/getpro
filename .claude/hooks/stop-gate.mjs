#!/usr/bin/env node
// Stop: мягкий финальный гейт. Если в src/ или tests/ есть незакоммиченные
// изменения — прогоняет tsc + eslint + vitest и показывает сводку. НЕ блокирует
// завершение (exit 0 всегда): только предупреждает.
import { execFileSync } from "node:child_process";

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
const git = "git";

// Пропускаем гейт на «пустых» ходах: запускаем только если менялся код.
let changed = "";
try {
  changed = execFileSync(git, ["status", "--porcelain", "--", "src", "tests"], {
    stdio: "pipe",
  }).toString();
} catch {
  /* не git-репозиторий — просто продолжаем и прогоняем проверки */
}
if (changed.trim() === "") process.exit(0);

const steps = [
  { name: "tsc", args: ["tsc", "--noEmit"] },
  { name: "eslint", args: ["eslint", "."] },
  { name: "vitest", args: ["vitest", "run"] },
];

const failures = [];
for (const s of steps) {
  try {
    execFileSync(npx, s.args, { stdio: "pipe", timeout: 180000 });
  } catch (e) {
    const out = `${e.stdout || ""}${e.stderr || ""}`.trim();
    failures.push(`✗ ${s.name}\n${out.slice(-1500)}`);
  }
}

if (failures.length === 0) {
  console.log(JSON.stringify({ systemMessage: "✅ Stop-гейт: tsc + eslint + vitest зелёные." }));
  process.exit(0);
}

console.log(
  JSON.stringify({
    systemMessage: `⚠️ Stop-гейт нашёл проблемы (${failures.length}) — не блокирую, но стоит починить:\n\n${failures.join("\n\n")}`,
  })
);
process.exit(0); // мягкий гейт: никогда не блокируем завершение
