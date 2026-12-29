import { Elysia, t } from "elysia";
import { auth } from "../lib/auth";
import { invalidateCache } from "../lib/cache";
import { prisma } from "../lib/prisma";

export const adminRoutes = new Elysia({ prefix: "/api/admin" }).patch(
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
