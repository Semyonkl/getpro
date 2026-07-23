#!/usr/bin/env node
// PostToolUse (Edit|Write|MultiEdit): гоняет связанные Vitest-тесты при правке
// файла в src/lib/** или самого теста в tests/**. Мягко — не блокирует.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const raw = await readStdin();
let file = "";
try {
  const j = JSON.parse(raw || "{}");
  file = (j.tool_input?.file_path || j.tool_response?.filePath || "").replace(/\\/g, "/");
} catch {
  process.exit(0);
}

const isLib = /\/src\/lib\//.test(file) && /\.(ts|tsx)$/.test(file);
const isTest = /\/tests\/.*\.test\.tsx?$/.test(file);
if ((!isLib && !isTest) || !existsSync(file)) process.exit(0);

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
// Для теста запускаем его напрямую; для исходника — `vitest related`.
const args = isTest ? ["vitest", "run", file] : ["vitest", "related", file, "--run"];
try {
  execFileSync(npx, args, { stdio: "pipe" });
  process.exit(0);
} catch (e) {
  const out = `${e.stdout || ""}${e.stderr || ""}`.trim();
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: `Vitest: связанные тесты для ${file} упали или отсутствуют:\n${out.slice(-2000)}`,
      },
    })
  );
  process.exit(0);
}

function readStdin() {
  return new Promise((resolve) => {
    let data = "";
    process.stdin.on("data", (c) => (data += c));
    process.stdin.on("end", () => resolve(data));
    process.stdin.on("error", () => resolve(""));
  });
}
