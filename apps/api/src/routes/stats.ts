import { createHash } from "node:crypto";
import { Elysia, t } from "elysia";
import { getOrSetCache, invalidateCache } from "../lib/cache";
import { prisma } from "../lib/prisma";
import { getClientIp } from "../lib/rate-limit";

const STATS_TTL_MS = 5 * 60 * 1000;
const VISITOR_TTL_MS = 30 * 1000;

const BOT_UA_PATTERN =
  /bot|crawl|spider|slurp|mediapartners|google|bing|yandex|baidu|duckduck|facebookexternalhit|facebot|line-poker|twitterbot|slackbot|discordbot|whatsapp|telegrambot|headless|phantom|puppeteer|playwright|curl|wget|python-requests|axios|node-fetch|postman|ahrefs|semrush|mj12bot|dotbot|petalbot|bytespider|gptbot|claudebot|ccbot/i;

function getBangkokDateKey(date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function isBotUserAgent(ua: string | null | undefined): boolean {
  if (!ua || ua.trim().length < 8) return true;
  return BOT_UA_PATTERN.test(ua);
}

function detectBotName(ua: string): string | null {
  if (!ua || ua.trim().length < 8) return "Empty/Short UA";
  const patterns: [RegExp, string][] = [
    [/googlebot/i, "Googlebot"],
    [/bingbot/i, "Bingbot"],
    [/facebookexternalhit|facebot/i, "Facebook Crawler"],
    [/line-poker/i, "LINE Crawler"],
    [/twitterbot/i, "Twitter/X Bot"],
    [/gptbot/i, "GPTBot"],
    [/claudebot/i, "ClaudeBot"],
    [/bytespider/i, "ByteSpider"],
    [/ahrefs/i, "AhrefsBot"],
    [/semrush/i, "SemrushBot"],
    [/yandex/i, "YandexBot"],
    [/baiduspider/i, "Baiduspider"],
    [/duckduck/i, "DuckDuckBot"],
    [/curl/i, "curl"],
    [/python-requests/i, "python-requests"],
    [/headless|puppeteer|playwright/i, "Headless Browser"],
  ];
  for (const [re, name] of patterns) {
    if (re.test(ua)) return name;
  }
  return BOT_UA_PATTERN.test(ua) ? "Other Bot" : null;
}

function classifySource(referrer?: string | null, utmSource?: string | null): string {
  const utm = utmSource?.trim();
  if (utm) return utm.slice(0, 60);
  const ref = referrer?.trim();
  if (!ref) return "Direct";
  try {
    const host = new URL(ref).hostname.toLowerCase();
    if (host.includes("facebook.com") || host.includes("fb.com")) return "Facebook";
    if (host.includes("line.me")) return "LINE";
    if (host.includes("google.")) return "Google";
    if (host.includes("youtube.com") || host.includes("youtu.be")) return "YouTube";
    if (host.includes("tiktok.com")) return "TikTok";
    if (host.includes("x.com") || host.includes("twitter.com") || host.includes("t.co")) return "X/Twitter";
    if (host.includes("bing.com")) return "Bing";
    if (host.includes("solar.primenexttech.solutions") || host === "localhost") return "Internal";
    return host.replace(/^www\./, "").slice(0, 60);
  } catch {
    return "Other";
  }
}

async function fetchVisitorSummary() {
  const todayKey = getBangkokDateKey();
  const [todayRow, totals] = await Promise.all([
    prisma.visitorDailyStat.findUnique({ where: { dateKey: todayKey } }),
    prisma.visitorDailyStat.aggregate({
      _sum: {
        humanViews: true,
        uniqueHumans: true,
        botViews: true,
      },
    }),
  ]);

  return {
    dateKey: todayKey,
    todayUniqueHumans: todayRow?.uniqueHumans ?? 0,
    todayHumanViews: todayRow?.humanViews ?? 0,
    todayBots: todayRow?.botViews ?? 0,
    totalUniqueHumans: totals._sum.uniqueHumans ?? 0,
    totalHumanViews: totals._sum.humanViews ?? 0,
    totalBots: totals._sum.botViews ?? 0,
  };
}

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
        "SELECTING_VENDOR",
        "LOAN_APPLIED",
        "LOAN_APPROVED",
        "CONTRACT_SIGNED",
        "INSTALLING",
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
      const [subByProv, subByStage, vendors] = await Promise.all([
        prisma.submission.groupBy({
          by: ["province", "utility"],
          where: { isPublished: true },
          _count: { _all: true },
        }),
        prisma.submission.groupBy({
          by: ["province", "currentStage"],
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
          stageCounts: Record<string, number>;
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
            stageCounts: {},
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

      for (const row of subByStage) {
        if (!row.province) continue;
        const entry = ensure(row.province);
        entry.stageCounts[row.currentStage] =
          (entry.stageCounts[row.currentStage] ?? 0) + row._count._all;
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
  })
  .get("/visitors", async () => {
    return getOrSetCache("stats:visitors", VISITOR_TTL_MS, fetchVisitorSummary);
  })
  .post(
    "/visit",
    async ({ request, body }) => {
      const ua = request.headers.get("user-agent") || "";
      const dateKey = getBangkokDateKey();
      const ip = getClientIp(request);
      const country = request.headers.get("cf-ipcountry")?.trim() || null;
      const isBot = isBotUserAgent(ua);
      const botName = isBot ? detectBotName(ua) : null;
      const referrer = body?.referrer?.trim().slice(0, 500) || null;
      const path = body?.path?.trim().slice(0, 200) || "/";
      const source = classifySource(referrer, body?.utmSource);

      if (isBot) {
        await Promise.all([
          prisma.visitorDailyStat.upsert({
            where: { dateKey },
            create: { dateKey, botViews: 1 },
            update: { botViews: { increment: 1 } },
          }),
          prisma.visitorLog.create({
            data: {
              dateKey,
              ip,
              country,
              source,
              referrer,
              path,
              userAgent: ua.slice(0, 500) || null,
              isBot: true,
              botName,
            },
          }),
        ]);
      } else {
        const visitorHash = createHash("sha256")
          .update(`${dateKey}|${ip}|${ua}`)
          .digest("hex")
          .slice(0, 32);

        const inserted = await prisma.visitorDailyHash.createMany({
          data: [{ dateKey, visitorHash }],
          skipDuplicates: true,
        });

        const isNewUniqueToday = inserted.count > 0;
        await Promise.all([
          prisma.visitorDailyStat.upsert({
            where: { dateKey },
            create: {
              dateKey,
              humanViews: 1,
              uniqueHumans: isNewUniqueToday ? 1 : 0,
            },
            update: {
              humanViews: { increment: 1 },
              ...(isNewUniqueToday ? { uniqueHumans: { increment: 1 } } : {}),
            },
          }),
          prisma.visitorLog.create({
            data: {
              dateKey,
              ip,
              country,
              source,
              referrer,
              path,
              userAgent: ua.slice(0, 500) || null,
              isBot: false,
            },
          }),
        ]);
      }

      invalidateCache("stats:visitors");
      return getOrSetCache("stats:visitors", VISITOR_TTL_MS, fetchVisitorSummary);
    },
    {
      body: t.Optional(
        t.Object({
          referrer: t.Optional(t.String()),
          path: t.Optional(t.String()),
          utmSource: t.Optional(t.String()),
        })
      ),
    }
  );
