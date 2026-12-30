import { Elysia, t } from "elysia";
import { getOrSetCache } from "../lib/cache";
import { prisma } from "../lib/prisma";

const STATS_TTL_MS = 5 * 60 * 1000;

export const statsRoutes = new Elysia({ prefix: "/api/stats" })
  .get("/overview", async () => {
    return getOrSetCache("stats:overview", STATS_TTL_MS, async () => {
      const [
        totalSubmissions,
        totalVendors,
        byUtility,
        byFundingType,
        byStage,
        byStageLoan,
        byStageNonLoan,
        priceAgg,
      ] = await Promise.all([
        prisma.submission.count({ where: { isPublished: true } }),
        prisma.vendor.count({ where: { isActive: true } }),
        prisma.submission.groupBy({
          by: ["utility"],
          where: { isPublished: true },
          _count: { _all: true },
        }),
        prisma.submission.groupBy({
          by: ["fundingType"],
          where: { isPublished: true, fundingType: { not: null } },
          _count: { _all: true },
        }),
        prisma.submission.groupBy({
          by: ["currentStage"],
          where: { isPublished: true },
          _count: { _all: true },
        }),
        prisma.submission.groupBy({
          by: ["currentStage"],
          where: { isPublished: true, fundingType: "BANK_LOAN" },
          _count: { _all: true },
        }),
        prisma.submission.groupBy({
          by: ["currentStage"],
          where: { isPublished: true, fundingType: { not: "BANK_LOAN" } },
          _count: { _all: true },
        }),
        prisma.submission.aggregate({
          where: {
            isPublished: true,
            quotedPrice: { gte: 20_000, lte: 1_000_000 },
          },
          _avg: { quotedPrice: true },
        }),
      ]);

      const stageMap = Object.fromEntries(
        byStage.map((row) => [row.currentStage, row._count._all])
      );

      const approvedStages = [
        "RIGHT_APPROVED",
        "LOAN_APPLIED",
        "LOAN_APPROVED",
        "CONTRACT_SIGNED",
        "INSTALLED",
        "GRID_SUBMITTED",
        "COD_COMPLETED",
        "SUBSIDY_RECEIVED",
      ];
      const approvedCount = approvedStages.reduce(
        (sum, st) => sum + (stageMap[st] ?? 0),
        0
      );

      return {
        totalSubmissions,
        totalVendors,
        approvedCount,
        subsidyReceivedCount: stageMap["SUBSIDY_RECEIVED"] ?? 0,
        avgQuotedPrice: priceAgg._avg.quotedPrice
          ? Math.round(priceAgg._avg.quotedPrice)
          : null,
        byUtility: byUtility.map((r) => ({
          utility: r.utility,
          count: r._count._all,
        })),
        byFundingType: byFundingType.map((r) => ({
          fundingType: r.fundingType,
          count: r._count._all,
        })),
        byStage: byStage.map((r) => ({
          stage: r.currentStage,
          count: r._count._all,
        })),
        byStageLoan: byStageLoan.map((r) => ({
          stage: r.currentStage,
          count: r._count._all,
        })),
        byStageNonLoan: byStageNonLoan.map((r) => ({
          stage: r.currentStage,
          count: r._count._all,
        })),
      };
    });
  })
  .get(
    "/top-vendors",
    async ({ query }) => {
      const limit = Math.min(30, Math.max(1, Number(query.limit ?? 10)));
      const utilityFilter =
        query.utility === "MEA" || query.utility === "PEA" ? query.utility : "ALL";

      return getOrSetCache(`stats:top-vendors:${utilityFilter}:${limit}`, STATS_TTL_MS, async () => {
        const grouped = await prisma.submission.groupBy({
          by: ["vendorId"],
          where: {
            isPublished: true,
            vendorId: { not: null },
            ...(utilityFilter !== "ALL" ? { utility: utilityFilter } : {}),
          },
          _count: { _all: true },
          _avg: {
            ratingDocument: true,
            ratingInstall: true,
            ratingAfterSales: true,
          },
          orderBy: {
            _count: { vendorId: "desc" },
          },
          take: limit,
        });

        const vendorIds = grouped
          .map((g) => g.vendorId)
          .filter((id): id is string => Boolean(id));

        if (vendorIds.length === 0) {
          return { items: [] };
        }

        const [vendors, fundingCases, priceCases] = await Promise.all([
          prisma.vendor.findMany({
            where: { id: { in: vendorIds } },
            select: {
              id: true,
              vendorCode: true,
              rawCode: true,
              utility: true,
              nameTh: true,
              province: true,
              size: true,
            },
          }),
          prisma.submission.groupBy({
            by: ["vendorId", "fundingType"],
            where: {
              isPublished: true,
              vendorId: { in: vendorIds },
              fundingType: { in: ["NO_LOAN_DIRECT_VENDOR", "VENDOR_ADVANCE"] },
            },
            _count: { _all: true },
          }),
          prisma.submission.groupBy({
            by: ["vendorId"],
            where: {
              isPublished: true,
              vendorId: { in: vendorIds },
              quotedPrice: { gte: 20_000, lte: 1_000_000 },
            },
            _avg: { quotedPrice: true },
          }),
        ]);

        const vendorMap = new Map(vendors.map((v) => [v.id, v]));
        const priceMap = new Map(
          priceCases.map((p) => [p.vendorId, p._avg.quotedPrice ? Math.round(p._avg.quotedPrice) : null])
        );

        const tagsMap = new Map<string, { noAdvance: boolean; vendorAdvance: boolean }>();
        for (const f of fundingCases) {
          if (!f.vendorId) continue;
          const current = tagsMap.get(f.vendorId) ?? { noAdvance: false, vendorAdvance: false };
          if (f.fundingType === "NO_LOAN_DIRECT_VENDOR") current.noAdvance = true;
          if (f.fundingType === "VENDOR_ADVANCE") current.vendorAdvance = true;
          tagsMap.set(f.vendorId, current);
        }

        const items = grouped
          .map((g) => {
            if (!g.vendorId) return null;
            const v = vendorMap.get(g.vendorId);
            if (!v) return null;
            const ratings = [
              g._avg.ratingDocument,
              g._avg.ratingInstall,
              g._avg.ratingAfterSales,
            ].filter((n): n is number => typeof n === "number");
            const avgRating =
              ratings.length > 0
                ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
                : null;
            const tags = tagsMap.get(v.id) ?? { noAdvance: false, vendorAdvance: false };

            return {
              ...v,
              submissionCount: g._count._all,
              avgQuotedPrice: priceMap.get(v.id) ?? null,
              avgRating,
              hasNoAdvanceCase: tags.noAdvance,
              hasVendorAdvanceCase: tags.vendorAdvance,
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        return { items };
      });
    },
    {
      query: t.Object({
        utility: t.Optional(t.String()),
        limit: t.Optional(t.String()),
      }),
    }
  )
  .get("/provinces", async () => {
    return getOrSetCache("stats:provinces", STATS_TTL_MS, async () => {
      const [subByProv, vendors] = await Promise.all([
        prisma.submission.groupBy({
          by: ["province", "utility"],
          where: { isPublished: true },
          _count: { _all: true },
        }),
        prisma.vendor.findMany({
          where: { isActive: true },
          select: { utility: true, province: true, provinces: true },
        }),
      ]);

      const map = new Map<
        string,
        {
          province: string;
          submissionCount: number;
          meaSubmissions: number;
          peaSubmissions: number;
          localVendorCount: number;
          vendorCount: number;
        }
      >();

      const ensure = (prov: string) => {
        const key = prov.trim();
        let entry = map.get(key);
        if (!entry) {
          entry = {
            province: key,
            submissionCount: 0,
            meaSubmissions: 0,
            peaSubmissions: 0,
            localVendorCount: 0,
            vendorCount: 0,
          };
          map.set(key, entry);
        }
        return entry;
      };

      for (const row of subByProv) {
        if (!row.province) continue;
        const entry = ensure(row.province);
        entry.submissionCount += row._count._all;
        if (row.utility === "MEA") entry.meaSubmissions += row._count._all;
        if (row.utility === "PEA") entry.peaSubmissions += row._count._all;
      }

      for (const v of vendors) {
        const provSet = new Set<string>();
        if (v.province) {
          const hq = v.province.trim();
          if (hq) {
            ensure(hq).localVendorCount += 1;
            provSet.add(hq);
          }
        }
        for (const p of v.provinces) {
          if (p) provSet.add(p.trim());
        }
        for (const p of provSet) {
          ensure(p).vendorCount += 1;
        }
      }

      return {
        items: Array.from(map.values()).sort(
          (a, b) => b.submissionCount - a.submissionCount || b.vendorCount - a.vendorCount
        ),
      };
    });
  });
