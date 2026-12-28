"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { EN_TO_TH_PROVINCE } from "@/lib/provinces";
import { MEA_PROVINCES } from "@/lib/constants";

export interface ProvinceStat {
  province: string;
  submissionCount: number;
  meaSubmissions: number;
  peaSubmissions: number;
  vendorCount: number;
}

interface GeoFeature {
  type: "Feature";
  properties: { name: string };
  geometry: GeoJSON.Geometry;
}

interface GeoCollection {
  type: "FeatureCollection";
  features: GeoFeature[];
}

export function ThailandMap({ stats }: { stats: ProvinceStat[] }) {
  const router = useRouter();
  const [geo, setGeo] = useState<GeoCollection | null>(null);
  const [mode, setMode] = useState<"submissions" | "vendors">("submissions");
  const [hovered, setHovered] = useState<{
    provinceTh: string;
    stat: ProvinceStat | null;
  } | null>(null);

  useEffect(() => {
    fetch("/data/thailand-provinces.json")
      .then((r) => r.json())
      .then((data: GeoCollection) => setGeo(data))
      .catch(() => {});
  }, []);

  const hasAnySubmissions = useMemo(
    () => stats.some((s) => s.submissionCount > 0),
    [stats]
  );

  // Default to vendor coverage view if there are no user submissions yet
  useEffect(() => {
    if (!hasAnySubmissions && stats.length > 0) {
      setMode("vendors");
    }
  }, [hasAnySubmissions, stats.length]);

  const statByProvince = useMemo(() => {
    const map = new Map<string, ProvinceStat>();
    for (const s of stats) {
      map.set(s.province, s);
    }
    return map;
  }, [stats]);

  const maxVal = useMemo(() => {
    let max = 1;
    for (const s of stats) {
      const val = mode === "submissions" ? s.submissionCount : s.vendorCount;
      if (val > max) max = val;
    }
    return max;
  }, [stats, mode]);

  const paths = useMemo(() => {
    if (!geo) return [];
    const projection = geoMercator().fitExtent(
      [
        [12, 12],
        [348, 568],
      ],
      geo as unknown as Parameters<ReturnType<typeof geoMercator>["fitExtent"]>[1]
    );
    const pathGen = geoPath().projection(projection);
    return geo.features.map((f) => {
      const enName = f.properties.name;
      const thName = EN_TO_TH_PROVINCE[enName] ?? enName;
      return {
        enName,
        thName,
        d: pathGen(f as unknown as GeoPermissibleObjects) ?? "",
      };
    });
  }, [geo]);

  function getFill(thName: string): string {
    const st = statByProvince.get(thName);
    const val = st ? (mode === "submissions" ? st.submissionCount : st.vendorCount) : 0;
    if (val === 0) return "#f1f5f9";
    const ratio = val / maxVal;
    if (mode === "submissions") {
      if (ratio > 0.75) return "#b45309";
      if (ratio > 0.5) return "#d97706";
      if (ratio > 0.25) return "#f59e0b";
      return "#fde68a";
    }
    if (ratio > 0.75) return "#0f172a";
    if (ratio > 0.5) return "#334155";
    if (ratio > 0.25) return "#64748b";
    return "#cbd5e1";
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            แผนที่ประเทศไทย 77 จังหวัด
          </h2>
          <p className="text-xs text-slate-500">
            ชี้เมาส์เพื่อดูยอด หรือคลิกที่จังหวัดเพื่อกรองผู้รับเหมา
          </p>
        </div>

        <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode("submissions")}
            className={`rounded px-2.5 py-1 font-medium transition-colors ${
              mode === "submissions"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            ข้อมูลสำรวจ
          </button>
          <button
            type="button"
            onClick={() => setMode("vendors")}
            className={`rounded px-2.5 py-1 font-medium transition-colors ${
              mode === "vendors"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            ผู้รับเหมาที่รับงาน
          </button>
        </div>
      </div>

      <div className="relative mt-3 flex flex-col items-center">
        {!geo ? (
          <div className="flex h-[460px] w-full items-center justify-center text-xs text-slate-400">
            กำลังโหลดแผนที่ 77 จังหวัด...
          </div>
        ) : (
          <svg
            viewBox="0 0 360 580"
            className="h-[460px] w-full max-w-[340px] select-none"
            role="img"
            aria-label="แผนที่ประเทศไทย 77 จังหวัด"
          >
            {paths.map((p) => {
              const isHovered = hovered?.provinceTh === p.thName;
              return (
                <path
                  key={p.enName}
                  d={p.d}
                  fill={getFill(p.thName)}
                  stroke={isHovered ? "#d97706" : "#cbd5e1"}
                  strokeWidth={isHovered ? 1.6 : 0.7}
                  className="cursor-pointer transition-colors"
                  onMouseEnter={() =>
                    setHovered({
                      provinceTh: p.thName,
                      stat: statByProvince.get(p.thName) ?? null,
                    })
                  }
                  onMouseLeave={() => setHovered(null)}
                  onClick={() =>
                    router.push(
                      `/vendors?province=${encodeURIComponent(p.thName)}`
                    )
                  }
                />
              );
            })}
          </svg>
        )}

        <div className="mt-2 flex w-full items-center justify-between rounded-md border border-slate-100 bg-slate-50 px-3 py-2 text-xs">
          {hovered ? (
            <div className="flex w-full items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900">
                  {hovered.provinceTh}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                    MEA_PROVINCES.includes(hovered.provinceTh)
                      ? "bg-orange-50 text-orange-700"
                      : "bg-violet-50 text-violet-700"
                  }`}
                >
                  {MEA_PROVINCES.includes(hovered.provinceTh) ? "MEA" : "PEA"}
                </span>
              </div>
              <div className="flex items-center gap-3 tabular-nums text-slate-600">
                <span>
                  สำรวจ: <b>{hovered.stat?.submissionCount ?? 0}</b>
                </span>
                <span>
                  ผู้รับเหมา: <b>{hovered.stat?.vendorCount ?? 0}</b>
                </span>
              </div>
            </div>
          ) : (
            <span className="text-slate-500">
              ชี้เมาส์ที่จังหวัดบนแผนที่เพื่อดูจำนวนข้อมูลและผู้รับเหมา
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
