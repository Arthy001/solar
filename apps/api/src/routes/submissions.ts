import { Elysia, t } from "elysia";
import {
  ConnectionType,
  FundingType,
  Prisma,
  ProjectStage,
  SolarSystemType,
  UtilityProvider,
} from "@prisma/client";
import { auth } from "../lib/auth";
import { invalidateCache } from "../lib/cache";
import { maskDisplayName } from "../lib/mask";
import { prisma } from "../lib/prisma";
import { checkRateLimit, getClientIp } from "../lib/rate-limit";

const MAX_SUBMISSIONS_PER_USER = 3;

export const submissionRoutes = new Elysia({ prefix: "/api/submissions" })
  .get(
    "/",
    async ({ query }) => {
      const page = Math.max(1, Number(query.page ?? 1));
      const limit = Math.min(50, Math.max(1, Number(query.limit ?? 20)));
      const skip = (page - 1) * limit;

      const where: Prisma.SubmissionWhereInput = {
        isPublished: true,
      };

      if (query.utility === "MEA" || query.utility === "PEA") {
        where.utility = query.utility as UtilityProvider;
      }
      if (query.province?.trim()) {
        where.province = query.province.trim();
      }
      if (query.vendorId?.trim()) {
        where.vendorId = query.vendorId.trim();
      }
      if (query.fundingType) {
        where.fundingType = query.fundingType as FundingType;
      }
      if (query.systemType) {
        where.systemType = query.systemType as SolarSystemType;
      }
      if (query.currentStage) {
        where.currentStage = query.currentStage as ProjectStage;
      }

      const orderBy: Prisma.SubmissionOrderByWithRelationInput[] =
        query.sort === "popular"
          ? [{ reactionLike: "desc" }, { reactionHelpful: "desc" }, { createdAt: "desc" }]
          : [{ createdAt: "desc" }];

      const [items, total] = await Promise.all([
        prisma.submission.findMany({
          where,
          skip,
          take: limit,
          orderBy,
          select: {
            id: true,
            utility: true,
            province: true,
            district: true,
            monthlyBillBefore: true,
            phaseType: true,
            meterSize: true,
            roofType: true,
            systemType: true,
            solarSizeKwp: true,
            fundingType: true,
            bankName: true,
            quotedPrice: true,
            extraSiteCost: true,
            utilityFee: true,
            connectionType: true,
            subsidyReceivedAmt: true,
            currentStage: true,
            registeredAt: true,
            inverterBrand: true,
            inverterModel: true,
            inverterSizeKw: true,
            panelBrand: true,
            panelWatt: true,
            panelCount: true,
            batterySizeKwh: true,
            ratingDocument: true,
            ratingInstall: true,
            ratingAfterSales: true,
            reviewComment: true,
            reactionLike: true,
            reactionHelpful: true,
            reactionCheer: true,
            createdAt: true,
            updatedAt: true,
            user: {
              select: { name: true },
            },
            vendor: {
              select: {
                id: true,
                vendorCode: true,
                rawCode: true,
                utility: true,
                nameTh: true,
              },
            },
          },
        }),
        prisma.submission.count({ where }),
      ]);

      return {
        items: items.map((item) => ({
          ...item,
          authorName: maskDisplayName(item.user.name),
          user: undefined,
        })),
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      };
    },
    {
      query: t.Object({
        utility: t.Optional(t.String()),
        province: t.Optional(t.String()),
        vendorId: t.Optional(t.String()),
        fundingType: t.Optional(t.String()),
        systemType: t.Optional(t.String()),
        currentStage: t.Optional(t.String()),
        sort: t.Optional(t.String()),
        page: t.Optional(t.String()),
        limit: t.Optional(t.String()),
      }),
    }
  )
  .get("/mine", async ({ request, set }) => {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      set.status = 401;
      return { error: "กรุณาเข้าสู่ระบบก่อนดำเนินการ" };
    }

    const items = await prisma.submission.findMany({
      where: { userId: session.user.id },
      orderBy: { updatedAt: "desc" },
      include: {
        vendor: {
          select: {
            id: true,
            vendorCode: true,
            rawCode: true,
            utility: true,
            nameTh: true,
          },
        },
        stageLogs: {
          orderBy: { changedAt: "desc" },
        },
      },
    });

    return { items };
  })
  .post(
    "/",
    async ({ body, request, set }) => {
      const ip = getClientIp(request);
      const rl = checkRateLimit(`sub-create:${ip}`, 10, 15 * 60_000);
      if (!rl.allowed) {
        set.status = 429;
        set.headers["Retry-After"] = String(rl.retryAfterSec);
        return { error: "ส่งข้อมูลถี่เกินไป กรุณารอสักครู่แล้วลองใหม่อีกครั้ง" };
      }

      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) {
        set.status = 401;
        return { error: "กรุณาเข้าสู่ระบบก่อนส่งข้อมูล" };
      }

      const userSubmissionCount = await prisma.submission.count({
        where: { userId: session.user.id },
      });
      if (userSubmissionCount >= MAX_SUBMISSIONS_PER_USER) {
        set.status = 400;
        return {
          error: `จำกัดสูงสุด ${MAX_SUBMISSIONS_PER_USER} รายการต่อบัญชีผู้ใช้`,
        };
      }

      if (body.vendorId) {
        const duplicate = await prisma.submission.findFirst({
          where: {
            userId: session.user.id,
            vendorId: body.vendorId,
            province: body.province.trim(),
          },
          select: { id: true },
        });
        if (duplicate) {
          set.status = 400;
          return {
            error: "คุณได้ส่งข้อมูลผู้รับเหมารายนี้ในจังหวัดเดียวกันไปแล้ว กรุณาอัปเดตจากรายการเดิม",
          };
        }
      }

      const isDraft = Boolean(body.isDraft);
      if (!isDraft && !body.consentAccepted) {
        set.status = 400;
        return {
          error: "กรุณายอมรับข้อตกลงในการเปิดเผยข้อมูลก่อนเผยแพร่สู่สาธารณะ",
        };
      }

      const stage = (body.currentStage ?? "REGISTERED") as ProjectStage;

      const created = await prisma.$transaction(async (tx) => {
        const sub = await tx.submission.create({
          data: {
            userId: session.user.id,
            vendorId: body.vendorId || null,
            utility: body.utility as UtilityProvider,
            province: body.province.trim(),
            district: body.district?.trim() || null,
            monthlyBillBefore: body.monthlyBillBefore ?? null,
            phaseType: body.phaseType ?? 1,
            meterSize: body.meterSize?.trim() || null,
            roofType: body.roofType?.trim() || null,
            systemType: (body.systemType as SolarSystemType) ?? null,
            solarSizeKwp: body.solarSizeKwp ?? null,
            inverterBrand: body.inverterBrand?.trim() || null,
            inverterModel: body.inverterModel?.trim() || null,
            inverterSizeKw: body.inverterSizeKw ?? null,
            panelBrand: body.panelBrand?.trim() || null,
            panelWatt: body.panelWatt ?? null,
            panelCount: body.panelCount ?? null,
            batterySizeKwh: body.batterySizeKwh ?? 0,
            fundingType: (body.fundingType as FundingType) ?? null,
            bankName: body.bankName?.trim() || null,
            quotedPrice: body.quotedPrice ?? null,
            extraSiteCost: body.extraSiteCost ?? 0,
            utilityFee: body.utilityFee ?? null,
            connectionType: (body.connectionType as ConnectionType) ?? null,
            subsidyReceivedAmt: body.subsidyReceivedAmt ?? null,
            currentStage: stage,
            registeredAt: body.registeredAt ? new Date(body.registeredAt) : new Date(),
            ratingDocument: body.ratingDocument ?? null,
            ratingInstall: body.ratingInstall ?? null,
            ratingAfterSales: body.ratingAfterSales ?? null,
            reviewComment: body.reviewComment?.trim() || null,
            isDraft,
            isPublished: !isDraft,
            consentedAt: isDraft ? null : new Date(),
          },
        });

        await tx.stageLog.create({
          data: {
            submissionId: sub.id,
            stage,
            note: body.stageNote?.trim() || "สร้างรายการใหม่",
          },
        });

        return sub;
      });

      invalidateCache("stats:");
      set.status = 201;
      return { item: created };
    },
    {
      body: t.Object({
        vendorId: t.Optional(t.Nullable(t.String())),
        utility: t.Union([t.Literal("MEA"), t.Literal("PEA")]),
        province: t.String({ minLength: 1 }),
        district: t.Optional(t.Nullable(t.String())),
        monthlyBillBefore: t.Optional(t.Nullable(t.Number())),
        phaseType: t.Optional(t.Number()),
        meterSize: t.Optional(t.Nullable(t.String())),
        roofType: t.Optional(t.Nullable(t.String())),
        systemType: t.Optional(t.Nullable(t.String())),
        solarSizeKwp: t.Optional(t.Nullable(t.Number())),
        inverterBrand: t.Optional(t.Nullable(t.String())),
        inverterModel: t.Optional(t.Nullable(t.String())),
        inverterSizeKw: t.Optional(t.Nullable(t.Number())),
        panelBrand: t.Optional(t.Nullable(t.String())),
        panelWatt: t.Optional(t.Nullable(t.Number())),
        panelCount: t.Optional(t.Nullable(t.Number())),
        batterySizeKwh: t.Optional(t.Nullable(t.Number())),
        fundingType: t.Optional(t.Nullable(t.String())),
        bankName: t.Optional(t.Nullable(t.String())),
        quotedPrice: t.Optional(t.Nullable(t.Number())),
        extraSiteCost: t.Optional(t.Nullable(t.Number())),
        utilityFee: t.Optional(t.Nullable(t.Number())),
        connectionType: t.Optional(t.Nullable(t.String())),
        subsidyReceivedAmt: t.Optional(t.Nullable(t.Number())),
        currentStage: t.Optional(t.String()),
        registeredAt: t.Optional(t.Nullable(t.String())),
        ratingDocument: t.Optional(t.Nullable(t.Number({ minimum: 1, maximum: 5 }))),
        ratingInstall: t.Optional(t.Nullable(t.Number({ minimum: 1, maximum: 5 }))),
        ratingAfterSales: t.Optional(t.Nullable(t.Number({ minimum: 1, maximum: 5 }))),
        reviewComment: t.Optional(t.Nullable(t.String({ maxLength: 2000 }))),
        stageNote: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
        isDraft: t.Optional(t.Boolean()),
        consentAccepted: t.Optional(t.Boolean()),
      }),
    }
  )
  .patch(
    "/:id",
    async ({ params, body, request, set }) => {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) {
        set.status = 401;
        return { error: "กรุณาเข้าสู่ระบบก่อนแก้ไขข้อมูล" };
      }

      const existing = await prisma.submission.findUnique({
        where: { id: params.id },
      });
      if (!existing) {
        set.status = 404;
        return { error: "ไม่พบรายการที่ต้องการแก้ไข" };
      }
      if (existing.userId !== session.user.id) {
        set.status = 403;
        return { error: "คุณไม่มีสิทธิ์แก้ไขรายการนี้" };
      }

      const nextStage = body.currentStage as ProjectStage | undefined;
      const stageChanged = Boolean(nextStage && nextStage !== existing.currentStage);

      const nextIsDraft =
        body.isDraft !== undefined ? body.isDraft : existing.isDraft;
      if (existing.isDraft && body.isDraft === false && !body.consentAccepted && !existing.consentedAt) {
        set.status = 400;
        return {
          error: "กรุณายอมรับข้อตกลงในการเปิดเผยข้อมูลก่อนเผยแพร่สู่สาธารณะ",
        };
      }
      const nextIsPublished = !nextIsDraft && !existing.isHiddenByAdmin;

      const updated = await prisma.$transaction(async (tx) => {
        const sub = await tx.submission.update({
          where: { id: params.id },
          data: {
            vendorId: body.vendorId !== undefined ? body.vendorId : undefined,
            district: body.district !== undefined ? body.district : undefined,
            monthlyBillBefore: body.monthlyBillBefore !== undefined ? body.monthlyBillBefore : undefined,
            phaseType: body.phaseType !== undefined ? body.phaseType : undefined,
            meterSize: body.meterSize !== undefined ? body.meterSize : undefined,
            roofType: body.roofType !== undefined ? body.roofType : undefined,
            systemType: body.systemType !== undefined ? (body.systemType as SolarSystemType | null) : undefined,
            solarSizeKwp: body.solarSizeKwp !== undefined ? body.solarSizeKwp : undefined,
            inverterBrand: body.inverterBrand !== undefined ? body.inverterBrand : undefined,
            inverterModel: body.inverterModel !== undefined ? body.inverterModel : undefined,
            inverterSizeKw: body.inverterSizeKw !== undefined ? body.inverterSizeKw : undefined,
            panelBrand: body.panelBrand !== undefined ? body.panelBrand : undefined,
            panelWatt: body.panelWatt !== undefined ? body.panelWatt : undefined,
            panelCount: body.panelCount !== undefined ? body.panelCount : undefined,
            batterySizeKwh: body.batterySizeKwh !== undefined ? body.batterySizeKwh : undefined,
            fundingType: body.fundingType !== undefined ? (body.fundingType as FundingType | null) : undefined,
            bankName: body.bankName !== undefined ? body.bankName : undefined,
            quotedPrice: body.quotedPrice !== undefined ? body.quotedPrice : undefined,
            extraSiteCost: body.extraSiteCost !== undefined ? body.extraSiteCost : undefined,
            utilityFee: body.utilityFee !== undefined ? body.utilityFee : undefined,
            connectionType: body.connectionType !== undefined ? (body.connectionType as ConnectionType | null) : undefined,
            subsidyReceivedAmt: body.subsidyReceivedAmt !== undefined ? body.subsidyReceivedAmt : undefined,
            currentStage: nextStage,
            approvedAt: stageChanged && nextStage === "RIGHT_APPROVED" ? new Date() : undefined,
            installedAt: stageChanged && nextStage === "INSTALLED" ? new Date() : undefined,
            gridSubmittedAt: stageChanged && nextStage === "GRID_SUBMITTED" ? new Date() : undefined,
            codCompletedAt: stageChanged && nextStage === "COD_COMPLETED" ? new Date() : undefined,
            subsidyReceivedAt: stageChanged && nextStage === "SUBSIDY_RECEIVED" ? new Date() : undefined,
            ratingDocument: body.ratingDocument !== undefined ? body.ratingDocument : undefined,
            ratingInstall: body.ratingInstall !== undefined ? body.ratingInstall : undefined,
            ratingAfterSales: body.ratingAfterSales !== undefined ? body.ratingAfterSales : undefined,
            reviewComment: body.reviewComment !== undefined ? body.reviewComment : undefined,
            isDraft: body.isDraft !== undefined ? body.isDraft : undefined,
            isPublished: body.isDraft !== undefined ? nextIsPublished : undefined,
            consentedAt:
              body.consentAccepted && !existing.consentedAt
                ? new Date()
                : undefined,
          },
        });

        if (stageChanged && nextStage) {
          await tx.stageLog.create({
            data: {
              submissionId: sub.id,
              stage: nextStage,
              note: body.stageNote?.trim() || null,
            },
          });
        }

        return sub;
      });

      invalidateCache("stats:");
      return { item: updated };
    },
    {
      body: t.Object({
        vendorId: t.Optional(t.Nullable(t.String())),
        district: t.Optional(t.Nullable(t.String())),
        monthlyBillBefore: t.Optional(t.Nullable(t.Number())),
        phaseType: t.Optional(t.Number()),
        meterSize: t.Optional(t.Nullable(t.String())),
        roofType: t.Optional(t.Nullable(t.String())),
        systemType: t.Optional(t.Nullable(t.String())),
        solarSizeKwp: t.Optional(t.Nullable(t.Number())),
        inverterBrand: t.Optional(t.Nullable(t.String())),
        inverterModel: t.Optional(t.Nullable(t.String())),
        inverterSizeKw: t.Optional(t.Nullable(t.Number())),
        panelBrand: t.Optional(t.Nullable(t.String())),
        panelWatt: t.Optional(t.Nullable(t.Number())),
        panelCount: t.Optional(t.Nullable(t.Number())),
        batterySizeKwh: t.Optional(t.Nullable(t.Number())),
        fundingType: t.Optional(t.Nullable(t.String())),
        bankName: t.Optional(t.Nullable(t.String())),
        quotedPrice: t.Optional(t.Nullable(t.Number())),
        extraSiteCost: t.Optional(t.Nullable(t.Number())),
        utilityFee: t.Optional(t.Nullable(t.Number())),
        connectionType: t.Optional(t.Nullable(t.String())),
        subsidyReceivedAmt: t.Optional(t.Nullable(t.Number())),
        currentStage: t.Optional(t.String()),
        ratingDocument: t.Optional(t.Nullable(t.Number({ minimum: 1, maximum: 5 }))),
        ratingInstall: t.Optional(t.Nullable(t.Number({ minimum: 1, maximum: 5 }))),
        ratingAfterSales: t.Optional(t.Nullable(t.Number({ minimum: 1, maximum: 5 }))),
        reviewComment: t.Optional(t.Nullable(t.String({ maxLength: 2000 }))),
        stageNote: t.Optional(t.Nullable(t.String({ maxLength: 500 }))),
        isDraft: t.Optional(t.Boolean()),
        consentAccepted: t.Optional(t.Boolean()),
      }),
    }
  )
  .post("/:id/report", async ({ params, request, set }) => {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`sub-report:${ip}`, 10, 15 * 60_000);
    if (!rl.allowed) {
      set.status = 429;
      set.headers["Retry-After"] = String(rl.retryAfterSec);
      return { error: "ส่งคำร้องถี่เกินไป กรุณารอสักครู่" };
    }

    const existing = await prisma.submission.findUnique({
      where: { id: params.id },
      select: { id: true },
    });
    if (!existing) {
      set.status = 404;
      return { error: "ไม่พบรายการที่ต้องการรายงาน" };
    }

    const updated = await prisma.submission.update({
      where: { id: params.id },
      data: { reportCount: { increment: 1 } },
      select: { id: true, reportCount: true },
    });

    return { ok: true, reportCount: updated.reportCount };
  })
  .post(
    "/:id/react",
    async ({ params, body, request, set }) => {
      const ip = getClientIp(request);
      const rl = checkRateLimit(`sub-react:${ip}`, 40, 60_000);
      if (!rl.allowed) {
        set.status = 429;
        set.headers["Retry-After"] = String(rl.retryAfterSec);
        return { error: "กดเร็วเกินไป กรุณารอสักครู่" };
      }

      const existing = await prisma.submission.findUnique({
        where: { id: params.id },
        select: {
          id: true,
          reactionLike: true,
          reactionHelpful: true,
          reactionCheer: true,
        },
      });
      if (!existing) {
        set.status = 404;
        return { error: "ไม่พบรายการ" };
      }

      const delta = body.action === "remove" ? -1 : 1;
      const nextLike =
        body.type === "LIKE"
          ? Math.max(0, existing.reactionLike + delta)
          : existing.reactionLike;
      const nextHelpful =
        body.type === "HELPFUL"
          ? Math.max(0, existing.reactionHelpful + delta)
          : existing.reactionHelpful;
      const nextCheer =
        body.type === "CHEER"
          ? Math.max(0, existing.reactionCheer + delta)
          : existing.reactionCheer;

      const updated = await prisma.submission.update({
        where: { id: params.id },
        data: {
          reactionLike: nextLike,
          reactionHelpful: nextHelpful,
          reactionCheer: nextCheer,
        },
        select: {
          id: true,
          reactionLike: true,
          reactionHelpful: true,
          reactionCheer: true,
        },
      });

      return { ok: true, ...updated };
    },
    {
      body: t.Object({
        type: t.Union([t.Literal("LIKE"), t.Literal("HELPFUL"), t.Literal("CHEER")]),
        action: t.Optional(t.Union([t.Literal("add"), t.Literal("remove")])),
      }),
    }
  )
  .delete("/:id", async ({ params, request, set }) => {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      set.status = 401;
      return { error: "กรุณาเข้าสู่ระบบก่อนลบข้อมูล" };
    }

    const existing = await prisma.submission.findUnique({
      where: { id: params.id },
      select: { id: true, userId: true },
    });
    if (!existing) {
      set.status = 404;
      return { error: "ไม่พบรายการที่ต้องการลบ" };
    }
    if (existing.userId !== session.user.id) {
      set.status = 403;
      return { error: "คุณไม่มีสิทธิ์ลบรายการนี้" };
    }

    await prisma.submission.delete({ where: { id: params.id } });
    invalidateCache("stats:");

    return { ok: true };
  });
