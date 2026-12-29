"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, Globe, Lock, Pencil, Share2, Trash2, X } from "lucide-react";
import { API_URL } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  FUNDING_LABELS,
  FUNDING_SHORT_LABELS,
  STAGE_LABELS,
  STAGE_ORDER,
  SYSTEM_TYPE_LABELS,
  formatBaht,
  getStageLabel,
  getStageOrder,
} from "@/lib/constants";

interface MySubmission {
  id: string;
  utility: "MEA" | "PEA";
  province: string;
  solarSizeKwp: number | null;
  systemType: string | null;
  fundingType: string | null;
  quotedPrice: number | null;
  extraSiteCost: number | null;
  inverterBrand: string | null;
  inverterModel: string | null;
  panelBrand: string | null;
  panelWatt: number | null;
  panelCount: number | null;
  batterySizeKwh: number | null;
  phaseType: number;
  roofType: string | null;
  ratingDocument: number | null;
  ratingInstall: number | null;
  ratingAfterSales: number | null;
  reviewComment: string | null;
  currentStage: string;
  isDraft: boolean;
  isHiddenByAdmin: boolean;
  isPublished: boolean;
  consentedAt: string | null;
  vendor: {
    vendorCode: string;
    rawCode: string;
    nameTh: string;
  } | null;
  stageLogs: {
    id: string;
    stage: string;
    note: string | null;
    changedAt: string;
  }[];
}

interface EditDraft {
  solarSizeKwp: string;
  systemType: string;
  fundingType: string;
  quotedPrice: string;
  extraSiteCost: string;
  inverterBrand: string;
  inverterModel: string;
  panelBrand: string;
  panelWatt: string;
  panelCount: string;
  batterySizeKwh: string;
  phaseType: string;
  roofType: string;
  ratingDocument: string;
  ratingInstall: string;
  ratingAfterSales: string;
  reviewComment: string;
}

export default function MySubmissionsPage() {
  const { data: session, isPending } = authClient.useSession();
  const [items, setItems] = useState<MySubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [stageEdits, setStageEdits] = useState<Record<string, string>>({});
  const [noteEdits, setNoteEdits] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MySubmission | null>(null);

  const [publishTarget, setPublishTarget] = useState<MySubmission | null>(null);
  const [publishConsent, setPublishConsent] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EditDraft | null>(null);
  const [savingDetail, setSavingDetail] = useState(false);

  const loadMine = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/submissions/mine`, {
        credentials: "include",
      });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session?.user) {
      loadMine();
    } else if (!isPending) {
      setLoading(false);
    }
  }, [session?.user, isPending, loadMine]);

  function openEdit(sub: MySubmission) {
    if (editingId === sub.id) {
      setEditingId(null);
      setDraft(null);
      return;
    }
    setEditingId(sub.id);
    setDraft({
      solarSizeKwp: sub.solarSizeKwp !== null ? String(sub.solarSizeKwp) : "",
      systemType: sub.systemType ?? "ON_GRID",
      fundingType: sub.fundingType ?? "NO_LOAN_DIRECT_VENDOR",
      quotedPrice: sub.quotedPrice !== null ? String(sub.quotedPrice) : "",
      extraSiteCost: sub.extraSiteCost !== null ? String(sub.extraSiteCost) : "0",
      inverterBrand: sub.inverterBrand ?? "",
      inverterModel: sub.inverterModel ?? "",
      panelBrand: sub.panelBrand ?? "",
      panelWatt: sub.panelWatt !== null ? String(sub.panelWatt) : "",
      panelCount: sub.panelCount !== null ? String(sub.panelCount) : "",
      batterySizeKwh: sub.batterySizeKwh !== null ? String(sub.batterySizeKwh) : "0",
      phaseType: String(sub.phaseType ?? 1),
      roofType: sub.roofType ?? "",
      ratingDocument: sub.ratingDocument !== null ? String(sub.ratingDocument) : "",
      ratingInstall: sub.ratingInstall !== null ? String(sub.ratingInstall) : "",
      ratingAfterSales: sub.ratingAfterSales !== null ? String(sub.ratingAfterSales) : "",
      reviewComment: sub.reviewComment ?? "",
    });
  }

  async function handleSaveDetail(e: React.FormEvent, id: string) {
    e.preventDefault();
    if (!draft) return;
    setSavingDetail(true);
    try {
      const res = await fetch(`${API_URL}/api/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          solarSizeKwp: draft.solarSizeKwp ? Number(draft.solarSizeKwp) : null,
          systemType: draft.systemType || null,
          fundingType: draft.fundingType || null,
          quotedPrice: draft.quotedPrice ? Number(draft.quotedPrice) : null,
          extraSiteCost: draft.extraSiteCost ? Number(draft.extraSiteCost) : 0,
          inverterBrand: draft.inverterBrand.trim() || null,
          inverterModel: draft.inverterModel.trim() || null,
          panelBrand: draft.panelBrand.trim() || null,
          panelWatt: draft.panelWatt ? Number(draft.panelWatt) : null,
          panelCount: draft.panelCount ? Number(draft.panelCount) : null,
          batterySizeKwh: draft.batterySizeKwh ? Number(draft.batterySizeKwh) : 0,
          phaseType: Number(draft.phaseType) || 1,
          roofType: draft.roofType.trim() || null,
          ratingDocument: draft.ratingDocument ? Number(draft.ratingDocument) : null,
          ratingInstall: draft.ratingInstall ? Number(draft.ratingInstall) : null,
          ratingAfterSales: draft.ratingAfterSales ? Number(draft.ratingAfterSales) : null,
          reviewComment: draft.reviewComment.trim() || null,
        }),
      });
      if (res.ok) {
        setEditingId(null);
        setDraft(null);
        await loadMine();
      }
    } finally {
      setSavingDetail(false);
    }
  }

  async function handleUpdateStage(sub: MySubmission) {
    const nextStage = stageEdits[sub.id] ?? sub.currentStage;
    setSavingId(sub.id);
    try {
      const res = await fetch(`${API_URL}/api/submissions/${sub.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          currentStage: nextStage,
          stageNote: noteEdits[sub.id] || null,
        }),
      });
      if (res.ok) {
        setNoteEdits((prev) => ({ ...prev, [sub.id]: "" }));
        await loadMine();
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeletingId(deleteTarget.id);
    try {
      const res = await fetch(`${API_URL}/api/submissions/${deleteTarget.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        setDeleteTarget(null);
        await loadMine();
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function handlePublishFromDraft() {
    if (!publishTarget || !publishConsent) return;
    setPublishing(true);
    try {
      const res = await fetch(`${API_URL}/api/submissions/${publishTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          isDraft: false,
          consentAccepted: true,
        }),
      });
      if (res.ok) {
        setPublishTarget(null);
        setPublishConsent(false);
        await loadMine();
      }
    } finally {
      setPublishing(false);
    }
  }

  async function handleRevertToDraft(id: string) {
    setSavingId(id);
    try {
      const res = await fetch(`${API_URL}/api/submissions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ isDraft: true }),
      });
      if (res.ok) {
        await loadMine();
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleCopyShareLink(sub: MySubmission) {
    const url = `${window.location.origin}/feed?province=${encodeURIComponent(sub.province)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(sub.id);
      setTimeout(() => setCopiedId((c) => (c === sub.id ? null : c)), 2000);
    } catch {}
  }

  if (isPending || loading) {
    return (
      <div className="mx-auto max-w-6xl p-8 text-xs text-slate-500">
        กำลังโหลดรายการของคุณ...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-3xl border border-[#E9E7E0] bg-white p-8 text-center">
          <h1 className="text-lg font-bold text-[#14171A]">
            เข้าสู่ระบบเพื่อดูรายการของคุณ
          </h1>
          <Link
            href="/login"
            className="mt-5 inline-block rounded-full bg-[#0D8A72] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#0A735F]"
          >
            เข้าสู่ระบบ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E7E0] pb-5">
        <div>
          <h1 className="text-2xl font-bold text-[#14171A]">รายการของฉัน</h1>
          <p className="mt-1 text-xs text-slate-500">
            แก้ไขรายละเอียด ราคา สเปกอุปกรณ์ รีวิว และอัปเดตสถานะโครงการของคุณได้ตลอดเวลา
          </p>
        </div>
        <Link
          href="/submit"
          className="rounded-full bg-[#0D8A72] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0A735F]"
        >
          + เพิ่มรายการใหม่
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-[#E9E7E0] bg-white p-10 text-center text-xs text-slate-500">
          คุณยังไม่ได้บันทึกข้อมูลโครงการ —{" "}
          <Link href="/submit" className="font-semibold text-[#0D8A72] underline">
            เริ่มบันทึกข้อมูลแรก
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((sub) => (
            <div
              key={sub.id}
              className="rounded-2xl border border-[#E9E7E0] bg-white p-5 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                        sub.utility === "MEA"
                          ? "bg-orange-50 text-orange-700"
                          : "bg-violet-50 text-violet-700"
                      }`}
                    >
                      {sub.utility}
                    </span>
                    <span className="font-bold text-[#14171A]">
                      {sub.province}
                    </span>
                    {sub.solarSizeKwp && (
                      <span className="tabular-nums text-slate-500">
                        {sub.solarSizeKwp} kWp
                      </span>
                    )}
                    {sub.quotedPrice && (
                      <span className="tabular-nums text-slate-500">
                        {formatBaht(sub.quotedPrice)}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-slate-600">
                    ผู้รับเหมา:{" "}
                    {sub.vendor ? (
                      <Link
                        href={`/vendors/${sub.vendor.vendorCode}`}
                        className="font-semibold text-[#14171A] underline hover:text-[#0D8A72]"
                      >
                        {sub.vendor.nameTh} (#{sub.vendor.rawCode})
                      </Link>
                    ) : (
                      "ยังไม่ระบุ"
                    )}
                    {sub.fundingType && (
                      <span className="ml-2 text-slate-400">
                        • {FUNDING_SHORT_LABELS[sub.fundingType] || sub.fundingType}
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {sub.isHiddenByAdmin ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">
                      ถูกซ่อนโดยผู้ดูแล
                    </span>
                  ) : sub.isDraft ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      <Lock className="h-3 w-3" />
                      ฉบับร่าง (ส่วนตัว)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF8F2] px-2.5 py-1 text-[11px] font-semibold text-[#0D8A72]">
                      <Globe className="h-3 w-3" />
                      แชร์สาธารณะแล้ว
                    </span>
                  )}

                  <span className="rounded-full bg-[#F3F2EC] px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                    {getStageLabel(sub.currentStage, sub.fundingType)}
                  </span>

                  {sub.isDraft ? (
                    <button
                      type="button"
                      onClick={() => {
                        setPublishTarget(sub);
                        setPublishConsent(false);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#0D8A72] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#0A735F]"
                    >
                      <Share2 className="h-3 w-3" />
                      แชร์สู่สาธารณะ
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCopyShareLink(sub)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E2DFD5] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-[#0D8A72]"
                      >
                        {copiedId === sub.id ? (
                          <>
                            <Check className="h-3 w-3 text-[#0D8A72]" />
                            คัดลอกแล้ว
                          </>
                        ) : (
                          <>
                            <Share2 className="h-3 w-3" />
                            คัดลอกลิงก์
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={savingId === sub.id}
                        onClick={() => handleRevertToDraft(sub.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E2DFD5] bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <Lock className="h-3 w-3" />
                        ซ่อนเป็นฉบับร่าง
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => openEdit(sub)}
                    className="inline-flex items-center gap-1 rounded-full border border-[#E2DFD5] bg-white px-2.5 py-1 text-[11px] font-medium text-[#14171A] hover:border-[#0D8A72] hover:text-[#0D8A72]"
                  >
                    {editingId === sub.id ? (
                      <>
                        <X className="h-3 w-3" />
                        ปิดแก้ไข
                      </>
                    ) : (
                      <>
                        <Pencil className="h-3 w-3" />
                        แก้ไขข้อมูล
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={deletingId === sub.id}
                    onClick={() => setDeleteTarget(sub)}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-200 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-3 w-3" />
                    ลบรายการ
                  </button>
                </div>
              </div>

              {/* Full Detail Edit Form */}
              {editingId === sub.id && draft && (
                <form
                  onSubmit={(e) => handleSaveDetail(e, sub.id)}
                  className="mt-4 space-y-3 rounded-2xl border border-[#EAE7DE] bg-[#FAF9F5] p-4"
                >
                  <p className="font-bold text-[#14171A]">แก้ไขรายละเอียดข้อมูล</p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        ขนาดติดตั้ง (kWp)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={draft.solarSizeKwp}
                        onChange={(e) =>
                          setDraft({ ...draft, solarSizeKwp: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        ราคาใบเสนอราคา (บาท)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={draft.quotedPrice}
                        onChange={(e) =>
                          setDraft({ ...draft, quotedPrice: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        ค่าหน้างานเพิ่ม (บาท)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={draft.extraSiteCost}
                        onChange={(e) =>
                          setDraft({ ...draft, extraSiteCost: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        ประเภทระบบ
                      </label>
                      <select
                        value={draft.systemType}
                        onChange={(e) =>
                          setDraft({ ...draft, systemType: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      >
                        {Object.entries(SYSTEM_TYPE_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        รูปแบบการเงิน
                      </label>
                      <select
                        value={draft.fundingType}
                        onChange={(e) =>
                          setDraft({ ...draft, fundingType: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      >
                        {Object.entries(FUNDING_LABELS).map(([k, label]) => (
                          <option key={k} value={k}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        ยี่ห้อ Inverter
                      </label>
                      <input
                        type="text"
                        value={draft.inverterBrand}
                        onChange={(e) =>
                          setDraft({ ...draft, inverterBrand: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        รุ่น Inverter
                      </label>
                      <input
                        type="text"
                        value={draft.inverterModel}
                        onChange={(e) =>
                          setDraft({ ...draft, inverterModel: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        ขนาดแบต (kWh)
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        value={draft.batterySizeKwh}
                        onChange={(e) =>
                          setDraft({ ...draft, batterySizeKwh: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        ยี่ห้อแผงโซลาร์
                      </label>
                      <input
                        type="text"
                        value={draft.panelBrand}
                        onChange={(e) =>
                          setDraft({ ...draft, panelBrand: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        จำนวนแผง (แผ่น)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={draft.panelCount}
                        onChange={(e) =>
                          setDraft({ ...draft, panelCount: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        วัตต์/แผง (W)
                      </label>
                      <input
                        type="number"
                        min={100}
                        value={draft.panelWatt}
                        onChange={(e) =>
                          setDraft({ ...draft, panelWatt: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-medium text-slate-600">
                        ระบบไฟ / หลังคา
                      </label>
                      <div className="flex gap-1.5">
                        <select
                          value={draft.phaseType}
                          onChange={(e) =>
                            setDraft({ ...draft, phaseType: e.target.value })
                          }
                          className="w-20 rounded-xl border border-[#E2DFD5] bg-white px-2 py-2"
                        >
                          <option value="1">1 เฟส</option>
                          <option value="3">3 เฟส</option>
                        </select>
                        <input
                          type="text"
                          value={draft.roofType}
                          onChange={(e) =>
                            setDraft({ ...draft, roofType: e.target.value })
                          }
                          placeholder="หลังคา"
                          className="min-w-0 flex-1 rounded-xl border border-[#E2DFD5] bg-white px-2.5 py-2"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { key: "ratingDocument", label: "เดินเอกสาร" },
                      { key: "ratingInstall", label: "งานติดตั้ง" },
                      { key: "ratingAfterSales", label: "หลังการขาย" },
                    ].map((r) => (
                      <div key={r.key}>
                        <label className="mb-1 block font-medium text-slate-600">
                          {r.label}
                        </label>
                        <select
                          value={draft[r.key as keyof EditDraft]}
                          onChange={(e) =>
                            setDraft({ ...draft, [r.key]: e.target.value })
                          }
                          className="w-full rounded-xl border border-[#E2DFD5] bg-white px-2.5 py-2"
                        >
                          <option value="">ไม่ระบุ</option>
                          {[5, 4, 3, 2, 1].map((n) => (
                            <option key={n} value={n}>
                              {n} ดาว
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>

                  <div>
                    <label className="mb-1 block font-medium text-slate-600">
                      ความคิดเห็น / รีวิว
                    </label>
                    <textarea
                      rows={2}
                      value={draft.reviewComment}
                      onChange={(e) =>
                        setDraft({ ...draft, reviewComment: e.target.value })
                      }
                      className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                    />
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setDraft(null);
                      }}
                      className="rounded-full border border-[#E2DFD5] bg-white px-4 py-1.5 font-medium text-slate-600"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={savingDetail}
                      className="rounded-full bg-[#0D8A72] px-5 py-1.5 font-semibold text-white hover:bg-[#0A735F] disabled:opacity-50"
                    >
                      {savingDetail ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-4 flex flex-col gap-2 border-t border-[#F2EFE8] pt-3.5 sm:flex-row sm:items-center">
                <select
                  value={stageEdits[sub.id] ?? sub.currentStage}
                  onChange={(e) =>
                    setStageEdits((prev) => ({
                      ...prev,
                      [sub.id]: e.target.value,
                    }))
                  }
                  className="rounded-xl border border-[#E2DFD5] bg-white px-3 py-2"
                >
                  {getStageOrder(sub.fundingType).map((st) => (
                    <option key={st} value={st}>
                      {getStageLabel(st, sub.fundingType)}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={noteEdits[sub.id] ?? ""}
                  onChange={(e) =>
                    setNoteEdits((prev) => ({
                      ...prev,
                      [sub.id]: e.target.value,
                    }))
                  }
                  placeholder="บันทึกสั้นๆ เช่น อนุมัติสิทธิ์แล้ว..."
                  className="flex-1 rounded-xl border border-[#E2DFD5] px-3 py-2"
                />
                <button
                  type="button"
                  disabled={savingId === sub.id}
                  onClick={() => handleUpdateStage(sub)}
                  className="rounded-full bg-[#14171A] px-4 py-2 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {savingId === sub.id ? "กำลังบันทึก..." : "อัปเดตสถานะ"}
                </button>
              </div>

              {sub.stageLogs.length > 0 && (
                <div className="mt-3 space-y-1 border-t border-[#F2EFE8] pt-2.5 text-[11px] text-slate-500">
                  {sub.stageLogs.map((log) => (
                    <div key={log.id} className="flex items-center gap-2">
                      <span className="tabular-nums text-slate-400">
                        {new Date(log.changedAt).toLocaleDateString("th-TH")}
                      </span>
                      <span className="font-semibold text-slate-700">
                        {getStageLabel(log.stage, sub.fundingType)}
                      </span>
                      {log.note && <span>— {log.note}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Disclosure Consent Modal (Publish from Draft) */}
      {publishTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl border border-[#E9E7E0] bg-white p-6 shadow-xl">
            <h2 className="text-base font-bold text-[#14171A]">
              ข้อตกลงในการเปิดเผยข้อมูลสู่สาธารณะ
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              เมื่อกดยืนยัน ข้อมูลโครงการในจังหวัด{" "}
              <strong>{publishTarget.province}</strong> (ราคา สเปกอุปกรณ์
              ผู้รับเหมา และรีวิว) จะถูกแสดงบนหน้าฟีดสาธารณะและนำไปคำนวณสถิติรวม
              โดยระบบจะปิดบังชื่อของคุณเป็นอักษรย่อและไม่เปิดเผยอีเมล
            </p>

            <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#EAE7DE] bg-[#FAF9F5] p-3 text-[11px] leading-relaxed text-slate-700">
              <input
                type="checkbox"
                checked={publishConsent}
                onChange={(e) => setPublishConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0D8A72]"
              />
              <span>
                ข้าพเจ้ายืนยันว่าข้อมูลเป็นความจริงและยินยอมให้เปิดเผยตาม{" "}
                <Link href="/terms" target="_blank" className="font-semibold text-[#0D8A72] underline">
                  ข้อกำหนดการใช้งาน
                </Link>{" "}
                และ{" "}
                <Link href="/privacy" target="_blank" className="font-semibold text-[#0D8A72] underline">
                  นโยบายความเป็นส่วนตัว
                </Link>
              </span>
            </label>

            <div className="mt-5 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setPublishTarget(null);
                  setPublishConsent(false);
                }}
                className="rounded-full border border-[#E2DFD5] px-4 py-2 font-medium text-slate-600"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={!publishConsent || publishing}
                onClick={handlePublishFromDraft}
                className="rounded-full bg-[#0D8A72] px-5 py-2 font-semibold text-white hover:bg-[#0A735F] disabled:opacity-40"
              >
                {publishing ? "กำลังเผยแพร่..." : "ยืนยันแชร์สู่สาธารณะ"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-3xl border border-[#E9E7E0] bg-white p-6 shadow-xl">
            <h2 className="text-base font-bold text-[#14171A]">
              ยืนยันการลบรายการ?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              คุณต้องการลบข้อมูลโครงการจังหวัด{" "}
              <strong>{deleteTarget.province}</strong> ออกจากระบบถาวรใช่หรือไม่
              (ไม่สามารถกู้คืนได้)
            </p>
            <div className="mt-5 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-[#E2DFD5] px-4 py-2 font-medium text-slate-600"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                disabled={deletingId === deleteTarget.id}
                onClick={handleConfirmDelete}
                className="rounded-full bg-rose-600 px-5 py-2 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingId === deleteTarget.id ? "กำลังลบ..." : "ลบถาวร"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
