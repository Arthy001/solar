"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { API_URL } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  FUNDING_SHORT_LABELS,
  STAGE_LABELS,
  STAGE_ORDER,
  formatBaht,
} from "@/lib/constants";

interface MySubmission {
  id: string;
  utility: "MEA" | "PEA";
  province: string;
  solarSizeKwp: number | null;
  fundingType: string | null;
  quotedPrice: number | null;
  currentStage: string;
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

export default function MySubmissionsPage() {
  const { data: session, isPending } = authClient.useSession();
  const [items, setItems] = useState<MySubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [stageEdits, setStageEdits] = useState<Record<string, string>>({});
  const [noteEdits, setNoteEdits] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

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

  async function handleDelete(id: string) {
    if (!window.confirm("ยืนยันการลบรายการนี้ถาวร? (ไม่สามารถกู้คืนได้)")) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await fetch(`${API_URL}/api/submissions/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        await loadMine();
      }
    } finally {
      setDeletingId(null);
    }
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
            อัปเดตสถานะความคืบหน้าโครงการของคุณได้ตลอดเวลา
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
                  <div className="flex items-center gap-2">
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

                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#EAF8F2] px-3 py-1 text-[11px] font-semibold text-[#0D8A72]">
                    {STAGE_LABELS[sub.currentStage] || sub.currentStage}
                  </span>
                  <button
                    type="button"
                    disabled={deletingId === sub.id}
                    onClick={() => handleDelete(sub.id)}
                    className="rounded-full border border-rose-200 px-2.5 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                  >
                    {deletingId === sub.id ? "กำลังลบ..." : "ลบรายการ"}
                  </button>
                </div>
              </div>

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
                  {STAGE_ORDER.map((st) => (
                    <option key={st} value={st}>
                      {STAGE_LABELS[st]}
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
                  className="rounded-full bg-[#0D8A72] px-4 py-2 font-semibold text-white hover:bg-[#0A735F] disabled:opacity-50"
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
                        {STAGE_LABELS[log.stage] || log.stage}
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
    </div>
  );
}
