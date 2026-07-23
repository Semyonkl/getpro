#!/usr/bin/env node
// PostToolUse (Edit|Write|MultiEdit): автофикс ESLint по изменённому .ts/.tsx.
// Не блокирует — при оставшихся ошибках просто возвращает их модели как контекст.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const raw = await readStdin();
let file = "";
try {
  const j = JSON.parse(raw || "{}");
  file = j.tool_input?.file_path || j.tool_response?.filePath || "";
} catch {
  process.exit(0);
}

// Только исходники TypeScript/TSX внутри src/ или tests/.
if (!/\.(ts|tsx)$/.test(file) || !/[\\/](src|tests)[\\/]/.test(file) || !existsSync(file)) {
  process.exit(0);
}

const npx = process.platform === "win32" ? "npx.cmd" : "npx";
try {
  execFileSync(npx, ["eslint", "--fix", file], { stdio: "pipe" });
  process.exit(0);
} catch (e) {
  const out = `${e.stdout || ""}${e.stderr || ""}`.trim();
  // Мягко: сообщаем модели про непочиненные проблемы, но не блокируем.
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "PostToolUse",
        additionalContext: `ESLint не смог автоматически починить всё в ${file}:\n${out.slice(0, 2000)}`,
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
