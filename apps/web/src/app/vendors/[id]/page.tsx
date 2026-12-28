"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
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
    return <div className="p-6 text-xs text-slate-500">กำลังโหลดข้อมูลผู้รับเหมา...</div>;
  }

  if (!data) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-6 text-center text-sm">
        ไม่พบข้อมูลผู้รับเหมา
      </div>
    );
  }

  const { vendor, siblingVendor, stats, reviews } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <Link href="/vendors" className="hover:text-slate-900">
          ← กลับหน้ารายชื่อผู้รับเหมา
        </Link>
        <Link
          href={`/submit?vendorId=${vendor.id}&utility=${vendor.utility}`}
          className="rounded-md bg-amber-600 px-3 py-1.5 font-semibold text-white hover:bg-amber-700"
        >
          + รีวิว / แชร์ราคาผู้รับเหมารายนี้
        </Link>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded px-2 py-0.5 text-xs font-semibold ${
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

        <h1 className="mt-2 text-xl font-bold text-slate-900">{vendor.nameTh}</h1>

        {siblingVendor && (
          <div className="mt-2">
            <Link
              href={`/vendors/${siblingVendor.vendorCode}`}
              className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-amber-500"
            >
              ผู้รับเหมารายนี้ขึ้นทะเบียนในเขต{" "}
              {siblingVendor.utility === "MEA" ? "กฟน. (MEA)" : "กฟภ. (PEA)"} ด้วย (#
              {siblingVendor.rawCode}) →
            </Link>
          </div>
        )}

        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 text-xs text-slate-600 sm:grid-cols-2">
          <div>
            <p>
              <span className="font-semibold text-slate-800">ที่อยู่:</span>{" "}
              {vendor.address || "ไม่ระบุ"}
            </p>
            <p className="mt-1">
              <span className="font-semibold text-slate-800">จังหวัดที่ตั้ง:</span>{" "}
              {vendor.province || "ไม่ระบุ"}
            </p>
            {vendor.contactName && (
              <p className="mt-1">
                <span className="font-semibold text-slate-800">ผู้ติดต่อ:</span>{" "}
                {vendor.contactName}
              </p>
            )}
          </div>
          <div>
            <p>
              <span className="font-semibold text-slate-800">โทร:</span>{" "}
              {vendor.phone || "—"}
            </p>
            <p className="mt-1">
              <span className="font-semibold text-slate-800">อีเมล:</span>{" "}
              {vendor.email || "—"}
            </p>
            {vendor.installSizes.length > 0 && (
              <p className="mt-1">
                <span className="font-semibold text-slate-800">ขนาดที่รับ:</span>{" "}
                {vendor.installSizes.join(", ")}
              </p>
            )}
          </div>
        </div>

        {vendor.provinces.length > 1 && (
          <div className="mt-4 border-t border-slate-100 pt-3">
            <p className="text-xs font-semibold text-slate-800">
              พื้นที่ให้บริการ ({vendor.provinces.length} จังหวัด):
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              {vendor.provinces.join(" • ")}
            </p>
          </div>
        )}
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">จำนวนเคสในระบบ</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
            {stats.totalSubmissions}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">ราคาใบเสนอราคาเฉลี่ย</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
            {formatBaht(stats.avgQuotedPrice)}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">ค่าใช้จ่ายหน้างานเพิ่มเฉลี่ย</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900">
            {formatBaht(stats.avgExtraSiteCost)}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">คะแนนงานติดตั้งเฉลี่ย</p>
          <p className="mt-1 text-xl font-bold tabular-nums text-amber-700">
            {stats.avgRatingInstall ? `${stats.avgRatingInstall} / 5` : "—"}
          </p>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">
            ข้อมูลราคาและรีวิวจากผู้ใช้งานจริง ({reviews.length})
          </h2>
        </div>

        {reviews.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            ยังไม่มีผู้ใช้งานกรอกข้อมูลสำหรับผู้รับเหมารายนี้
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {reviews.map((r) => (
              <div key={r.id} className="space-y-2 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {r.authorName}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="text-slate-600">{r.province}</span>
                    {r.fundingType && (
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                        {FUNDING_SHORT_LABELS[r.fundingType] || r.fundingType}
                      </span>
                    )}
                    <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                      {STAGE_LABELS[r.currentStage] || r.currentStage}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(reportedIds[r.id])}
                    onClick={() => handleReport(r.id)}
                    className="text-[11px] text-slate-400 hover:text-rose-600 disabled:text-emerald-600"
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
                  <p className="rounded bg-slate-50 p-2.5 text-slate-700">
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
