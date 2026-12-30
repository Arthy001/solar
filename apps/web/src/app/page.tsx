import Link from "next/link";
import { ArrowRight, Star } from "lucide-react";
import { API_URL } from "@/lib/api";
import { FUNDING_SHORT_LABELS } from "@/lib/constants";
import { DashboardCharts } from "@/components/DashboardCharts";
import { HeroSearchDock } from "@/components/HeroSearchDock";
import { IsometricSolarHouse } from "@/components/IsometricSolarHouse";
import { PastelFundingCards } from "@/components/PastelFundingCards";
import { StatsCurveBanner } from "@/components/StatsCurveBanner";
import { ThailandMap, type ProvinceStat } from "@/components/ThailandMap";
import { TopVendorShowcase, type TopVendorItem } from "@/components/TopVendorShowcase";
import { VisitorLivePill, type VisitorStats } from "@/components/VisitorLivePill";
import { FaqSection, SOLAR_FAQS } from "@/components/FaqSection";

export const dynamic = "force-dynamic";

interface OverviewResponse {
  totalSubmissions: number;
  totalVendors: number;
  approvedCount: number;
  subsidyReceivedCount: number;
  avgQuotedPrice: number | null;
  byUtility: { utility: string; count: number }[];
  byFundingType: { fundingType: string | null; count: number }[];
  byStage: { stage: string; count: number }[];
  byStageLoan?: { stage: string; count: number }[];
  byStageNonLoan?: { stage: string; count: number }[];
}

async function fetchDashboardData() {
  const defaultVisitors: VisitorStats = {
    dateKey: "",
    todayUniqueHumans: 0,
    todayHumanViews: 0,
    todayBots: 0,
    totalUniqueHumans: 0,
    totalHumanViews: 0,
    totalBots: 0,
  };

  try {
    const [overviewRes, topRes, provRes, visitorsRes] = await Promise.all([
      fetch(`${API_URL}/api/stats/overview`, { cache: "no-store" }),
      fetch(`${API_URL}/api/stats/top-vendors?limit=10`, { cache: "no-store" }),
      fetch(`${API_URL}/api/stats/provinces`, { cache: "no-store" }),
      fetch(`${API_URL}/api/stats/visitors`, { cache: "no-store" }),
    ]);

    const overview: OverviewResponse = overviewRes.ok
      ? await overviewRes.json()
      : {
          totalSubmissions: 0,
          totalVendors: 0,
          approvedCount: 0,
          subsidyReceivedCount: 0,
          avgQuotedPrice: null,
          byUtility: [],
          byFundingType: [],
          byStage: [],
          byStageLoan: [],
          byStageNonLoan: [],
        };

    const topData: { items: TopVendorItem[] } = topRes.ok
      ? await topRes.json()
      : { items: [] };

    const provData: { items: ProvinceStat[] } = provRes.ok
      ? await provRes.json()
      : { items: [] };

    const visitors: VisitorStats = visitorsRes.ok
      ? await visitorsRes.json()
      : defaultVisitors;

    return {
      overview,
      topVendors: topData.items,
      provinces: provData.items,
      visitors,
    };
  } catch {
    return {
      overview: {
        totalSubmissions: 0,
        totalVendors: 0,
        approvedCount: 0,
        subsidyReceivedCount: 0,
        avgQuotedPrice: null,
        byUtility: [],
        byFundingType: [],
        byStage: [],
        byStageLoan: [],
        byStageNonLoan: [],
      },
      topVendors: [] as TopVendorItem[],
      provinces: [] as ProvinceStat[],
      visitors: defaultVisitors,
    };
  }
}

export default async function HomePage() {
  const { overview, topVendors, provinces, visitors } = await fetchDashboardData();

  const totalSubs = Math.max(1, overview.totalSubmissions);
  const fundingBars = [
    { key: "NO_LOAN_DIRECT_VENDOR", color: "bg-violet-500" },
    { key: "NO_LOAN_PROMPTPAY", color: "bg-amber-500" },
    { key: "BANK_LOAN", color: "bg-rose-500" },
    { key: "VENDOR_ADVANCE", color: "bg-[#0D8A72]" },
  ].map((bar) => {
    const found = overview.byFundingType.find((f) => f.fundingType === bar.key);
    const count = found?.count ?? 0;
    return {
      ...bar,
      label: FUNDING_SHORT_LABELS[bar.key],
      count,
      pct: Math.round((count / totalSubs) * 100),
    };
  });

  const siteUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://solar.primenexttech.solutions";

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "SolarTracker",
        url: siteUrl,
        description:
          "แพลตฟอร์มรวบรวมข้อมูลผู้รับเหมา ราคาจริง และสถานะโครงการโซลาร์ภาคประชาชน MEA / PEA",
        potentialAction: {
          "@type": "SearchAction",
          target: `${siteUrl}/vendors?search={search_term_string}`,
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "FAQPage",
        mainEntity: SOLAR_FAQS.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.a,
          },
        })),
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl space-y-16 px-4 pt-8 pb-6 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* 1. Hero Section (Image 1 Layout) */}
      <section className="pt-2">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Left: Headline + Big Dual Metrics + Star Rating */}
          <div className="lg:col-span-5">
            <VisitorLivePill initialStats={visitors} />
            <p className="text-[11px] font-semibold tracking-widest text-slate-500 uppercase">
              โครงการโซลาร์ภาคประชาชน • MEA / PEA 2569–2570
            </p>
            <h1 className="mt-3 text-4xl font-bold leading-[1.12] tracking-tight text-[#14171A] sm:text-5xl">
              มาร่วมแชร์ประสบการณ์{" "}
              <span className="mint-highlight">โซลาร์ภาคประชาชน</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
              พื้นที่กลางสำหรับคนติดโซลาร์ชวนกันเล่าประสบการณ์จริง ทั้งราคาที่เจอ
              ขั้นตอนการยื่นเรื่อง ระยะเวลารอเงินสนับสนุน 75,000 บาท
              และการบริการของผู้รับเหมา กฟน. / กฟภ.
            </p>

            <div className="mt-7 grid grid-cols-2 gap-6 border-t border-[#E9E7E0] pt-5">
              <div>
                <p className="text-3xl font-bold tabular-nums text-[#14171A]">
                  {overview.totalVendors.toLocaleString("th-TH")}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  ผู้รับเหมา กฟน. / กฟภ.
                </p>
              </div>
              <div>
                <p className="text-3xl font-bold tabular-nums text-[#14171A]">
                  ฿75,000
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  อุดหนุนสูงสุด / ครัวเรือน
                </p>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2 text-xs text-slate-600">
              <div className="flex items-center gap-0.5 text-[#14171A]">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-current" />
                ))}
              </div>
              <span className="font-semibold text-[#14171A]">
                {overview.totalSubmissions} เคสจริง
              </span>
              <span className="text-slate-500">
                อนุมัติแล้ว {overview.approvedCount} • รับเงินแล้ว{" "}
                {overview.subsidyReceivedCount}
              </span>
            </div>
          </div>

          {/* Center: Isometric 3D Solar House SVG */}
          <div className="flex justify-center lg:col-span-4">
            <IsometricSolarHouse />
          </div>

          {/* Right: Thin Progress Breakdown Card (matching Image 1 right column) */}
          <div className="lg:col-span-3">
            <div className="rounded-2xl border border-[#E9E7E0] bg-white p-5">
              <p className="text-sm font-bold text-[#14171A]">
                สัดส่วนเงื่อนไขการเงิน
              </p>
              <div className="mt-4 space-y-3.5">
                {fundingBars.map((b) => (
                  <div key={b.key}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">{b.label}</span>
                      <span className="tabular-nums text-[11px] text-slate-400">
                        {b.count} จาก {overview.totalSubmissions}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${b.color}`}
                        style={{ width: `${Math.max(4, b.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#F2EFE8] pt-3 text-xs">
                <span className="text-slate-500">ฟรี ไม่มีค่าใช้จ่าย</span>
                <Link
                  href="/submit"
                  className="inline-flex items-center gap-1 font-semibold text-[#0D8A72] hover:underline"
                >
                  แชร์ข้อมูล
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom of Hero: Search Dock */}
        <HeroSearchDock />
      </section>

      {/* 2. Dark Interactive Thailand 77-Province Map Block (Image 2 style) */}
      <ThailandMap stats={provinces} />

      {/* 3. Pastel 4-Card Guarantee / Funding Conditions (Image 6 style) */}
      <PastelFundingCards byFundingType={overview.byFundingType} />

      {/* 3.5 Key Program Deadlines & Rules (Updated Dec 2026) */}
      <section className="rounded-3xl border border-[#E9E7E0] bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-2 border-b border-[#F2EFE8] pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-widest text-[#0D8A72] uppercase">
              Official Program Timeline (อัปเดตล่าสุด ธ.ค. 2569)
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#14171A]">
              กำหนดการและเงื่อนไขสำคัญ โครงการโซลาร์ภาคประชาชน
            </h2>
          </div>
          <p className="text-[11px] text-slate-500">
            ผู้ใช้ไฟประเภท 1 บ้านอยู่อาศัย • ชื่อบิลตรงบัตร • 1 คน / 1 สิทธิ์ • Smart Meter ฟรี
          </p>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              date: "ถึง 31 มี.ค. 2570",
              title: "เปิดลงทะเบียนรับสิทธิ์",
              desc: "เริ่ม 27 ต.ค. 2569 ผ่านเว็บ กฟน. / กฟภ. ขนาด 3–10 kWp",
            },
            {
              date: "ภายใน 31 ก.ค. 2570",
              title: "ยื่นขอสินเชื่อธนาคาร",
              desc: "ออมสิน, ธอส., ธ.ก.ส., ธอท. ดอกเบี้ยพิเศษ 2.50% นาน 7–9 ปี",
            },
            {
              date: "ภายใน 31 ส.ค. 2570",
              title: "ยื่นคำขอเชื่อมต่อระบบ",
              desc: "ขายไฟส่วนเกินได้ 2.20 บ./หน่วย นาน 20 ปี (ไม่เกิน 5 kW AC)",
            },
            {
              date: "ภายใน 30 ก.ย. 2570",
              title: "ติดตั้งเสร็จและใช้สิทธิ์",
              desc: "เชื่อมต่อระบบสำเร็จพร้อมยื่นใบกำกับภาษีรับเงินสูงสุด 75,000 บ.",
            },
          ].map((item) => (
            <div
              key={item.date}
              className="rounded-2xl border border-[#EFECE4] bg-[#FAF9F5] p-4"
            >
              <span className="inline-block rounded-full bg-[#C6F1E7] px-2.5 py-0.5 text-[11px] font-bold text-[#0E6B58]">
                {item.date}
              </span>
              <h3 className="mt-2.5 text-xs font-bold text-[#14171A]">
                {item.title}
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Top Vendor Split Showcase (Images 3 & 10 style) */}
      <TopVendorShowcase vendors={topVendors} />

      {/* 5. Stats Growth Curve Banner (Image 8 style) + Detailed Charts */}
      <section className="space-y-4">
        <StatsCurveBanner
          totalVendors={overview.totalVendors}
          totalSubmissions={overview.totalSubmissions}
          avgQuotedPrice={overview.avgQuotedPrice}
        />
        <DashboardCharts data={overview} />
      </section>

      {/* 6. FAQ Section (AEO & GEO) */}
      <FaqSection />

      {/* 7. Bottom CTA Banner (Image 9 style) */}
      <section className="py-6 text-center">
        <h2 className="text-3xl font-bold tracking-tight text-[#14171A] sm:text-4xl">
          ช่วยกันแชร์ราคาจริงให้คนไทยด้วยกัน
        </h2>
        <p className="mx-auto mt-3 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
          ไม่ต้องแนบสลิปหรือเอกสารส่วนตัว ใช้เวลาไม่ถึง 1 นาที
          เพื่อช่วยให้เพื่อนบ้านตัดสินใจเลือกผู้รับเหมาได้คุ้มค่าที่สุด
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/submit"
            className="inline-flex items-center gap-2 rounded-full bg-[#0D8A72] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A735F]"
          >
            แชร์ข้อมูลของฉัน
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/vendors"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E2DFD5] bg-white px-5 py-2.5 text-xs font-semibold text-[#14171A] hover:bg-slate-50"
          >
            ค้นหาผู้รับเหมา →
          </Link>
        </div>
      </section>
    </div>
  );
}
