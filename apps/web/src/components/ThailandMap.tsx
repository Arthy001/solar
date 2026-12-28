"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { ArrowRight, Plus, Minus, RotateCcw } from "lucide-react";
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
  const [geo, setGeo] = useState<GeoCollection | null>(null);
  const [utilityFilter, setUtilityFilter] = useState<"ALL" | "MEA" | "PEA">("ALL");
  const [selectedProvince, setSelectedProvince] = useState<string>("กรุงเทพมหานคร");
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    fetch("/data/thailand-provinces.json")
      .then((r) => r.json())
      .then((data: GeoCollection) => setGeo(data))
      .catch(() => {});
  }, []);

  const statByProvince = useMemo(() => {
    const map = new Map<string, ProvinceStat>();
    for (const s of stats) {
      map.set(s.province, s);
    }
    return map;
  }, [stats]);

  const maxSubmissions = useMemo(() => {
    let max = 1;
    for (const s of stats) {
      if (s.submissionCount > max) max = s.submissionCount;
    }
    return max;
  }, [stats]);

  const { paths, meaCenter } = useMemo(() => {
    if (!geo) return { paths: [], meaCenter: null as [number, number] | null };
    const projection = geoMercator().fitExtent(
      [
        [14, 14],
        [346, 566],
      ],
      geo as unknown as Parameters<ReturnType<typeof geoMercator>["fitExtent"]>[1]
    );
    const pathGen = geoPath().projection(projection);

    let meaSumX = 0;
    let meaSumY = 0;
    let meaCount = 0;

    const computedPaths = geo.features.map((f) => {
      const enName = f.properties.name;
      const thName = EN_TO_TH_PROVINCE[enName] ?? enName;
      const isMea = MEA_PROVINCES.includes(thName);
      if (isMea) {
        const [cx, cy] = pathGen.centroid(f as unknown as GeoPermissibleObjects);
        if (!Number.isNaN(cx) && !Number.isNaN(cy)) {
          meaSumX += cx;
          meaSumY += cy;
          meaCount += 1;
        }
      }
      return {
        enName,
        thName,
        isMea,
        d: pathGen(f as unknown as GeoPermissibleObjects) ?? "",
      };
    });

    const center: [number, number] | null =
      meaCount > 0 ? [meaSumX / meaCount, meaSumY / meaCount] : null;

    return { paths: computedPaths, meaCenter: center };
  }, [geo]);

  const activeStat = statByProvince.get(selectedProvince) ?? null;
  const activeIsMea = MEA_PROVINCES.includes(selectedProvince);
  const hoveredStat = hoveredProvince ? statByProvince.get(hoveredProvince) ?? null : null;

  function getFill(thName: string, isMea: boolean): string {
    const dimmed =
      (utilityFilter === "MEA" && !isMea) ||
      (utilityFilter === "PEA" && isMea);
    if (dimmed) return "#12171C";
    if (thName === selectedProvince) return "#F59E0B";

    const st = statByProvince.get(thName);
    const count = st?.submissionCount ?? 0;
    if (count === 0) return "#182027";
    const ratio = count / maxSubmissions;
    if (ratio >= 0.5) return "#14B8A6";
    if (ratio >= 0.2) return "#0D9488";
    if (ratio >= 0.08) return "#0F766E";
    return "#134E4A";
  }

  function handleFilterSwitch(next: "ALL" | "MEA" | "PEA") {
    setUtilityFilter(next);
    if (next === "MEA") {
      setSelectedProvince("กรุงเทพมหานคร");
      if (meaCenter) {
        const targetZoom = 4.5;
        setZoom(targetZoom);
        setPan({
          x: -targetZoom * (meaCenter[0] - 180),
          y: -targetZoom * (meaCenter[1] - 290),
        });
      }
    } else {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      if (next === "PEA" && MEA_PROVINCES.includes(selectedProvince)) {
        setSelectedProvince("เชียงใหม่");
      }
    }
  }

  return (
    <section className="rounded-3xl bg-[#0B1014] px-5 py-8 text-white sm:px-8 sm:py-10">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left: Full-height Interactive Thailand Map */}
        <div className="relative flex flex-col items-center lg:col-span-7">
          {/* Hover Floating Pill (doesn't overwrite locked card) */}
          {hoveredProvince && (
            <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-full border border-[#2D3842] bg-[#131A20]/95 px-3 py-1.5 text-[11px] text-white shadow-sm backdrop-blur-xs">
              <span className="font-semibold">{hoveredProvince}</span>
              <span className="mx-1.5 text-slate-500">•</span>
              <span className="tabular-nums text-emerald-300">
                {hoveredStat?.submissionCount ?? 0} เคส
              </span>
              <span className="ml-1.5 text-slate-400">(คลิกเพื่อล็อกดู)</span>
            </div>
          )}

          {/* Zoom Controls */}
          <div className="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-full border border-[#232D36] bg-[#131A20]/90 p-1 text-xs text-slate-300 backdrop-blur-xs">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(6, +(z + 0.6).toFixed(2)))}
              className="rounded-full p-1.5 hover:bg-[#1C242B] hover:text-white"
              aria-label="ซูมเข้า"
              title="ซูมเข้า"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom((z) => {
                  const next = Math.max(1, +(z - 0.6).toFixed(2));
                  if (next === 1) setPan({ x: 0, y: 0 });
                  return next;
                });
              }}
              className="rounded-full p-1.5 hover:bg-[#1C242B] hover:text-white"
              aria-label="ซูมออก"
              title="ซูมออก"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            {zoom > 1 && (
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-medium hover:bg-[#1C242B] hover:text-white"
                title="รีเซตมุมมอง"
              >
                <RotateCcw className="h-3 w-3" />
                {zoom.toFixed(1)}x
              </button>
            )}
          </div>

          {!geo ? (
            <div className="flex h-[600px] w-full items-center justify-center rounded-2xl border border-[#1E2730] bg-[#0E1419]/60 text-xs text-slate-500">
              กำลังโหลดแผนที่ 77 จังหวัด...
            </div>
          ) : (
            <svg
              viewBox="0 0 360 580"
              className={`h-[600px] w-full select-none overflow-hidden rounded-2xl border border-[#1E2730] bg-[#0E1419]/60 ${
                zoom > 1 ? "cursor-grab active:cursor-grabbing" : ""
              }`}
              role="img"
              aria-label="แผนที่ประเทศไทย 77 จังหวัด"
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.35 : -0.35;
                setZoom((z) => {
                  const next = Math.min(6, Math.max(1, +(z + delta).toFixed(2)));
                  if (next === 1) setPan({ x: 0, y: 0 });
                  return next;
                });
              }}
              onPointerDown={(e) => {
                if (zoom <= 1) return;
                setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
              }}
              onPointerMove={(e) => {
                if (!dragStart) return;
                setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
              }}
              onPointerUp={() => setDragStart(null)}
              onPointerLeave={() => {
                setDragStart(null);
                setHoveredProvince(null);
              }}
            >
              <g
                className={dragStart ? "" : "transition-transform duration-300 ease-out"}
                transform={`translate(${180 + pan.x}, ${290 + pan.y}) scale(${zoom}) translate(-180, -290)`}
              >
                {paths.map((p) => {
                  const isSelected = p.thName === selectedProvince;
                  const isHovered = p.thName === hoveredProvince;
                  return (
                    <path
                      key={p.enName}
                      d={p.d}
                      fill={getFill(p.thName, p.isMea)}
                      stroke={
                        isSelected
                          ? "#FEF3C7"
                          : isHovered
                            ? "#5EEAD4"
                            : "#2D3842"
                      }
                      strokeWidth={
                        (isSelected ? 1.8 : isHovered ? 1.3 : 0.7) /
                        Math.sqrt(zoom)
                      }
                      className="cursor-pointer transition-colors duration-150"
                      onMouseEnter={() => setHoveredProvince(p.thName)}
                      onMouseLeave={() =>
                        setHoveredProvince((curr) =>
                          curr === p.thName ? null : curr
                        )
                      }
                      onClick={() => setSelectedProvince(p.thName)}
                    />
                  );
                })}
              </g>
            </svg>
          )}

          {/* Heatmap Scale Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-5 text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#F59E0B]" />
              จังหวัดที่เลือก
            </span>
            <div className="inline-flex items-center gap-1.5">
              <span>น้อย</span>
              <span className="h-2.5 w-3 rounded-xs bg-[#182027] ring-1 ring-[#2D3842]" title="0 เคส" />
              <span className="h-2.5 w-3 rounded-xs bg-[#134E4A]" />
              <span className="h-2.5 w-3 rounded-xs bg-[#0F766E]" />
              <span className="h-2.5 w-3 rounded-xs bg-[#0D9488]" />
              <span className="h-2.5 w-3 rounded-xs bg-[#14B8A6]" />
              <span>มาก</span>
            </div>
          </div>
        </div>

        {/* Right: Heading + Filter Pills + Province Inspector Card */}
        <div className="space-y-5 lg:col-span-5">
          <div>
            <p className="text-[11px] font-semibold tracking-widest text-emerald-300/80 uppercase">
              Thailand 77 Provinces Coverage
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
              เช็กความเคลื่อนไหว{" "}
              <span className="mint-highlight-dark whitespace-nowrap">
                ครบทั้ง 77 จังหวัด
              </span>
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              ชี้เพื่อดูยอดสรุป และคลิกที่จังหวัดเพื่อล็อกดูรายละเอียดผู้รับเหมาในพื้นที่
            </p>

            <div className="mt-4 inline-flex flex-wrap gap-1.5 rounded-full bg-[#141B22] p-1 text-xs">
              {[
                { id: "ALL", label: "ทั้งหมด 77 จังหวัด" },
                { id: "MEA", label: "กฟน. MEA (3)" },
                { id: "PEA", label: "กฟภ. PEA (74)" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() =>
                    handleFilterSwitch(tab.id as "ALL" | "MEA" | "PEA")
                  }
                  className={`rounded-full px-3 py-1.5 font-medium transition-colors ${
                    utilityFilter === tab.id
                      ? "bg-[#0D8A72] text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#232D36] bg-[#131A20] p-5">
            <div className="flex items-center justify-between border-b border-[#232D36] pb-3">
              <div>
                <p className="text-[11px] text-slate-400">จังหวัดที่เลือกดูข้อมูล</p>
                <h3 className="mt-0.5 text-lg font-bold text-white">
                  {selectedProvince}
                </h3>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  activeIsMea
                    ? "bg-orange-500/15 text-orange-300"
                    : "bg-violet-500/15 text-violet-300"
                }`}
              >
                {activeIsMea ? "กฟน. MEA" : "กฟภ. PEA"}
              </span>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">จำนวนข้อมูลสำรวจในจังหวัดนี้</span>
                <span className="font-bold tabular-nums text-white">
                  {activeStat?.submissionCount ?? 0} รายการ
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">ผู้รับเหมาที่ให้บริการในพื้นที่</span>
                <span className="font-bold tabular-nums text-emerald-300">
                  {activeStat?.vendorCount ?? 0} บริษัท
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">การไฟฟ้าผู้รับผิดชอบ</span>
                <span className="font-medium text-slate-200">
                  {activeIsMea
                    ? "การไฟฟ้านครหลวง (MEA)"
                    : "การไฟฟ้าส่วนภูมิภาค (PEA)"}
                </span>
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-[#0B1014] p-3 text-[11px] text-slate-400">
              {activeIsMea
                ? "พื้นที่ กฟน. (กรุงเทพฯ, นนทบุรี, สมุทรปราการ) ลงทะเบียนผ่าน peoplesolar.mea.or.th"
                : "พื้นที่ภูมิภาค 74 จังหวัด ลงทะเบียนผ่าน peoplesolar.pea.co.th"}
            </div>

            <Link
              href={`/vendors?province=${encodeURIComponent(selectedProvince)}`}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0D8A72] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A735F]"
            >
              ดูผู้รับเหมาใน {selectedProvince}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
