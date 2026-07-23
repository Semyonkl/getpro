import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Юнит-тесты покрывают чистую логику в src/lib (i18n, валидация, даты, утилиты).
// Тесты лежат структурированно в tests/unit, повторяя дерево исходников.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reportsDirectory: "coverage",
      include: ["src/lib/**/*.ts"],
      exclude: [
        "src/lib/**/*.d.ts",
        "src/lib/supabase/**", // тонкие обёртки над @supabase/ssr (интеграционный слой)
        "src/lib/i18n/server.ts", // импортирует "server-only", проверяется через detect/config
        "src/lib/i18n/dictionaries/**", // данные, проверяются структурно в dictionaries.test.ts
        "src/lib/types.ts", // только типы, без рантайма
      ],
    },
  },
});
