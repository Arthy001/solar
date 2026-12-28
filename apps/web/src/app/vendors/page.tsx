"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { API_URL } from "@/lib/api";
import { THAI_PROVINCES } from "@/lib/provinces";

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
}

function VendorsDirectoryContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [utility, setUtility] = useState(searchParams.get("utility") ?? "");
  const [province, setProvince] = useState(searchParams.get("province") ?? "");
  const [search, setSearch] = useState(searchParams.get("search") ?? "");
  const [page, setPage] = useState(Number(searchParams.get("page") ?? 1));

  const [items, setItems] = useState<VendorItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchVendors = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (utility) qs.set("utility", utility);
      if (province) qs.set("province", province);
      if (search.trim()) qs.set("search", search.trim());
      qs.set("page", String(page));
      qs.set("limit", "18");

      const res = await fetch(`${API_URL}/api/vendors?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [utility, province, search, page]);

  useEffect(() => {
    fetchVendors();
  }, [fetchVendors]);

  function handleFilterSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    const qs = new URLSearchParams();
    if (utility) qs.set("utility", utility);
    if (province) qs.set("province", province);
    if (search.trim()) qs.set("search", search.trim());
    router.replace(`/vendors${qs.toString() ? `?${qs.toString()}` : ""}`);
  }

  return (
    <div className="space-y-5">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-slate-900">
          รายชื่อผู้รับเหมาที่ขึ้นทะเบียน ({total.toLocaleString("th-TH")} ราย)
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          ค้นหาจากชื่อบริษัท, เลขทะเบียนผู้ให้บริการ (เช่น 00665), หรือเลขนิติบุคคล 13 หลัก
        </p>
      </div>

      <form
        onSubmit={handleFilterSubmit}
        className="grid grid-cols-1 gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-12"
      >
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute top-2.5 left-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="ค้นหาชื่อบริษัท / เลขทะเบียน / Tax ID..."
            className="w-full rounded-md border border-slate-200 py-1.5 pr-3 pl-8 text-xs focus:border-amber-500 focus:outline-none"
          />
        </div>

        <select
          value={utility}
          onChange={(e) => {
            setUtility(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-500 focus:outline-none sm:col-span-2"
        >
          <option value="">ทุกการไฟฟ้า</option>
          <option value="MEA">MEA (กฟน.)</option>
          <option value="PEA">PEA (กฟภ.)</option>
        </select>

        <select
          value={province}
          onChange={(e) => {
            setProvince(e.target.value);
            setPage(1);
          }}
          className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs focus:border-amber-500 focus:outline-none sm:col-span-3"
        >
          <option value="">ทุกจังหวัด (77 จังหวัด)</option>
          {THAI_PROVINCES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 sm:col-span-2"
        >
          ค้นหา
        </button>
      </form>

      {loading ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 animate-pulse rounded-lg border border-slate-200 bg-white p-4"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          ไม่พบผู้รับเหมาที่ตรงกับเงื่อนไขการค้นหา
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {items.map((v) => (
            <Link
              key={v.id}
              href={`/vendors/${v.vendorCode}`}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-4 transition-colors hover:border-amber-500"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      v.utility === "MEA"
                        ? "bg-orange-50 text-orange-700"
                        : "bg-violet-50 text-violet-700"
                    }`}
                  >
                    {v.utility === "MEA" ? "กฟน. MEA" : "กฟภ. PEA"} #{v.rawCode}
                  </span>
                  <span className="text-[11px] tabular-nums text-slate-500">
                    รีวิว {v.submissionCount} เคส
                  </span>
                </div>

                <h2 className="mt-2 line-clamp-2 text-sm font-semibold text-slate-900">
                  {v.nameTh}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  ที่ตั้ง: {v.province || "ไม่ระบุ"}
                </p>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                {v.utility === "MEA" ? (
                  <span>
                    ขนาดรับติดตั้ง:{" "}
                    {v.installSizes.length > 0
                      ? v.installSizes.join(", ")
                      : "ไม่ระบุ"}
                  </span>
                ) : (
                  <span>ให้บริการ {v.provinces.length} จังหวัด</span>
                )}
                {v.selectionCount !== null && (
                  <span className="tabular-nums text-slate-400">
                    อ้างอิง PEA: {v.selectionCount}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-xs">
          <span className="tabular-nums text-slate-500">
            หน้า {page} จาก {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
            >
              ก่อนหน้า
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded border border-slate-200 bg-white px-3 py-1.5 font-medium text-slate-700 disabled:opacity-40"
            >
              ถัดไป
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
        <div className="p-6 text-xs text-slate-500">กำลังโหลดรายชื่อผู้รับเหมา...</div>
      }
    >
      <VendorsDirectoryContent />
    </Suspense>
  );
}
