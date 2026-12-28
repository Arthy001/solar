"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { API_URL } from "@/lib/api";
import {
  FUNDING_SHORT_LABELS,
  STAGE_LABELS,
  SYSTEM_TYPE_LABELS,
  formatBaht,
} from "@/lib/constants";

interface VendorDetailResponse {
  vendor: {
    id: string;
    vendorCode: string;
    rawCode: string;
    utility: "MEA" | "PEA";
    nameTh: string;
    taxId: string | null;
    province: string | null;
    address: string | null;
    provinces: string[];
    phone: string | null;
    email: string | null;
    contactName: string | null;
    installSizes: string[];
    selectionCount: number | null;
  };
  siblingVendor: {
    id: string;
    vendorCode: string;
    rawCode: string;
    utility: "MEA" | "PEA";
    nameTh: string;
  } | null;
  stats: {
    totalSubmissions: number;
    avgQuotedPrice: number | null;
    avgExtraSiteCost: number | null;
    avgDocDays: number | null;
    avgRatingDocument: number | null;
    avgRatingInstall: number | null;
    avgRatingAfterSales: number | null;
    fundingBreakdown: Record<string, number>;
  };
  reviews: {
    id: string;
    authorName: string;
    province: string;
    systemType: string | null;
    solarSizeKwp: number | null;
    fundingType: string | null;
    quotedPrice: number | null;
    extraSiteCost: number | null;
    currentStage: string;
    ratingDocument: number | null;
    ratingInstall: number | null;
    ratingAfterSales: number | null;
    reviewComment: string | null;
    createdAt: string;
  }[];
}

export default function VendorDetailPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<VendorDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});

  const loadDetail = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/vendors/${params.id}`);
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  async function handleReport(submissionId: string) {
    const res = await fetch(`${API_URL}/api/submissions/${submissionId}/report`, {
      method: "POST",
    });
    if (res.ok) {
      setReportedIds((prev) => ({ ...prev, [submissionId]: true }));
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl p-8 text-xs text-slate-500">
        กำลังโหลดข้อมูลผู้รับเหมา...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-6xl p-8">
        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-8 text-center text-sm">
          ไม่พบข้อมูลผู้รับเหมา
        </div>
      </div>
    );
  }

  const { vendor, siblingVendor, stats, reviews } = data;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <Link href="/vendors" className="font-medium text-slate-500 hover:text-[#14171A]">
          ← กลับหน้ารายชื่อผู้รับเหมา
        </Link>
        <Link
          href={`/submit?vendorId=${vendor.id}&utility=${vendor.utility}`}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0D8A72] px-4 py-2 font-semibold text-white hover:bg-[#0A735F]"
        >
          รีวิว / แชร์ราคาผู้รับเหมารายนี้
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <section className="rounded-3xl border border-[#E9E7E0] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              vendor.utility === "MEA"
                ? "bg-orange-50 text-orange-700"
                : "bg-violet-50 text-violet-700"
            }`}
          >
            {vendor.utility === "MEA" ? "กฟน. (MEA)" : "กฟภ. (PEA)"} เลขทะเบียน{" "}
            {vendor.rawCode}
          </span>
          {vendor.taxId && (
            <span className="text-xs tabular-nums text-slate-500">
              เลขนิติบุคคล: {vendor.taxId}
            </span>
          )}
        </div>

        <h1 className="mt-3 text-2xl font-bold text-[#14171A]">{vendor.nameTh}</h1>

        {siblingVendor && (
          <div className="mt-3">
            <Link
              href={`/vendors/${siblingVendor.vendorCode}`}
              className="inline-flex items-center rounded-full border border-[#E2DFD5] bg-[#FAF9F5] px-3.5 py-1.5 text-xs font-medium text-[#14171A] hover:border-[#0D8A72]"
            >
              ผู้รับเหมารายนี้ขึ้นทะเบียนในเขต{" "}
              {siblingVendor.utility === "MEA" ? "กฟน. (MEA)" : "กฟภ. (PEA)"} ด้วย (#
              {siblingVendor.rawCode}) →
            </Link>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#F2EFE8] pt-5 text-xs text-slate-600 sm:grid-cols-2">
          <div className="space-y-1.5">
            <p>
              <span className="font-semibold text-[#14171A]">ที่อยู่:</span>{" "}
              {vendor.address || "ไม่ระบุ"}
            </p>
            <p>
              <span className="font-semibold text-[#14171A]">จังหวัดที่ตั้ง:</span>{" "}
              {vendor.province || "ไม่ระบุ"}
            </p>
            {vendor.contactName && (
              <p>
                <span className="font-semibold text-[#14171A]">ผู้ติดต่อ:</span>{" "}
                {vendor.contactName}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <p>
              <span className="font-semibold text-[#14171A]">โทร:</span>{" "}
              {vendor.phone || "—"}
            </p>
            <p>
              <span className="font-semibold text-[#14171A]">อีเมล:</span>{" "}
              {vendor.email || "—"}
            </p>
            {vendor.installSizes.length > 0 && (
              <p>
                <span className="font-semibold text-[#14171A]">ขนาดที่รับ:</span>{" "}
                {vendor.installSizes.join(", ")}
              </p>
            )}
          </div>
        </div>

        {vendor.provinces.length > 1 && (
          <div className="mt-5 border-t border-[#F2EFE8] pt-4">
            <p className="text-xs font-semibold text-[#14171A]">
              พื้นที่ให้บริการ ({vendor.provinces.length} จังหวัด):
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {vendor.provinces.join(" • ")}
            </p>
          </div>
        )}
      </section>

      <section className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E9E7E0] bg-[#EEF6FB] p-4">
          <p className="text-xs text-slate-600">จำนวนเคสในระบบ</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#14171A]">
            {stats.totalSubmissions}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E9E7E0] bg-[#FDF6DF] p-4">
          <p className="text-xs text-slate-600">ราคาใบเสนอราคาเฉลี่ย</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#14171A]">
            {formatBaht(stats.avgQuotedPrice)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E9E7E0] bg-[#FDF0F3] p-4">
          <p className="text-xs text-slate-600">ค่าใช้จ่ายหน้างานเพิ่มเฉลี่ย</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#14171A]">
            {formatBaht(stats.avgExtraSiteCost)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E9E7E0] bg-[#EAF8F2] p-4">
          <p className="text-xs text-slate-600">คะแนนงานติดตั้งเฉลี่ย</p>
          <p className="mt-1 text-2xl font-bold tabular-nums text-[#0D8A72]">
            {stats.avgRatingInstall ? `${stats.avgRatingInstall} / 5` : "—"}
          </p>
        </div>
      </section>

      <section className="rounded-3xl border border-[#E9E7E0] bg-white">
        <div className="border-b border-[#F2EFE8] px-6 py-4">
          <h2 className="text-sm font-bold text-[#14171A]">
            ข้อมูลราคาและรีวิวจากผู้ใช้งานจริง ({reviews.length})
          </h2>
        </div>

        {reviews.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500">
            ยังไม่มีผู้ใช้งานกรอกข้อมูลสำหรับผู้รับเหมารายนี้
          </div>
        ) : (
          <div className="divide-y divide-[#F2EFE8]">
            {reviews.map((r) => (
              <div key={r.id} className="space-y-2.5 p-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#14171A]">
                      {r.authorName}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-600">{r.province}</span>
                    {r.fundingType && (
                      <span className="rounded-full bg-[#F3F2EC] px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        {FUNDING_SHORT_LABELS[r.fundingType] || r.fundingType}
                      </span>
                    )}
                    <span className="rounded-full bg-[#EAF8F2] px-2.5 py-0.5 text-[10px] font-semibold text-[#0D8A72]">
                      {STAGE_LABELS[r.currentStage] || r.currentStage}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(reportedIds[r.id])}
                    onClick={() => handleReport(r.id)}
                    className="text-[11px] text-slate-400 hover:text-rose-600 disabled:text-[#0D8A72]"
                  >
                    {reportedIds[r.id] ? "แจ้งรายงานแล้ว" : "แจ้งข้อมูลผิดปกติ"}
                  </button>
                </div>

                <div className="flex flex-wrap gap-4 tabular-nums text-slate-600">
                  {r.solarSizeKwp && <span>ขนาด: {r.solarSizeKwp} kWp</span>}
                  {r.systemType && (
                    <span>ระบบ: {SYSTEM_TYPE_LABELS[r.systemType] || r.systemType}</span>
                  )}
                  {r.quotedPrice && (
                    <span>ราคา: {formatBaht(r.quotedPrice)}</span>
                  )}
                  {r.extraSiteCost ? (
                    <span>ค่าหน้างานเพิ่ม: {formatBaht(r.extraSiteCost)}</span>
                  ) : null}
                </div>

                {r.reviewComment && (
                  <p className="rounded-xl bg-[#FAF9F5] p-3 text-slate-700">
                    {r.reviewComment}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
