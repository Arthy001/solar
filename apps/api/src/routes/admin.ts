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

    const updated = await prisma.submission.update({
      where: { id: params.id },
      data: { isPublished: body.isPublished },
      select: { id: true, isPublished: true },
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
