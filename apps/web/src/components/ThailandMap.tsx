"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { geoMercator, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { ArrowRight, Plus, Minus, RotateCcw } from "lucide-react";
import { EN_TO_TH_PROVINCE } from "@/lib/provinces";
import { MEA_PROVINCES, STAGE_LABELS, STAGE_ORDER } from "@/lib/constants";

export interface ProvinceStat {
  province: string;
  submissionCount: number;
  meaSubmissions: number;
  peaSubmissions: number;
  localVendorCount?: number;
  vendorCount: number;
  stageCounts?: Record<string, number>;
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

const TIERS = [
  { label: "0", min: 0, max: 0 },
  { label: "1–2", min: 1, max: 2 },
  { label: "3–5", min: 3, max: 5 },
  { label: "6–10", min: 6, max: 10 },
  { label: "11–15", min: 11, max: 15 },
  { label: "16–20", min: 16, max: 20 },
  { label: "21–30", min: 21, max: 30 },
  { label: "31–45", min: 31, max: 45 },
  { label: "46–70", min: 46, max: 70 },
  { label: "71–99", min: 71, max: 99 },
  { label: "100+", min: 100, max: Infinity },
] as const;

const PALETTES = {
  thermal: [
    "#182027", // 0
    "#172554", // 1-2
    "#1E3A8A", // 3-5
    "#0369A1", // 6-10
    "#0E7490", // 11-15
    "#0D9488", // 16-20
    "#10B981", // 21-30
    "#84CC16", // 31-45
    "#EAB308", // 46-70
    "#F97316", // 71-99
    "#EF4444", // 100+
  ],
  viridis: [
    "#182027", // 0
    "#2E1065", // 1-2
    "#4C1D95", // 3-5
    "#3730A3", // 6-10
    "#1D4ED8", // 11-15
    "#0284C7", // 16-20
    "#0D9488", // 21-30
    "#10B981", // 31-45
    "#84CC16", // 46-70
    "#EAB308", // 71-99
    "#FEF08A", // 100+
  ],
} as const;

function getTierIndex(count: number): number {
  if (count <= 0) return 0;
  for (let i = 1; i < TIERS.length; i++) {
    if (count <= TIERS[i].max) return i;
  }
  return TIERS.length - 1;
}

export function ThailandMap({ stats }: { stats: ProvinceStat[] }) {
  const [geo, setGeo] = useState<GeoCollection | null>(null);
  const [utilityFilter, setUtilityFilter] = useState<"ALL" | "MEA" | "PEA">("ALL");
  const [palette, setPalette] = useState<"thermal" | "viridis">("thermal");
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null);
  const [hoveredProvince, setHoveredProvince] = useState<string | null>(null);
  const [hoveredTier, setHoveredTier] = useState<number | null>(null);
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

  const summaryStat = useMemo(() => {
    let submissionCount = 0;
    let localVendorCount = 0;
    let totalVendorCount = 0;
    const stageCounts: Record<string, number> = {};

    for (const s of stats) {
      const isMea = MEA_PROVINCES.includes(s.province);
      if (utilityFilter === "MEA" && !isMea) continue;
      if (utilityFilter === "PEA" && isMea) continue;
      submissionCount += s.submissionCount;
      localVendorCount += s.localVendorCount ?? 0;
      totalVendorCount += s.vendorCount;
      if (s.stageCounts) {
        for (const [st, cnt] of Object.entries(s.stageCounts)) {
          stageCounts[st] = (stageCounts[st] ?? 0) + cnt;
        }
      }
    }

    return {
      submissionCount,
      localVendorCount,
      vendorCount: totalVendorCount,
      stageCounts,
    };
  }, [stats, utilityFilter]);

  const activeStat = selectedProvince
    ? statByProvince.get(selectedProvince) ?? null
    : summaryStat;
  const activeIsMea = selectedProvince
    ? MEA_PROVINCES.includes(selectedProvince)
    : utilityFilter === "MEA";
  const hoveredStat = hoveredProvince ? statByProvince.get(hoveredProvince) ?? null : null;
  const activeColors = PALETTES[palette];

  function getFill(thName: string, isMea: boolean): string {
    const dimmed =
      (utilityFilter === "MEA" && !isMea) ||
      (utilityFilter === "PEA" && isMea);
    if (dimmed) return "#12171C";

    const count = statByProvince.get(thName)?.submissionCount ?? 0;
    const tierIdx = getTierIndex(count);

    if (hoveredTier !== null && tierIdx !== hoveredTier) {
      return "#141B22";
    }
    return activeColors[tierIdx];
  }

  function handleFilterSwitch(next: "ALL" | "MEA" | "PEA") {
    setUtilityFilter(next);
    setSelectedProvince(null);
    if (next === "MEA") {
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
    }
  }

  return (
    <section className="rounded-3xl bg-[#0B1014] px-5 py-8 text-white sm:px-8 sm:py-10">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        {/* Left: Full-height Interactive Thailand Map */}
        <div className="relative flex flex-col items-center lg:col-span-7">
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
                          ? "#FFFFFF"
                          : isHovered
                            ? "#F8FAFC"
                            : "#475569"
                      }
                      strokeWidth={
                        (isSelected ? 2.2 : isHovered ? 1.4 : 0.85) /
                        Math.sqrt(zoom)
                      }
                      className="cursor-pointer transition-colors duration-150"
                      onMouseEnter={() => setHoveredProvince(p.thName)}
                      onMouseLeave={() =>
                        setHoveredProvince((curr) =>
                          curr === p.thName ? null : curr
                        )
                      }
                      onClick={() =>
                        setSelectedProvince((curr) =>
                          curr === p.thName ? null : p.thName
                        )
                      }
                    />
                  );
                })}
              </g>
            </svg>
          )}

          {/* 10-Tier Interactive Scale Legend */}
          <div className="mt-3 flex w-full flex-col items-center gap-2 text-[10px] text-slate-400">
            <div className="flex flex-wrap items-center justify-center gap-1">
              <span className="mr-1 text-slate-400">น้อย</span>
              {TIERS.map((tier, idx) => (
                <button
                  key={tier.label}
                  type="button"
                  onMouseEnter={() => setHoveredTier(idx)}
                  onMouseLeave={() => setHoveredTier(null)}
                  className="group flex flex-col items-center gap-0.5 px-0.5"
                  title={`${tier.label} เคส`}
                >
                  <span
                    className={`h-2.5 w-4 rounded-xs transition-transform group-hover:scale-125 ${
                      idx === 0 ? "ring-1 ring-[#2D3842]" : ""
                    }`}
                    style={{ backgroundColor: activeColors[idx] }}
                  />
                  <span className="tabular-nums text-[9px] text-slate-500 group-hover:text-white">
                    {tier.label}
                  </span>
                </button>
              ))}
              <span className="ml-1 text-slate-400">มาก</span>
            </div>

            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-slate-300">
                <span className="h-2.5 w-2.5 rounded-xs border-2 border-white bg-transparent" />
                ขอบขาว = จังหวัดที่เลือก
              </span>
              {hoveredTier !== null && (
                <span className="text-emerald-300">
                  กำลังกรองระดับ: {TIERS[hoveredTier].label} เคส
                </span>
              )}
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

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap gap-1 rounded-full bg-[#141B22] p-1 text-xs">
                {[
                  { id: "ALL", label: "ทั้งหมด 77" },
                  { id: "MEA", label: "MEA (3)" },
                  { id: "PEA", label: "PEA (74)" },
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

              <div className="inline-flex gap-1 rounded-full bg-[#141B22] p-1 text-[11px]">
                <button
                  type="button"
                  onClick={() => setPalette("thermal")}
                  className={`rounded-full px-2.5 py-1.5 font-medium transition-colors ${
                    palette === "thermal"
                      ? "bg-[#232D36] text-amber-300"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Solar Thermal
                </button>
                <button
                  type="button"
                  onClick={() => setPalette("viridis")}
                  className={`rounded-full px-2.5 py-1.5 font-medium transition-colors ${
                    palette === "viridis"
                      ? "bg-[#232D36] text-emerald-300"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Viridis
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#232D36] bg-[#131A20] p-5">
            <div className="flex items-start justify-between gap-2 border-b border-[#232D36] pb-3">
              <div>
                <p className="text-[11px] text-slate-400">
                  {selectedProvince ? "จังหวัดที่เลือกดูข้อมูล" : "ภาพรวมข้อมูลสำรวจ"}
                </p>
                <h3 className="mt-0.5 text-lg font-bold text-white">
                  {selectedProvince
                    ? selectedProvince
                    : utilityFilter === "MEA"
                      ? "พื้นที่ กฟน. (3 จังหวัด)"
                      : utilityFilter === "PEA"
                        ? "พื้นที่ กฟภ. (74 จังหวัด)"
                        : "ทั้งหมด 77 จังหวัด"}
                </h3>
                {selectedProvince && (
                  <button
                    type="button"
                    onClick={() => setSelectedProvince(null)}
                    className="mt-1 text-[11px] font-medium text-emerald-300 hover:underline"
                  >
                    ← ดูภาพรวมทั้งหมด
                  </button>
                )}
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  !selectedProvince && utilityFilter === "ALL"
                    ? "bg-emerald-500/15 text-emerald-300"
                    : activeIsMea
                      ? "bg-orange-500/15 text-orange-300"
                      : "bg-violet-500/15 text-violet-300"
                }`}
              >
                {!selectedProvince && utilityFilter === "ALL"
                  ? "MEA + PEA"
                  : activeIsMea
                    ? "กฟน. MEA"
                    : "กฟภ. PEA"}
              </span>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">
                  {selectedProvince
                    ? "จำนวนข้อมูลสำรวจในจังหวัดนี้"
                    : "จำนวนข้อมูลสำรวจรวม"}
                </span>
                <span className="font-bold tabular-nums text-white">
                  {activeStat?.submissionCount ?? 0} รายการ
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">
                  {selectedProvince
                    ? "บริษัทตั้งในจังหวัดนี้"
                    : "บริษัทในฐานข้อมูล (ตามสำนักงาน)"}
                </span>
                <span className="font-bold tabular-nums text-emerald-300">
                  {(activeStat?.localVendorCount ?? 0).toLocaleString("th-TH")} บริษัท
                </span>
              </div>
              {selectedProvince && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">ผู้รับเหมาทั้งหมดที่รับงาน</span>
                  <span className="font-medium tabular-nums text-slate-200">
                    {activeStat?.vendorCount ?? 0} บริษัท
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-slate-400">การไฟฟ้าผู้รับผิดชอบ</span>
                <span className="font-medium text-slate-200">
                  {!selectedProvince && utilityFilter === "ALL"
                    ? "กฟน. (MEA) & กฟภ. (PEA)"
                    : activeIsMea
                      ? "การไฟฟ้านครหลวง (MEA)"
                      : "การไฟฟ้าส่วนภูมิภาค (PEA)"}
                </span>
              </div>
            </div>

            <div className="mt-4 border-t border-[#232D36] pt-3.5">
              <p className="text-[11px] font-semibold text-slate-400">
                {selectedProvince
                  ? `สถานะการลงข้อมูลใน${selectedProvince}`
                  : "สรุปสถานะการลงข้อมูลรวม"}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {STAGE_ORDER.map((st) => {
                  const counts = activeStat?.stageCounts ?? {};
                  const cnt = counts[st] ?? 0;
                  const badgeTone =
                    cnt === 0
                      ? "border-[#232D36] bg-[#0B1014] text-slate-500"
                      : st === "LOAN_APPLIED" || st === "LOAN_APPROVED"
                        ? "border-amber-500/30 bg-amber-500/15 text-amber-200 hover:opacity-85"
                        : st === "COD_COMPLETED" || st === "SUBSIDY_RECEIVED"
                          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-200 hover:opacity-85"
                          : st === "CANCELLED"
                            ? "border-rose-500/30 bg-rose-500/15 text-rose-200 hover:opacity-85"
                            : "border-[#2B3742] bg-[#1A242D] text-slate-200 hover:opacity-85";

                  const content = (
                    <>
                      <span>{STAGE_LABELS[st] || st}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 font-bold tabular-nums ${
                          cnt > 0 ? "bg-black/30" : "bg-[#141B22] text-slate-500"
                        }`}
                      >
                        {cnt}
                      </span>
                    </>
                  );

                  if (cnt === 0) {
                    return (
                      <span
                        key={st}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium ${badgeTone}`}
                      >
                        {content}
                      </span>
                    );
                  }

                  const feedHref = selectedProvince
                    ? `/feed?province=${encodeURIComponent(selectedProvince)}&stage=${st}`
                    : `/feed?stage=${st}`;

                  return (
                    <Link
                      key={st}
                      href={feedHref}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium transition-opacity ${badgeTone}`}
                    >
                      {content}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 rounded-xl bg-[#0B1014] p-3 text-[11px] text-slate-400">
              {!selectedProvince && utilityFilter === "ALL"
                ? "คลิกที่จังหวัดบนแผนที่เพื่อดูยอดเฉพาะจังหวัด หรือกดดูรายชื่อผู้รับเหมาทั้งหมด"
                : activeIsMea
                  ? "พื้นที่ กฟน. (กรุงเทพฯ, นนทบุรี, สมุทรปราการ) ลงทะเบียนผ่าน peoplesolar.mea.or.th"
                  : "พื้นที่ภูมิภาค 74 จังหวัด ลงทะเบียนผ่าน peoplesolar.pea.co.th"}
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <Link
                href={
                  selectedProvince
                    ? `/vendors?province=${encodeURIComponent(selectedProvince)}`
                    : utilityFilter !== "ALL"
                      ? `/vendors?utility=${utilityFilter}`
                      : "/vendors"
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0D8A72] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A735F]"
              >
                {selectedProvince
                  ? `ดูผู้รับเหมาใน ${selectedProvince}`
                  : "ดูรายชื่อผู้รับเหมาทั้งหมด"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href={
                  selectedProvince
                    ? `/feed?province=${encodeURIComponent(selectedProvince)}`
                    : utilityFilter !== "ALL"
                      ? `/feed?utility=${utilityFilter}`
                      : "/feed"
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#2B3742] bg-[#0B1014] px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-[#0D8A72] hover:text-white"
              >
                {selectedProvince
                  ? `ดูข้อมูลสำรวจใน ${selectedProvince}`
                  : "ดูข้อมูลสำรวจทั้งหมด"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
