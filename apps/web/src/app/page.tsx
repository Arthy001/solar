import Link from "next/link";
import { API_URL } from "@/lib/api";
import { formatBaht } from "@/lib/constants";
import { DashboardCharts } from "@/components/DashboardCharts";
import { ThailandMap, type ProvinceStat } from "@/components/ThailandMap";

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
}

interface TopVendor {
  id: string;
  vendorCode: string;
  rawCode: string;
  utility: "MEA" | "PEA";
  nameTh: string;
  province: string | null;
  submissionCount: number;
  avgQuotedPrice: number | null;
  avgRating: number | null;
  hasNoAdvanceCase: boolean;
  hasVendorAdvanceCase: boolean;
}

async function fetchDashboardData() {
  try {
    const [overviewRes, topRes, provRes] = await Promise.all([
      fetch(`${API_URL}/api/stats/overview`, { cache: "no-store" }),
      fetch(`${API_URL}/api/stats/top-vendors?limit=10`, { cache: "no-store" }),
      fetch(`${API_URL}/api/stats/provinces`, { cache: "no-store" }),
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
        };

    const topData: { items: TopVendor[] } = topRes.ok
      ? await topRes.json()
      : { items: [] };

    const provData: { items: ProvinceStat[] } = provRes.ok
      ? await provRes.json()
      : { items: [] };

    return {
      overview,
      topVendors: topData.items,
      provinces: provData.items,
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
      },
      topVendors: [] as TopVendor[],
      provinces: [] as ProvinceStat[],
    };
  }
}

export default async function HomePage() {
  const { overview, topVendors, provinces } = await fetchDashboardData();

  return (
    <div className="space-y-6">
      <section className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
            MEA / PEA ปี 2569–2570
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            ติดตามสถานะและราคาจริง โซลาร์ภาคประชาชน
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            รวบรวมข้อมูลแพ็กเกจ ราคาใบเสนอราคา เงื่อนไขไม่ต้องสำรองจ่าย และรีวิวผู้รับเหมาจากประชาชนจริง
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/vendors"
            className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            ค้นหาผู้รับเหมา
          </Link>
          <Link
            href="/submit"
            className="rounded-md bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
          >
            + แชร์ข้อมูลของฉัน
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">ผู้รับเหมาขึ้นทะเบียน</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
            {overview.totalVendors.toLocaleString("th-TH")}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">กฟน. 865 / กฟภ. 848</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">จำนวนข้อมูลสำรวจ</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
            {overview.totalSubmissions.toLocaleString("th-TH")}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            อนุมัติสิทธิ์แล้ว {overview.approvedCount} ราย
          </p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">ได้รับเงินสนับสนุน 75,000 แล้ว</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700">
            {overview.subsidyReceivedCount.toLocaleString("th-TH")}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">เคสที่ปิดโครงการสำเร็จ</p>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">ราคาติดตั้งเฉลี่ย (Outlier-filtered)</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">
            {formatBaht(overview.avgQuotedPrice)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">ช่วง 20,000–1,000,000 บ.</p>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <ThailandMap stats={provinces} />
        </div>
        <div className="lg:col-span-7">
          <DashboardCharts data={overview} />
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              อันดับผู้รับเหมาที่มีผู้ใช้งานแชร์ข้อมูลสูงสุด
            </h2>
            <p className="text-xs text-slate-500">
              แสดงป้ายกำกับสำหรับเจ้าที่มีเคส &quot;ไม่ต้องสำรองจ่าย&quot; หรือ &quot;ผู้รับเหมาสำรองให้ก่อน&quot;
            </p>
          </div>
          <Link
            href="/vendors"
            className="text-xs font-medium text-amber-700 hover:underline"
          >
            ดูทั้งหมด →
          </Link>
        </div>

        {topVendors.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            ยังไม่มีผู้รับเหมาที่ถูกเลือกในระบบสำรวจ —{" "}
            <Link href="/submit" className="font-medium text-amber-700 underline">
              เริ่มกรอกข้อมูลแรก
            </Link>{" "}
            หรือ{" "}
            <Link href="/vendors" className="font-medium text-slate-900 underline">
              ดูรายชื่อผู้รับเหมาทั้งหมด 1,713 ราย
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">ผู้รับเหมา</th>
                  <th className="px-4 py-2.5 font-semibold">การไฟฟ้า</th>
                  <th className="px-4 py-2.5 font-semibold">จำนวนเคส</th>
                  <th className="px-4 py-2.5 font-semibold">ราคาเฉลี่ย</th>
                  <th className="px-4 py-2.5 font-semibold">คะแนน</th>
                  <th className="px-4 py-2.5 font-semibold">เงื่อนไขเด่น</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topVendors.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/vendors/${v.vendorCode}`}
                        className="font-medium text-slate-900 hover:text-amber-700"
                      >
                        {v.nameTh}
                      </Link>
                      <span className="ml-2 text-[11px] tabular-nums text-slate-400">
                        #{v.rawCode}
                      </span>
                    </td>
                    <td className="px-4 py-2.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          v.utility === "MEA"
                            ? "bg-orange-50 text-orange-700"
                            : "bg-violet-50 text-violet-700"
                        }`}
                      >
                        {v.utility}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 tabular-nums font-medium">
                      {v.submissionCount}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {formatBaht(v.avgQuotedPrice)}
                    </td>
                    <td className="px-4 py-2.5 tabular-nums">
                      {v.avgRating ? `${v.avgRating} / 5` : "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-1">
                        {v.hasNoAdvanceCase && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                            ไม่ต้องสำรองจ่าย
                          </span>
                        )}
                        {v.hasVendorAdvanceCase && (
                          <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
                            ผู้รับเหมาสำรองให้ก่อน
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
