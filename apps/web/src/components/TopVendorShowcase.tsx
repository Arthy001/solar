"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, CheckCircle2, Star } from "lucide-react";
import { formatBaht } from "@/lib/constants";

export interface TopVendorItem {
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

export function TopVendorShowcase({ vendors }: { vendors: TopVendorItem[] }) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (vendors.length === 0) {
    return (
      <section className="rounded-3xl border border-[#E9E7E0] bg-white p-8 text-center text-xs text-slate-500">
        ยังไม่มีผู้รับเหมาที่ถูกเลือกในระบบสำรวจ —{" "}
        <Link href="/submit" className="font-semibold text-[#0D8A72] underline">
          เริ่มกรอกข้อมูลแรก
        </Link>
      </section>
    );
  }

  const featured = vendors[selectedIndex] ?? vendors[0];

  return (
    <section className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
            Top Rated &amp; Most Reported
          </p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#14171A] sm:text-3xl">
            ผู้รับเหมาที่มีข้อมูลจริง{" "}
            <span className="mint-highlight">มากที่สุดในระบบ</span>
          </h2>
        </div>
        <Link
          href="/vendors"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D8A72] hover:underline"
        >
          ดูทั้งหมด 1,713 ราย
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Pill selector for featured vendors (like Image 3 city tabs) */}
      <div className="flex flex-wrap gap-1.5">
        {vendors.slice(0, 6).map((v, idx) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setSelectedIndex(idx)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              idx === selectedIndex
                ? "bg-[#0D8A72] text-white"
                : "border border-[#E9E7E0] bg-white text-slate-600 hover:text-[#14171A]"
            }`}
          >
            {v.utility} #{v.rawCode}
          </button>
        ))}
      </div>

      {/* Split Card matching Images 3 & 10 */}
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-[#E9E7E0] bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-between bg-[#0E6B58] p-6 text-white lg:col-span-5 lg:p-8">
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold">
                {featured.utility === "MEA" ? "กฟน. (MEA)" : "กฟภ. (PEA)"} #{featured.rawCode}
              </span>
              {featured.avgRating && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
                  <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                  {featured.avgRating} / 5
                </span>
              )}
            </div>

            <h3 className="mt-5 text-xl font-bold leading-snug">
              {featured.nameTh}
            </h3>
            <p className="mt-1 text-xs text-emerald-100/80">
              ที่ตั้ง: {featured.province || "ประเทศไทย"}
            </p>
          </div>

          <div className="mt-8 space-y-2">
            {featured.hasNoAdvanceCase && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                มีเคสไม่ต้องสำรองจ่าย 75,000.-
              </div>
            )}
            {featured.hasVendorAdvanceCase && (
              <div className="ml-1 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium">
                <CheckCircle2 className="h-3.5 w-3.5 text-sky-300" />
                มีเคสผู้รับเหมาสำรองให้ก่อน
              </div>
            )}

            <div className="pt-3">
              <Link
                href={`/vendors/${featured.vendorCode}`}
                className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#0E6B58] transition-colors hover:bg-emerald-50"
              >
                ดูรายละเอียดและรีวิวทั้งหมด
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between p-6 lg:col-span-7 lg:p-8">
          <div className="grid grid-cols-2 divide-y divide-[#F0EDE6] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-3 sm:pr-4">
              <p className="text-[11px] text-slate-400">จำนวนเคสสำรวจ</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#14171A]">
                {featured.submissionCount}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">รีวิวจากผู้ติดจริง</p>
            </div>

            <div className="p-3 sm:px-4">
              <p className="text-[11px] text-slate-400">ราคาเฉลี่ยสุทธิ</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#14171A]">
                {formatBaht(featured.avgQuotedPrice)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">กรองค่าผิดปกติแล้ว</p>
            </div>

            <div className="p-3 sm:pl-4">
              <p className="text-[11px] text-slate-400">คะแนนเฉลี่ย</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#0D8A72]">
                {featured.avgRating ? `${featured.avgRating}/5` : "—"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">เอกสาร • ติดตั้ง • บริการ</p>
            </div>
          </div>

          <div className="mt-6 border-t border-[#F0EDE6] pt-4">
            <p className="mb-2 text-[11px] font-semibold text-slate-400">
              รายชื่อผู้รับเหมาแนะนำอื่น ๆ
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {vendors.slice(0, 4).map((v) => (
                <Link
                  key={v.id}
                  href={`/vendors/${v.vendorCode}`}
                  className="flex items-center justify-between rounded-xl border border-[#EFECE4] bg-[#FAF9F5] px-3 py-2 text-xs hover:border-[#0D8A72]"
                >
                  <span className="truncate font-medium text-[#14171A]">
                    {v.nameTh}
                  </span>
                  <span className="ml-2 shrink-0 tabular-nums text-[11px] text-slate-500">
                    {v.submissionCount} เคส
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
