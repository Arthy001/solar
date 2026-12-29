"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ThumbsUp, Lightbulb, PartyPopper, Star } from "lucide-react";
import { API_URL } from "@/lib/api";
import {
  CONNECTION_LABELS,
  FUNDING_SHORT_LABELS,
  STAGE_LABELS,
  STAGE_ORDER,
  SYSTEM_TYPE_LABELS,
  formatBaht,
  getStageLabel,
} from "@/lib/constants";
import { THAI_PROVINCES } from "@/lib/provinces";
import { SearchableSelect } from "@/components/SearchableSelect";

type ReactionType = "LIKE" | "HELPFUL" | "CHEER";

interface FeedItem {
  id: string;
  authorName: string;
  utility: "MEA" | "PEA";
  province: string;
  district: string | null;
  monthlyBillBefore: number | null;
  phaseType: number;
  meterSize: string | null;
  roofType: string | null;
  solarSizeKwp: number | null;
  systemType: string | null;
  fundingType: string | null;
  bankName: string | null;
  quotedPrice: number | null;
  extraSiteCost: number | null;
  connectionType: string | null;
  subsidyReceivedAmt: number | null;
  currentStage: string;
  inverterBrand: string | null;
  inverterModel: string | null;
  inverterSizeKw: number | null;
  panelBrand: string | null;
  panelWatt: number | null;
  panelCount: number | null;
  batterySizeKwh: number | null;
  ratingDocument: number | null;
  ratingInstall: number | null;
  ratingAfterSales: number | null;
  reviewComment: string | null;
  reactionLike: number;
  reactionHelpful: number;
  reactionCheer: number;
  createdAt: string;
  vendor: {
    id: string;
    vendorCode: string;
    rawCode: string;
    utility: "MEA" | "PEA";
    nameTh: string;
  } | null;
}

function FeedContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [utility, setUtility] = useState(searchParams.get("utility") ?? "");
  const [province, setProvince] = useState(searchParams.get("province") ?? "");
  const [fundingType, setFundingType] = useState(searchParams.get("fundingType") ?? "");
  const [currentStage, setCurrentStage] = useState(searchParams.get("stage") ?? "");
  const [sort, setSort] = useState<"latest" | "popular">(
    searchParams.get("sort") === "popular" ? "popular" : "latest"
  );
  const [page, setPage] = useState(Number(searchParams.get("page") ?? 1));

  const [items, setItems] = useState<FeedItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [myReactions, setMyReactions] = useState<Record<string, Record<ReactionType, boolean>>>({});
  const [reportedIds, setReportedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("solar_feed_reactions");
      if (saved) setMyReactions(JSON.parse(saved));
    } catch {}
  }, []);

  const fetchFeed = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (utility) qs.set("utility", utility);
      if (province) qs.set("province", province);
      if (fundingType) qs.set("fundingType", fundingType);
      if (currentStage) qs.set("currentStage", currentStage);
      qs.set("sort", sort);
      qs.set("page", String(page));
      qs.set("limit", "15");

      const res = await fetch(`${API_URL}/api/submissions?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(data.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [utility, province, fundingType, currentStage, sort, page]);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  function updateQuery(nextPage = 1) {
    setPage(nextPage);
    const qs = new URLSearchParams();
    if (utility) qs.set("utility", utility);
    if (province) qs.set("province", province);
    if (fundingType) qs.set("fundingType", fundingType);
    if (currentStage) qs.set("stage", currentStage);
    if (sort !== "latest") qs.set("sort", sort);
    router.replace(`/feed${qs.toString() ? `?${qs.toString()}` : ""}`);
  }

  async function handleReact(id: string, type: ReactionType) {
    const already = Boolean(myReactions[id]?.[type]);
    const action = already ? "remove" : "add";

    // Optimistic update
    const nextMap = {
      ...myReactions,
      [id]: {
        LIKE: myReactions[id]?.LIKE ?? false,
        HELPFUL: myReactions[id]?.HELPFUL ?? false,
        CHEER: myReactions[id]?.CHEER ?? false,
        [type]: !already,
      },
    };
    setMyReactions(nextMap);
    try {
      localStorage.setItem("solar_feed_reactions", JSON.stringify(nextMap));
    } catch {}

    const delta = already ? -1 : 1;
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        return {
          ...item,
          reactionLike:
            type === "LIKE" ? Math.max(0, item.reactionLike + delta) : item.reactionLike,
          reactionHelpful:
            type === "HELPFUL"
              ? Math.max(0, item.reactionHelpful + delta)
              : item.reactionHelpful,
          reactionCheer:
            type === "CHEER" ? Math.max(0, item.reactionCheer + delta) : item.reactionCheer,
        };
      })
    );

    const res = await fetch(`${API_URL}/api/submissions/${id}/react`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, action }),
    });
    if (res.ok) {
      const updated = await res.json();
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? {
                ...item,
                reactionLike: updated.reactionLike,
                reactionHelpful: updated.reactionHelpful,
                reactionCheer: updated.reactionCheer,
              }
            : item
        )
      );
    }
  }

  async function handleReport(id: string) {
    const res = await fetch(`${API_URL}/api/submissions/${id}/report`, {
      method: "POST",
    });
    if (res.ok) {
      setReportedIds((prev) => ({ ...prev, [id]: true }));
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E9E7E0] pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-widest text-[#0D8A72] uppercase">
            Community Experience Feed
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-[#14171A] sm:text-3xl">
            ฟีดประสบการณ์จริง{" "}
            <span className="mint-highlight tabular-nums">
              {total.toLocaleString("th-TH")} เคส
            </span>
          </h1>
          <p className="mt-1.5 text-xs text-slate-500">
            อ่านข้อมูลราคาจริง สเปกอุปกรณ์ ผู้รับเหมา และกดให้กำลังใจเพื่อนร่วมโครงการ
          </p>
        </div>

        <Link
          href="/submit"
          className="inline-flex items-center justify-center rounded-full bg-[#0D8A72] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#0A735F]"
        >
          + เล่าประสบการณ์ของคุณ
        </Link>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-2.5 rounded-3xl border border-[#EAE7DE] bg-[#F3F2EC] p-3.5 sm:grid-cols-12">
        <div className="rounded-2xl border border-[#E9E7E0] bg-white px-3.5 py-2.5 text-xs font-medium text-[#14171A] sm:col-span-3">
          <SearchableSelect
            value={province}
            onChange={(val) => {
              setProvince(val);
              setPage(1);
            }}
            options={THAI_PROVINCES.map((p) => ({ value: p, label: p }))}
            emptyLabel="ทุกจังหวัด (77 จังหวัด)"
            searchPlaceholder="พิมพ์ชื่อจังหวัด..."
          />
        </div>

        <select
          value={utility}
          onChange={(e) => {
            setUtility(e.target.value);
            updateQuery(1);
          }}
          className="rounded-2xl border border-[#E9E7E0] bg-white px-3.5 py-2.5 text-xs font-medium text-[#14171A] focus:outline-none sm:col-span-2"
        >
          <option value="">ทุกการไฟฟ้า</option>
          <option value="MEA">MEA (กฟน.)</option>
          <option value="PEA">PEA (กฟภ.)</option>
        </select>

        <select
          value={fundingType}
          onChange={(e) => {
            setFundingType(e.target.value);
            updateQuery(1);
          }}
          className="rounded-2xl border border-[#E9E7E0] bg-white px-3.5 py-2.5 text-xs font-medium text-[#14171A] focus:outline-none sm:col-span-3"
        >
          <option value="">ทุกรูปแบบการเงิน</option>
          {Object.entries(FUNDING_SHORT_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>

        <select
          value={currentStage}
          onChange={(e) => {
            setCurrentStage(e.target.value);
            updateQuery(1);
          }}
          className="rounded-2xl border border-[#E9E7E0] bg-white px-3.5 py-2.5 text-xs font-medium text-[#14171A] focus:outline-none sm:col-span-2"
        >
          <option value="">ทุกสถานะ</option>
          {STAGE_ORDER.map((st) => (
            <option key={st} value={st}>
              {STAGE_LABELS[st]}
            </option>
          ))}
        </select>

        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as "latest" | "popular");
            setPage(1);
          }}
          className="rounded-2xl border border-[#E9E7E0] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#0D8A72] focus:outline-none sm:col-span-2"
        >
          <option value="latest">เรียง: ล่าสุด</option>
          <option value="popular">เรียง: ถูกใจสูงสุด</option>
        </select>
      </div>

      {/* Feed Cards */}
      {loading ? (
        <div className="space-y-3.5">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-3xl border border-[#E9E7E0] bg-white p-6"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-[#E9E7E0] bg-white p-10 text-center text-xs text-slate-500">
          ไม่พบข้อมูลที่ตรงกับเงื่อนไข
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const ratings = [
              item.ratingDocument,
              item.ratingInstall,
              item.ratingAfterSales,
            ].filter((n): n is number => typeof n === "number");
            const avgStar =
              ratings.length > 0
                ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1)
                : null;
            const reacted = myReactions[item.id] ?? {
              LIKE: false,
              HELPFUL: false,
              CHEER: false,
            };

            return (
              <article
                key={item.id}
                className="rounded-3xl border border-[#E9E7E0] bg-white p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-[#14171A]">
                      {item.authorName}
                    </span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-600">{item.province}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        item.utility === "MEA"
                          ? "bg-orange-50 text-orange-700"
                          : "bg-violet-50 text-violet-700"
                      }`}
                    >
                      {item.utility}
                    </span>
                    <span className="rounded-full bg-[#EAF8F2] px-2.5 py-0.5 text-[10px] font-semibold text-[#0D8A72]">
                      {getStageLabel(item.currentStage, item.fundingType)}
                    </span>
                    {item.fundingType && (
                      <span className="rounded-full bg-[#F3F2EC] px-2.5 py-0.5 text-[10px] font-medium text-slate-700">
                        {FUNDING_SHORT_LABELS[item.fundingType] || item.fundingType}
                      </span>
                    )}
                  </div>

                  <span className="text-[11px] tabular-nums text-slate-400">
                    {new Date(item.createdAt).toLocaleDateString("th-TH")}
                  </span>
                </div>

                {/* Structured 3-Column Spec & Finance Grid */}
                <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl border border-[#F0EDE6] bg-[#FAF9F5] p-4 text-xs md:grid-cols-3">
                  {/* Col 1: Equipment & Panels */}
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-400">
                      ระบบและอุปกรณ์
                    </p>
                    <p className="text-slate-700">
                      ขนาด:{" "}
                      <b className="tabular-nums text-[#14171A]">
                        {item.solarSizeKwp ? `${item.solarSizeKwp} kWp` : "—"}
                      </b>{" "}
                      {item.systemType && (
                        <span className="text-slate-500">
                          ({SYSTEM_TYPE_LABELS[item.systemType] || item.systemType})
                        </span>
                      )}
                    </p>
                    <p className="text-slate-700">
                      Inverter:{" "}
                      <b className="text-[#14171A]">
                        {item.inverterBrand || "—"}
                        {item.inverterModel ? ` (${item.inverterModel})` : ""}
                      </b>
                    </p>
                    <p className="text-slate-700">
                      แผงโซลาร์:{" "}
                      <b className="text-[#14171A]">
                        {item.panelBrand || "—"}
                        {item.panelCount ? ` • ${item.panelCount} แผง` : ""}
                        {item.panelWatt ? ` (${item.panelWatt}W)` : ""}
                      </b>
                    </p>
                    {item.batterySizeKwh ? (
                      <p className="tabular-nums text-slate-700">
                        แบตเตอรี่: <b className="text-[#14171A]">{item.batterySizeKwh} kWh</b>
                      </p>
                    ) : null}
                  </div>

                  {/* Col 2: Home & Utility */}
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-400">
                      ข้อมูลบ้านและการเชื่อมต่อ
                    </p>
                    <p className="text-slate-700">
                      พื้นที่:{" "}
                      <b className="text-[#14171A]">
                        {item.province}
                        {item.district ? ` (${item.district})` : ""}
                      </b>
                    </p>
                    <p className="text-slate-700">
                      ระบบไฟ:{" "}
                      <b className="text-[#14171A]">{item.phaseType || 1} เฟส</b>
                      {item.roofType && (
                        <span className="text-slate-500"> • หลังคา{item.roofType}</span>
                      )}
                    </p>
                    {item.monthlyBillBefore ? (
                      <p className="tabular-nums text-slate-700">
                        ค่าไฟก่อนติด:{" "}
                        <b className="text-[#14171A]">
                          {formatBaht(item.monthlyBillBefore)}/ด.
                        </b>
                      </p>
                    ) : null}
                    {item.connectionType && (
                      <p className="text-[11px] text-slate-500">
                        {CONNECTION_LABELS[item.connectionType] || item.connectionType}
                      </p>
                    )}
                  </div>

                  {/* Col 3: Finance, Vendor & 3-Way Ratings */}
                  <div className="space-y-1">
                    <p className="text-[11px] font-semibold text-slate-400">
                      ราคา ผู้รับเหมา &amp; คะแนน
                    </p>
                    <p className="tabular-nums text-slate-700">
                      ราคาสุทธิ:{" "}
                      <b className="text-[#14171A]">{formatBaht(item.quotedPrice)}</b>
                      {item.extraSiteCost ? (
                        <span className="text-slate-500">
                          {" "}
                          (+หน้างาน {formatBaht(item.extraSiteCost)})
                        </span>
                      ) : null}
                    </p>
                    {item.vendor && (
                      <p className="truncate text-slate-700">
                        ช่าง:{" "}
                        <Link
                          href={`/vendors/${item.vendor.vendorCode}`}
                          className="font-semibold text-[#0D8A72] underline"
                        >
                          {item.vendor.nameTh} (#{item.vendor.rawCode})
                        </Link>
                      </p>
                    )}
                    {item.bankName && (
                      <p className="text-slate-700">
                        ธนาคาร: <b className="text-[#14171A]">{item.bankName}</b>
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] tabular-nums">
                      {avgStar && (
                        <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {avgStar}/5
                        </span>
                      )}
                      {item.ratingDocument && (
                        <span className="text-slate-500">
                          เอกสาร {item.ratingDocument}/5
                        </span>
                      )}
                      {item.ratingInstall && (
                        <span className="text-slate-500">
                          ติดตั้ง {item.ratingInstall}/5
                        </span>
                      )}
                      {item.ratingAfterSales && (
                        <span className="text-slate-500">
                          หลังขาย {item.ratingAfterSales}/5
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {item.reviewComment && (
                  <p className="mt-3 rounded-2xl border border-[#F0EDE6] bg-white p-3.5 text-xs leading-relaxed text-slate-700 sm:text-sm">
                    &ldquo;{item.reviewComment}&rdquo;
                  </p>
                )}

                {/* Reaction Bar */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F2EFE8] pt-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => handleReact(item.id, "LIKE")}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition-colors ${
                        reacted.LIKE
                          ? "border-[#0D8A72] bg-[#EAF8F2] text-[#0D8A72]"
                          : "border-[#E9E7E0] bg-white text-slate-600 hover:bg-[#FAF9F5]"
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>ถูกใจ</span>
                      <span className="tabular-nums font-bold">
                        {item.reactionLike}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReact(item.id, "HELPFUL")}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition-colors ${
                        reacted.HELPFUL
                          ? "border-amber-500 bg-[#FDF6DF] text-amber-700"
                          : "border-[#E9E7E0] bg-white text-slate-600 hover:bg-[#FAF9F5]"
                      }`}
                    >
                      <Lightbulb className="h-3.5 w-3.5" />
                      <span>เป็นประโยชน์</span>
                      <span className="tabular-nums font-bold">
                        {item.reactionHelpful}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReact(item.id, "CHEER")}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 font-medium transition-colors ${
                        reacted.CHEER
                          ? "border-rose-400 bg-[#FDF0F3] text-rose-700"
                          : "border-[#E9E7E0] bg-white text-slate-600 hover:bg-[#FAF9F5]"
                      }`}
                    >
                      <PartyPopper className="h-3.5 w-3.5" />
                      <span>ยินดีด้วย</span>
                      <span className="tabular-nums font-bold">
                        {item.reactionCheer}
                      </span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={Boolean(reportedIds[item.id])}
                    onClick={() => handleReport(item.id)}
                    className="text-[11px] text-slate-400 hover:text-rose-600 disabled:text-[#0D8A72]"
                  >
                    {reportedIds[item.id] ? "แจ้งรายงานแล้ว" : "แจ้งข้อมูลผิดปกติ"}
                  </button>
                </div>
              </article>
            );
          })}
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

export default function FeedPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl p-8 text-xs text-slate-500">
          กำลังโหลดฟีดประสบการณ์...
        </div>
      }
    >
      <FeedContent />
    </Suspense>
  );
}
