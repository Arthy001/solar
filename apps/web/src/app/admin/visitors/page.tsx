"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bot,
  Globe,
  RefreshCw,
  ShieldAlert,
  Users,
  Search,
} from "lucide-react";
import { API_URL } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import type { VisitorStats } from "@/components/VisitorLivePill";

interface VisitorLogItem {
  id: string;
  dateKey: string;
  ip: string;
  country: string | null;
  source: string;
  referrer: string | null;
  path: string | null;
  userAgent: string | null;
  isBot: boolean;
  botName: string | null;
  createdAt: string;
}

interface AdminVisitorLogsResponse {
  items: VisitorLogItem[];
  bySource: { source: string; count: number }[];
  byCountry: { country: string | null; count: number }[];
  byBot: { botName: string; count: number }[];
}

export default function AdminVisitorsPage() {
  const { data: session, isPending } = authClient.useSession();

  const [summary, setSummary] = useState<VisitorStats | null>(null);
  const [data, setData] = useState<AdminVisitorLogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  const [tab, setTab] = useState<"all" | "human" | "bot">("all");
  const [search, setSearch] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    setForbidden(false);
    try {
      const [sumRes, logRes] = await Promise.all([
        fetch(`${API_URL}/api/stats/visitors`, { cache: "no-store" }),
        fetch(`${API_URL}/api/admin/visitors/logs?limit=150`, {
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      if (sumRes.ok) {
        setSummary(await sumRes.json());
      }

      if (logRes.status === 401 || logRes.status === 403) {
        setForbidden(true);
        setData(null);
        return;
      }

      if (!logRes.ok) {
        setErrorMsg("ไม่สามารถโหลดข้อมูลผู้เข้าชมได้");
        return;
      }

      setData(await logRes.json());
    } catch {
      setErrorMsg("เกิดข้อผิดพลาดในการเชื่อมต่อ API");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isPending && session?.user) {
      loadData();
    } else if (!isPending && !session?.user) {
      setLoading(false);
    }
  }, [isPending, session, loadData]);

  const filteredLogs = useMemo(() => {
    if (!data?.items) return [];
    const q = search.trim().toLowerCase();
    return data.items.filter((item) => {
      if (tab === "human" && item.isBot) return false;
      if (tab === "bot" && !item.isBot) return false;
      if (!q) return true;
      return (
        item.ip.toLowerCase().includes(q) ||
        item.source.toLowerCase().includes(q) ||
        (item.country ?? "").toLowerCase().includes(q) ||
        (item.path ?? "").toLowerCase().includes(q) ||
        (item.botName ?? "").toLowerCase().includes(q)
      );
    });
  }, [data, tab, search]);

  if (isPending || (loading && !data && !forbidden && !errorMsg)) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-xs text-slate-500">
        กำลังตรวจสอบสิทธิ์และโหลดข้อมูลผู้เข้าชม...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#E9E7E0] bg-white p-8">
          <ShieldAlert className="mx-auto h-10 w-10 text-amber-500" />
          <h1 className="mt-4 text-lg font-bold text-[#14171A]">
            กรุณาเข้าสู่ระบบ (Admin)
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            หน้านี้สงวนสิทธิ์เฉพาะผู้ดูแลระบบสำหรับตรวจสอบสถิติผู้เข้าชมและ Bot SEO
          </p>
          <Link
            href="/login"
            className="mt-6 inline-flex rounded-full bg-[#0D8A72] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#0A735F]"
          >
            เข้าสู่ระบบ
          </Link>
        </div>
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="rounded-3xl border border-[#E9E7E0] bg-white p-8">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
          <h1 className="mt-4 text-lg font-bold text-[#14171A]">
            เฉพาะผู้ดูแลระบบ (Admin) เท่านั้น
          </h1>
          <p className="mt-2 text-xs text-slate-500">
            บัญชี {session.user.email} ไม่มีสิทธิ์เข้าถึงข้อมูล Log ผู้เข้าชม
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex rounded-full border border-[#E2DFD5] bg-[#FAF9F5] px-6 py-2.5 text-xs font-semibold text-[#14171A] hover:border-[#0D8A72]"
          >
            กลับหน้าหลัก
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E9E7E0] pb-5">
        <div>
          <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
            Admin Analytics
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#14171A]">
            สถิติผู้เข้าชมและ Bot SEO
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            ตรวจสอบ IP, ประเทศ, แหล่งที่มา (Facebook / LINE / Google) และ Bot ที่เข้ามาเก็บข้อมูล
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-full border border-[#E2DFD5] bg-white px-4 py-2 text-xs font-semibold text-[#14171A] hover:border-[#0D8A72] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          รีเฟรชข้อมูล
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">คนจริงวันนี้ (ไม่ซ้ำ)</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#0D8A72]">
            {(summary?.todayUniqueHumans ?? 0).toLocaleString("th-TH")} คน
          </p>
          <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
            เปิดดู {summary?.todayHumanViews ?? 0} ครั้ง
          </p>
        </div>

        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">คนจริงสะสม</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-[#14171A]">
            {(summary?.totalHumanViews ?? 0).toLocaleString("th-TH")} ครั้ง
          </p>
          <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
            นับรายวันรวม {summary?.totalUniqueHumans ?? 0} คน
          </p>
        </div>

        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Bot SEO วันนี้</p>
          <p className="mt-1.5 text-2xl font-bold tabular-nums text-amber-600">
            {(summary?.todayBots ?? 0).toLocaleString("th-TH")} ครั้ง
          </p>
          <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
            สะสม {summary?.totalBots ?? 0} ครั้ง
          </p>
        </div>

        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">แหล่งที่มาอันดับ 1</p>
          <p className="mt-1.5 truncate text-xl font-bold text-[#14171A]">
            {data?.bySource?.[0]?.source ?? "—"}
          </p>
          <p className="mt-1 text-[11px] text-slate-400 tabular-nums">
            {data?.bySource?.[0] ? `${data.bySource[0].count} ครั้ง` : "ยังไม่มีข้อมูล"}
          </p>
        </div>
      </div>

      {/* 3 Breakdown Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#14171A]">
            <Users className="h-4 w-4 text-[#0D8A72]" />
            <span>แหล่งที่มา (คนจริง)</span>
          </div>
          {data?.bySource?.length ? (
            <div className="space-y-2 text-xs">
              {data.bySource.map((row) => (
                <div key={row.source} className="flex items-center justify-between">
                  <span className="text-slate-700">{row.source}</span>
                  <span className="font-semibold tabular-nums text-[#14171A]">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">ยังไม่มีข้อมูล</p>
          )}
        </div>

        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#14171A]">
            <Globe className="h-4 w-4 text-sky-600" />
            <span>ประเทศ (Cloudflare)</span>
          </div>
          {data?.byCountry?.length ? (
            <div className="space-y-2 text-xs">
              {data.byCountry.map((row) => (
                <div
                  key={row.country ?? "unknown"}
                  className="flex items-center justify-between"
                >
                  <span className="text-slate-700">{row.country || "ไม่ระบุ"}</span>
                  <span className="font-semibold tabular-nums text-[#14171A]">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              แสดงผลเมื่อรันหลัง Cloudflare (cf-ipcountry)
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-5">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold text-[#14171A]">
            <Bot className="h-4 w-4 text-amber-600" />
            <span>Bot SEO ที่เข้ามา</span>
          </div>
          {data?.byBot?.length ? (
            <div className="space-y-2 text-xs">
              {data.byBot.map((row) => (
                <div key={row.botName} className="flex items-center justify-between">
                  <span className="text-slate-700">{row.botName}</span>
                  <span className="font-semibold tabular-nums text-amber-700">
                    {row.count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-400">ยังไม่มี Bot บันทึกเข้ามา</p>
          )}
        </div>
      </div>

      {/* Logs Table */}
      <div className="rounded-2xl border border-[#E9E7E0] bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full border border-[#E2DFD5] bg-[#FAF9F5] p-0.5 text-xs font-semibold">
            {(
              [
                { key: "all", label: "ทั้งหมด" },
                { key: "human", label: "เฉพาะคนจริง" },
                { key: "bot", label: "เฉพาะ Bot SEO" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setTab(opt.key)}
                className={`rounded-full px-3 py-1 transition-colors ${
                  tab === opt.key
                    ? "bg-[#14171A] text-white"
                    : "text-slate-600 hover:text-[#14171A]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหา IP / แหล่งที่มา / Bot..."
              className="w-full rounded-full border border-[#E2DFD5] bg-[#FAF9F5] py-1.5 pr-3 pl-8 text-xs focus:border-[#0D8A72] focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E9E7E0] text-[11px] text-slate-500">
                <th className="py-2.5 pr-3 font-semibold">เวลา</th>
                <th className="py-2.5 pr-3 font-semibold">ประเภท</th>
                <th className="py-2.5 pr-3 font-semibold">IP</th>
                <th className="py-2.5 pr-3 font-semibold">ประเทศ</th>
                <th className="py-2.5 pr-3 font-semibold">แหล่งที่มา</th>
                <th className="py-2.5 pr-3 font-semibold">หน้า</th>
                <th className="py-2.5 font-semibold">รายละเอียด</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F2EFE8]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    ไม่พบรายการเข้าชมที่ตรงกับตัวกรอง
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAF9F5]">
                    <td className="whitespace-nowrap py-2.5 pr-3 tabular-nums text-slate-500">
                      {new Date(log.createdAt).toLocaleString("th-TH", {
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3">
                      {log.isBot ? (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                          {log.botName || "Bot"}
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#EAF8F2] px-2 py-0.5 text-[10px] font-semibold text-[#0D8A72]">
                          คนจริง
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] text-[#14171A]">
                      {log.ip}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3 text-slate-600">
                      {log.country || "—"}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3 font-medium text-[#14171A]">
                      {log.source}
                    </td>
                    <td className="whitespace-nowrap py-2.5 pr-3 text-slate-600">
                      {log.path || "/"}
                    </td>
                    <td className="max-w-xs truncate py-2.5 text-[11px] text-slate-400">
                      {log.referrer || log.userAgent || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
