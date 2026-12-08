// Запуск сайта в тестовом режиме каталога.
//
//   node scripts/dev-test.mjs            # next dev
//   node scripts/dev-test.mjs build      # next build
//   node scripts/dev-test.mjs start      # next start (после build)
//
// Переменная DOBRO_TEST_CATALOG=1 включает локальные 10 товаров.
// Production Supabase не изменяется: тестовый каталог работает только на чтение
// из public/test-catalog и src/lib/data/test-catalog.data.json.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const nextBin = path.join(here, "..", "node_modules", "next", "dist", "bin", "next");

const COMMANDS = ["dev", "build", "start"];
const args = process.argv.slice(2);
const command = COMMANDS.includes(args[0]) ? args[0] : "dev";
const rest = COMMANDS.includes(args[0]) ? args.slice(1) : args;

const child = spawn(process.execPath, [nextBin, command, ...rest], {
  stdio: "inherit",
  env: {
    ...process.env,
    DOBRO_TEST_CATALOG: "1",
    // Не прерывать локальный тестовый запуск напоминанием об обновлении Next.js.
    // Само напоминание остаётся в отчёте; на обычный `npm run dev` это не влияет.
    CI: "1",
    __NEXT_AGENT_UPGRADE: "security",
  },
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
