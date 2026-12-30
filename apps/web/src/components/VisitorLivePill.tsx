"use client";

import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";

export interface VisitorStats {
  dateKey: string;
  todayUniqueHumans: number;
  todayHumanViews: number;
  todayBots: number;
  totalUniqueHumans: number;
  totalHumanViews: number;
  totalBots: number;
}

export function VisitorLivePill({ initialStats }: { initialStats: VisitorStats }) {
  const [stats, setStats] = useState<VisitorStats>(initialStats);

  useEffect(() => {
    let active = true;
    const key = `solar_visit_logged:${initialStats.dateKey || "today"}`;
    const alreadyLogged =
      typeof window !== "undefined" && sessionStorage.getItem(key) === "1";

    if (alreadyLogged) {
      return;
    }

    if (typeof window !== "undefined") {
      sessionStorage.setItem(key, "1");
    }

    const utmSource =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("utm_source") || undefined
        : undefined;

    fetch(`${API_URL}/api/stats/visit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        referrer: typeof document !== "undefined" ? document.referrer || undefined : undefined,
        path: typeof window !== "undefined" ? window.location.pathname : "/",
        utmSource,
      }),
      keepalive: true,
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: VisitorStats | null) => {
        if (active && data && typeof data.todayUniqueHumans === "number") {
          setStats(data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [initialStats.dateKey]);

  return (
    <div
      title="นับเฉพาะผู้ใช้งานจริงในเบราว์เซอร์ (แยก Bot SEO ออกจากยอดเข้าชม)"
      className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#DCEFE8] bg-[#F2FBF7] px-3 py-1 text-[11px] font-medium text-[#0E6B58]"
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0D8A72] opacity-60" />
        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0D8A72]" />
      </span>
      <span className="tabular-nums">
        เข้าชมวันนี้{" "}
        <strong className="font-bold text-[#14171A]">
          {stats.todayUniqueHumans.toLocaleString("th-TH")}
        </strong>{" "}
        คน
      </span>
      <span className="text-[#9AC9BA]">•</span>
      <span className="tabular-nums text-slate-600">
        สะสม{" "}
        <strong className="font-semibold text-[#14171A]">
          {stats.totalHumanViews.toLocaleString("th-TH")}
        </strong>{" "}
        ครั้ง
      </span>
    </div>
  );
}
