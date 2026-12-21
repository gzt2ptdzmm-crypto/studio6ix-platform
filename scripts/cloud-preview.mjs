// Private Cloud preview only. The production start command uses managed PostgreSQL.
import { execFileSync, spawn } from "node:child_process";
import { createConnection } from "node:net";
import { resolve } from "node:path";
import { existsSync } from "node:fs";
const db = resolve("../scratch/pgdata"),
  ctl = resolve(
    "../scratch/node_modules/@embedded-postgres/linux-x64/native/bin/pg_ctl",
  );
const running = await new Promise((resolve) => {
  const socket = createConnection({ host: "127.0.0.1", port: 5439 });
  socket.once("connect", () => {
    socket.end();
    resolve(true);
  });
  socket.once("error", () => resolve(false));
});
if (!running && existsSync(ctl) && existsSync(db)) {
  try {
    execFileSync(ctl, ["status", "-D", db], { stdio: "ignore" });
  } catch {
    execFileSync(
      ctl,
      ["start", "-D", db, "-l", resolve("../scratch/postgres.log")],
      { stdio: "inherit" },
    );
  }
}
const child = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-H", "0.0.0.0", "-p", "3000"],
  { stdio: "inherit" },
);
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => child.kill(signal));
child.on("exit", (code) => process.exit(code ?? 1));
