"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Building2, MapPin, Zap } from "lucide-react";
import { THAI_PROVINCES } from "@/lib/provinces";

const QUICK_TABS = [
  { id: "", label: "ทั้งหมด 1,713 ราย" },
  { id: "MEA", label: "กฟน. (MEA)" },
  { id: "PEA", label: "กฟภ. (PEA)" },
];

export function HeroSearchDock() {
  const router = useRouter();
  const [utility, setUtility] = useState("");
  const [province, setProvince] = useState("");
  const [search, setSearch] = useState("");

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const qs = new URLSearchParams();
    if (utility) qs.set("utility", utility);
    if (province) qs.set("province", province);
    if (search.trim()) qs.set("search", search.trim());
    router.push(`/vendors${qs.toString() ? `?${qs.toString()}` : ""}`);
  }

  return (
    <form
      onSubmit={handleSearch}
      className="mx-auto mt-8 max-w-4xl rounded-3xl border border-[#EAE7DE] bg-[#F3F2EC] p-4 sm:p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-medium text-slate-500">
            เขตการไฟฟ้า
          </span>
          {QUICK_TABS.map((tab) => (
            <button
              key={tab.id || "all"}
              type="button"
              onClick={() => setUtility(tab.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                utility === tab.id
                  ? "bg-white text-[#14171A] shadow-xs ring-1 ring-[#E2DFD5]"
                  : "text-slate-600 hover:bg-white/60"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {(utility || province || search) && (
          <button
            type="button"
            onClick={() => {
              setUtility("");
              setProvince("");
              setSearch("");
            }}
            className="text-[11px] font-medium text-slate-500 hover:text-[#14171A]"
          >
            ล้างตัวกรอง
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#E9E7E0] bg-white px-4 py-3">
          <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <Building2 className="h-3.5 w-3.5" />
            ชื่อผู้รับเหมา / เลขทะเบียน
          </label>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="เช่น เอ็มอีเอ หรือ 00665"
            className="mt-1 w-full text-sm font-medium text-[#14171A] placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        <div className="rounded-2xl border border-[#E9E7E0] bg-white px-4 py-3">
          <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <MapPin className="h-3.5 w-3.5" />
            จังหวัดที่ติดตั้ง
          </label>
          <select
            value={province}
            onChange={(e) => setProvince(e.target.value)}
            className="mt-1 w-full bg-transparent text-sm font-medium text-[#14171A] focus:outline-none"
          >
            <option value="">ทุกจังหวัด (77 จังหวัด)</option>
            {THAI_PROVINCES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-2xl border border-[#E9E7E0] bg-white px-4 py-3">
          <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
            <Zap className="h-3.5 w-3.5" />
            ระบบที่รับสิทธิ์
          </label>
          <select
            value={utility}
            onChange={(e) => setUtility(e.target.value)}
            className="mt-1 w-full bg-transparent text-sm font-medium text-[#14171A] focus:outline-none"
          >
            <option value="">ทั้ง กฟน. (MEA) และ กฟภ. (PEA)</option>
            <option value="MEA">กฟน. (MEA) — กทม./นนทบุรี/สมุทรปราการ</option>
            <option value="PEA">กฟภ. (PEA) — 74 จังหวัดภูมิภาค</option>
          </select>
        </div>
      </div>

      <div className="mt-3 flex justify-end">
        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-full bg-[#0D8A72] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A735F]"
        >
          ค้นหาผู้รับเหมา
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </form>
  );
}
