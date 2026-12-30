"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Search, ArrowUpRight } from "lucide-react";
import { API_URL } from "@/lib/api";
import { THAI_PROVINCES } from "@/lib/provinces";
import { SearchableSelect } from "@/components/SearchableSelect";

interface VendorItem {
  id: string;
  vendorCode: string;
  rawCode: string;
  utility: "MEA" | "PEA";
  nameTh: string;
  taxId: string | null;
  size: string | null;
  province: string | null;
  provinces: string[];
  phone: string | null;
  installSizes: string[];
  selectionCount: number | null;
  submissionCount: number;
  provinceSubmissionCount?: number;
  localityTier?: "LOCAL" | "NEARBY" | "NATIONWIDE" | null;
  isAdjacent?: boolean;
}

type ScopeMode = "smart" | "local" | "nearby";

interface ScopeCounts {
  local: number;
  nearby: number;
  all: number;
}

function VendorsDirectoryContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [utility, setUtility] = useState(searchParams.get("utility") ?? "");
  const [province, setProvince] = useState(searchParams.get("province") ?? "");
  const [scope, setScope] = useState<ScopeMode>(
    searchParams.get("scope") === "local" || searchParams.get("scope") === "nearby"
      ? (searchParams.get("scope") as ScopeMode)
      : "smart"
  );
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [page, setPage] = useState(Number(searchParams.get("page") ?? 1));

  const [items, setItems] = useState<VendorItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [scopeCounts, setScopeCounts] = useState<ScopeCounts | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchVendors = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (utility) qs.set("utility", utility);
      if (province) {
        qs.set("province", province);
        qs.set("scope", scope);
      }
      if (search.trim()) qs.set("search", search.trim());
      qs.set("page", String(page));
      qs.set("limit", "18");

      const res = await fetch(`${API_URL}/api/vendors?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
        setScopeCounts(data.scopeCounts ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [utility, province, scope, search, page]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  function handleFilterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    const qs = new URLSearchParams();
    if (utility) qs.set("utility", utility);
    if (province) {
      qs.set("province", province);
      if (scope !== "smart") qs.set("scope", scope);
    }
    if (search.trim()) qs.set("search", search.trim());
    router.replace(`/vendors${qs.toString() ? `?${qs.toString()}` : ""}`);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-[#E9E7E0] pb-5">
        <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
          Registered Directory
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#14171A] sm:text-3xl">
          รายชื่อผู้รับเหมา{" "}
          <span className="mint-highlight tabular-nums">
            {total.toLocaleString("th-TH")} ราย
          </span>
        </h1>
        <p className="mt-1.5 text-xs text-slate-500">
          ค้นหาจากชื่อบริษัท, เลขทะเบียนผู้ให้บริการ (เช่น 00665), หรือเลขนิติบุคคล 13 หลัก
        </p>
      </div>

      <form
        onSubmit={handleFilterSubmit}
        className="grid grid-cols-1 gap-2.5 rounded-3xl border border-[#EAE7DE] bg-[#F3F2EC] p-3.5 sm:grid-cols-12"
      >
        <div className="relative rounded-2xl border border-[#E9E7E0] bg-white sm:col-span-5">
          <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="ค้นหาชื่อบริษัท / เลขทะเบียน / Tax ID..."
            className="w-full rounded-2xl bg-transparent py-2.5 pr-3 pl-9 text-xs font-medium text-[#14171A] focus:outline-none"
          />
        </div>

        <select
          value={utility}
          onChange={(e) => {
            setUtility(e.target.value);
            setPage(1);
          }}
          className="rounded-2xl border border-[#E9E7E0] bg-white px-3.5 py-2.5 text-xs font-medium text-[#14171A] focus:outline-none sm:col-span-2"
        >
          <option value="">ทุกการไฟฟ้า</option>
          <option value="MEA">MEA (กฟน.)</option>
          <option value="PEA">PEA (กฟภ.)</option>
        </select>

        <div className="rounded-2xl border border-[#E9E7E0] bg-white px-3.5 py-2.5 text-xs font-medium text-[#14171A] sm:col-span-3">
          <SearchableSelect
            value={province}
            onChange={(val) => {
              setProvince(val);
              setScope("smart");
              setPage(1);
            }}
            options={THAI_PROVINCES.map((p) => ({ value: p, label: p }))}
            emptyLabel="ทุกจังหวัด (77 จังหวัด)"
            searchPlaceholder="พิมพ์ชื่อจังหวัด..."
          />
        </div>

        <button
          type="submit"
          className="rounded-full bg-[#0D8A72] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A735F] sm:col-span-2"
        >
          ค้นหา
        </button>
      </form>

      {province && scopeCounts && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E9E7E0] bg-white px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-semibold text-slate-500">
              ขอบเขตพื้นที่ ({province}):
            </span>
            {(
              [
                {
                  key: "smart",
                  label: `เรียงตามความใกล้เคียง (${scopeCounts.all})`,
                },
                {
                  key: "local",
                  label: `ตั้งในจังหวัดนี้ (${scopeCounts.local})`,
                },
                {
                  key: "nearby",
                  label: `ในจังหวัด + ใกล้เคียง (${scopeCounts.nearby})`,
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => {
                  setScope(opt.key);
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1.5 font-semibold transition-colors ${
                  scope === opt.key
                    ? "bg-[#14171A] text-white"
                    : "border border-[#E2DFD5] bg-[#FAF9F5] text-slate-700 hover:border-[#0D8A72]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          {scope === "smart" && (
            <span className="text-[11px] text-slate-500">
              เรียง: ในจังหวัด → จังหวัดใกล้เคียง → รับงานทั่วประเทศ
            </span>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-40 animate-pulse rounded-2xl border border-[#E9E7E0] bg-white p-5"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-10 text-center text-xs text-slate-500">
          ไม่พบผู้รับเหมาที่ตรงกับเงื่อนไขการค้นหา
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((v) => (
            <Link
              key={v.id}
              href={`/vendors/${v.vendorCode}`}
              className="group flex flex-col justify-between rounded-2xl border border-[#E9E7E0] bg-white p-5 transition-colors hover:border-[#0D8A72]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      v.utility === "MEA"
                        ? "bg-orange-50 text-orange-700"
                        : "bg-violet-50 text-violet-700"
                    }`}
                  >
                    {v.utility === "MEA" ? "กฟน. MEA" : "กฟภ. PEA"} #{v.rawCode}
                  </span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#E9E7E0] text-slate-400 transition-colors group-hover:border-[#0D8A72] group-hover:text-[#0D8A72]">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>

                <h2 className="mt-3 line-clamp-2 text-sm font-bold text-[#14171A]">
                  {v.nameTh}
                </h2>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="text-slate-600">
                    สำนักงาน: <strong className="text-[#14171A]">{v.province || "ไม่ระบุ"}</strong>
                  </span>
                  {province && v.localityTier === "LOCAL" && (
                    <span className="rounded-full bg-[#EAF8F2] px-2 py-0.5 text-[10px] font-semibold text-[#0D8A72]">
                      สำนักงานในพื้นที่
                    </span>
                  )}
                  {province && v.localityTier === "NEARBY" && (
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                      {v.isAdjacent ? "จังหวัดติดกัน" : "ภูมิภาคเดียวกัน"}
                    </span>
                  )}
                  {province && v.localityTier === "NATIONWIDE" && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      รับงานข้ามภาค
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F2EFE8] pt-3 text-[11px] text-slate-500">
                <div className="flex flex-wrap items-center gap-2">
                  {v.utility === "MEA" ? (
                    <span>
                      ขนาด:{" "}
                      {v.installSizes.length > 0
                        ? v.installSizes.join(", ")
                        : "ไม่ระบุ"}
                    </span>
                  ) : (
                    <span>รับงาน {v.provinces.length} จังหวัด</span>
                  )}
                  {province && (v.provinceSubmissionCount ?? 0) > 0 && (
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                      เคยติดใน{province} {v.provinceSubmissionCount} เคส
                    </span>
                  )}
                </div>
                <span className="rounded-full bg-[#FAF9F5] px-2 py-0.5 font-medium tabular-nums text-[#14171A]">
                  {v.submissionCount} รีวิว
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-[#E9E7E0] pt-5 text-xs">
          <span className="tabular-nums text-slate-500">
            หน้า {page} จาก {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-full border border-[#E2DFD5] bg-white px-4 py-1.5 font-medium text-slate-700 disabled:opacity-40"
            >
              ← ก่อนหน้า
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-full border border-[#E2DFD5] bg-white px-4 py-1.5 font-medium text-slate-700 disabled:opacity-40"
            >
              ถัดไป →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VendorsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl p-8 text-xs text-slate-500">
          กำลังโหลดรายชื่อผู้รับเหมา...
        </div>
      }
    >
      <VendorsDirectoryContent />
    </Suspense>
  );
}
