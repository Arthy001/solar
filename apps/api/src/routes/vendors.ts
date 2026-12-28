import { Elysia, t } from "elysia";
import { Prisma, UtilityProvider, VendorSize } from "@prisma/client";
import { prisma } from "../lib/prisma";
import { maskDisplayName, normalizeTaxId } from "../lib/mask";

export const vendorRoutes = new Elysia({ prefix: "/api/vendors" })
  .get("/codes", async () => {
    const items = await prisma.vendor.findMany({
      where: { isActive: true },
      select: { vendorCode: true, updatedAt: true },
      orderBy: { vendorCode: "asc" },
    });
    return { items };
  })
  .get(
    "/",
    async ({ query }) => {
      const page = Math.max(1, Number(query.page ?? 1));
      const limit = Math.min(50, Math.max(1, Number(query.limit ?? 20)));
      const skip = (page - 1) * limit;

      const where: Prisma.VendorWhereInput = {
        isActive: true,
      };

      if (query.utility === "MEA" || query.utility === "PEA") {
        where.utility = query.utility as UtilityProvider;
      }

      if (query.size && ["S", "M", "L", "XL"].includes(query.size)) {
        where.size = query.size as VendorSize;
      }

      if (query.province?.trim()) {
        const prov = query.province.trim();
        where.OR = [
          { province: prov },
          { provinces: { has: prov } },
        ];
      }

      if (query.search?.trim()) {
        const q = query.search.trim();
        const digits = normalizeTaxId(q);
        const searchConditions: Prisma.VendorWhereInput[] = [
          { nameTh: { contains: q, mode: "insensitive" } },
          { rawCode: { contains: q, mode: "insensitive" } },
          { vendorCode: { contains: q, mode: "insensitive" } },
        ];
        if (digits && digits.length >= 4) {
          searchConditions.push({ taxId: { contains: digits } });
        }
        if (where.OR) {
          where.AND = [{ OR: where.OR }, { OR: searchConditions }];
          delete where.OR;
        } else {
          where.OR = searchConditions;
        }
      }

      const [items, total] = await Promise.all([
        prisma.vendor.findMany({
          where,
          skip,
          take: limit,
          orderBy: [
            { selectionCount: { sort: "desc", nulls: "last" } },
            { rawCode: "asc" },
          ],
          select: {
            id: true,
            vendorCode: true,
            rawCode: true,
            utility: true,
            nameTh: true,
            taxId: true,
            size: true,
            province: true,
            provinces: true,
            phone: true,
            installSizes: true,
            selectionCount: true,
            _count: {
              select: {
                submissions: {
                  where: { isPublished: true },
                },
              },
            },
          },
        }),
        prisma.vendor.count({ where }),
      ]);

      return {
        items: items.map((v) => ({
          ...v,
          submissionCount: v._count.submissions,
          _count: undefined,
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
        size: t.Optional(t.String()),
        search: t.Optional(t.String()),
        page: t.Optional(t.String()),
        limit: t.Optional(t.String()),
      }),
    }
  )
  .get("/:id", async ({ params, set }) => {
    const vendor = await prisma.vendor.findFirst({
      where: {
        OR: [{ id: params.id }, { vendorCode: params.id }],
      },
    });

    if (!vendor) {
      set.status = 404;
      return { error: "ไม่พบข้อมูลผู้รับเหมา" };
    }

    const [submissions, siblingVendor] = await Promise.all([
      prisma.submission.findMany({
        where: {
          vendorId: vendor.id,
          isPublished: true,
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          province: true,
          systemType: true,
          solarSizeKwp: true,
          fundingType: true,
          quotedPrice: true,
          extraSiteCost: true,
          currentStage: true,
          ratingDocument: true,
          ratingInstall: true,
          ratingAfterSales: true,
          reviewComment: true,
          registeredAt: true,
          approvedAt: true,
          createdAt: true,
          user: {
            select: { name: true },
          },
        },
      }),
      vendor.taxId
        ? prisma.vendor.findFirst({
            where: {
              taxId: vendor.taxId,
              utility: { not: vendor.utility },
            },
            select: {
              id: true,
              vendorCode: true,
              rawCode: true,
              utility: true,
              nameTh: true,
            },
          })
        : Promise.resolve(null),
    ]);

    const validPrices = submissions
      .map((s) => s.quotedPrice)
      .filter((p): p is number => typeof p === "number" && p >= 20_000 && p <= 1_000_000);

    const extraCosts = submissions
      .map((s) => s.extraSiteCost)
      .filter((c): c is number => typeof c === "number" && c >= 0);

    const avg = (nums: number[]) =>
      nums.length > 0 ? Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10 : null;

    const docRatings = submissions.map((s) => s.ratingDocument).filter((n): n is number => typeof n === "number");
    const installRatings = submissions.map((s) => s.ratingInstall).filter((n): n is number => typeof n === "number");
    const afterSalesRatings = submissions.map((s) => s.ratingAfterSales).filter((n): n is number => typeof n === "number");

    const approvalDays = submissions
      .filter((s) => s.registeredAt && s.approvedAt && s.approvedAt >= s.registeredAt)
      .map((s) => Math.round((s.approvedAt!.getTime() - s.registeredAt!.getTime()) / (1000 * 60 * 60 * 24)));

    const fundingBreakdown: Record<string, number> = {};
    for (const s of submissions) {
      if (s.fundingType) {
        fundingBreakdown[s.fundingType] = (fundingBreakdown[s.fundingType] ?? 0) + 1;
      }
    }

    return {
      vendor,
      siblingVendor,
      stats: {
        totalSubmissions: submissions.length,
        avgQuotedPrice: validPrices.length > 0 ? Math.round(validPrices.reduce((a, b) => a + b, 0) / validPrices.length) : null,
        avgExtraSiteCost: extraCosts.length > 0 ? Math.round(extraCosts.reduce((a, b) => a + b, 0) / extraCosts.length) : null,
        avgDocDays: avg(approvalDays),
        avgRatingDocument: avg(docRatings),
        avgRatingInstall: avg(installRatings),
        avgRatingAfterSales: avg(afterSalesRatings),
        fundingBreakdown,
      },
      reviews: submissions.map((s) => ({
        id: s.id,
        authorName: maskDisplayName(s.user.name),
        province: s.province,
        systemType: s.systemType,
        solarSizeKwp: s.solarSizeKwp,
        fundingType: s.fundingType,
        quotedPrice: s.quotedPrice,
        extraSiteCost: s.extraSiteCost,
        currentStage: s.currentStage,
        ratingDocument: s.ratingDocument,
        ratingInstall: s.ratingInstall,
        ratingAfterSales: s.ratingAfterSales,
        reviewComment: s.reviewComment,
        createdAt: s.createdAt,
      })),
    };
  });
