import { Elysia, t } from "elysia";
import { auth } from "../lib/auth";
import { invalidateCache } from "../lib/cache";
import { prisma } from "../lib/prisma";

export const adminRoutes = new Elysia({ prefix: "/api/admin" })
  .get("/visitors/logs", async ({ query, request, set }) => {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      set.status = 401;
      return { error: "กรุณาเข้าสู่ระบบ" };
    }

    const userRecord = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });
    if (userRecord?.role !== "ADMIN") {
      set.status = 403;
      return { error: "เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้น" };
    }

    const limit = Math.min(200, Math.max(1, Number(query.limit ?? 50)));

    const [logs, bySource, byCountry, byBot] = await Promise.all([
      prisma.visitorLog.findMany({
        orderBy: { createdAt: "desc" },
        take: limit,
      }),
      prisma.visitorLog.groupBy({
        by: ["source"],
        where: { isBot: false },
        _count: { _all: true },
        orderBy: { _count: { source: "desc" } },
        take: 15,
      }),
      prisma.visitorLog.groupBy({
        by: ["country"],
        where: { isBot: false, country: { not: null } },
        _count: { _all: true },
        orderBy: { _count: { country: "desc" } },
        take: 15,
      }),
      prisma.visitorLog.groupBy({
        by: ["botName"],
        where: { isBot: true },
        _count: { _all: true },
        orderBy: { _count: { botName: "desc" } },
        take: 15,
      }),
    ]);

    return {
      items: logs,
      bySource: bySource.map((r) => ({ source: r.source, count: r._count._all })),
      byCountry: byCountry.map((r) => ({ country: r.country, count: r._count._all })),
      byBot: byBot.map((r) => ({ botName: r.botName || "Other Bot", count: r._count._all })),
    };
  })
  .patch(
  "/submissions/:id/visibility",
  async ({ params, body, request, set }) => {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      set.status = 401;
      return { error: "กรุณาเข้าสู่ระบบ" };
    }

    const userRecord = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });
    if (userRecord?.role !== "ADMIN") {
      set.status = 403;
      return { error: "เฉพาะผู้ดูแลระบบ (ADMIN) เท่านั้น" };
    }

    const existing = await prisma.submission.findUnique({
      where: { id: params.id },
      select: { isDraft: true },
    });
    if (!existing) {
      set.status = 404;
      return { error: "ไม่พบรายการ" };
    }

    const updated = await prisma.submission.update({
      where: { id: params.id },
      data: {
        isHiddenByAdmin: !body.isPublished,
        isPublished: body.isPublished && !existing.isDraft,
      },
      select: { id: true, isPublished: true, isHiddenByAdmin: true },
    });

    invalidateCache("stats:");
    return { ok: true, item: updated };
  },
  {
    body: t.Object({
      isPublished: t.Boolean(),
    }),
  }
);
