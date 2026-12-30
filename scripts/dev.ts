import { spawn } from "bun";
import { createConnection } from "node:net";

const DB_HOST = process.env.DB_HOST || "127.0.0.1";
const DB_PORT = Number(process.env.DB_PORT || 5440);

function isPortOpen(host: string, port: number, timeoutMs = 800): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ host, port });
    const done = (ok: boolean) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMs);
    socket.once("connect", () => done(true));
    socket.once("timeout", () => done(false));
    socket.once("error", () => done(false));
  });
}

async function ensurePostgres() {
  if (await isPortOpen(DB_HOST, DB_PORT)) {
    console.log(`[DB] PostgreSQL พร้อมใช้งานที่ ${DB_HOST}:${DB_PORT}`);
    return;
  }

  console.log(`[DB] ยังไม่พบ PostgreSQL ที่พอร์ต ${DB_PORT} — กำลังสั่ง docker compose up -d postgres...`);
  const up = spawn({
    cmd: ["docker", "compose", "up", "-d", "postgres"],
    stdout: "inherit",
    stderr: "inherit",
  });
  const code = await up.exited;
  if (code !== 0) {
    console.warn("[DB] ไม่สามารถเปิด docker compose postgres อัตโนมัติได้ กรุณาตรวจสอบ Docker Desktop");
    return;
  }

  for (let i = 0; i < 20; i++) {
    if (await isPortOpen(DB_HOST, DB_PORT)) {
      console.log(`[DB] PostgreSQL พร้อมใช้งานแล้วที่ ${DB_HOST}:${DB_PORT}`);
      return;
    }
    await Bun.sleep(500);
  }
  console.warn(`[DB] รอ PostgreSQL นานเกินกำหนด (${DB_HOST}:${DB_PORT})`);
}

async function pipeStream(
  stream: ReadableStream<Uint8Array> | null,
  prefix: string,
  target: NodeJS.WriteStream
) {
  if (!stream) return;
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (line.length > 0) target.write(`${prefix} ${line}\n`);
    }
  }
  if (buffer.length > 0) target.write(`${prefix} ${buffer}\n`);
}

async function main() {
  await ensurePostgres();

  console.log("[DEV] กำลังเปิด API (3001) และ Web (3006) พร้อมกัน... กด Ctrl+C เพื่อหยุดทั้งหมด\n");

  const apiProc = spawn({
    cmd: ["bun", "run", "--cwd", "apps/api", "dev"],
    stdout: "pipe",
    stderr: "pipe",
  });

  const webProc = spawn({
    cmd: ["bun", "run", "--cwd", "apps/web", "dev"],
    stdout: "pipe",
    stderr: "pipe",
  });

  pipeStream(apiProc.stdout, "\x1b[36m[API]\x1b[0m", process.stdout);
  pipeStream(apiProc.stderr, "\x1b[36m[API]\x1b[0m", process.stderr);
  pipeStream(webProc.stdout, "\x1b[32m[WEB]\x1b[0m", process.stdout);
  pipeStream(webProc.stderr, "\x1b[32m[WEB]\x1b[0m", process.stderr);

  const shutdown = () => {
    console.log("\n[DEV] กำลังปิด API และ Web...");
    try {
      apiProc.kill();
    } catch {}
    try {
      webProc.kill();
    } catch {}
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await Promise.race([apiProc.exited, webProc.exited]);
  shutdown();
}

main().catch((err) => {
  console.error("[DEV] Error:", err);
  process.exit(1);
});
