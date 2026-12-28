import { cors } from "@elysiajs/cors";
import { Elysia } from "elysia";
import { auth } from "./lib/auth";
import { checkRateLimit, getClientIp } from "./lib/rate-limit";
import { adminRoutes } from "./routes/admin";
import { statsRoutes } from "./routes/stats";
import { submissionRoutes } from "./routes/submissions";
import { vendorRoutes } from "./routes/vendors";

const corsOrigins = (process.env.CORS_ORIGIN || "http://localhost:3000")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const app = new Elysia()
  .use(
    cors({
      origin: corsOrigins,
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization"],
      methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    })
  )
  .get("/api/health", () => ({
    ok: true,
    service: "solar-api",
    timestamp: new Date().toISOString(),
  }))
  .all("/api/auth/*", async ({ request, set }) => {
    const url = new URL(request.url);
    if (
      request.method === "POST" &&
      url.pathname.startsWith("/api/auth/sign-up")
    ) {
      const ip = getClientIp(request);
      const rl = checkRateLimit(`auth-signup:${ip}`, 5, 60 * 60_000);
      if (!rl.allowed) {
        set.status = 429;
        set.headers["Retry-After"] = String(rl.retryAfterSec);
        return { error: "สมัครสมาชิกถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง" };
      }
    }
    return auth.handler(request);
  })
  .use(vendorRoutes)
  .use(submissionRoutes)
  .use(adminRoutes)
  .use(statsRoutes);

const port = Number(process.env.API_PORT || 3001);
app.listen(port);

console.log(`Solar People Tracker API running at http://localhost:${port}`);

export type App = typeof app;
