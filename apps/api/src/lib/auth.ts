import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "./prisma";

const corsOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";
const secret =
  process.env.BETTER_AUTH_SECRET ||
  process.env.AUTH_SECRET ||
  "solar-people-tracker-dev-secret-key-2026";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  secret,
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3001",
  trustedOrigins: corsOrigin.split(",").map((o) => o.trim()),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    async sendResetPassword({ user, url }) {
      const apiKey = process.env.RESEND_API_KEY;
      if (!apiKey) {
        console.warn("RESEND_API_KEY is not set; reset URL:", url);
        return;
      }
      const from = process.env.RESEND_FROM || "SolarTracker <onboarding@resend.dev>";
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [user.email],
          subject: "รีเซ็ตรหัสผ่าน | SolarTracker",
          html: `<p>สวัสดีคุณ ${user.name}</p><p>กดลิงก์ด้านล่างเพื่อตั้งรหัสผ่านใหม่สำหรับ SolarTracker:</p><p><a href="${url}">${url}</a></p><p>หากคุณไม่ได้เป็นผู้ร้องขอ สามารถเพิกเฉยอีเมลนี้ได้ครับ</p>`,
        }),
      });
    },
  },
  ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          },
        },
      }
    : {}),
  user: {
    deleteUser: {
      enabled: true,
    },
    additionalFields: {
      role: {
        type: "string",
        defaultValue: "USER",
        input: false,
      },
    },
  },
});
