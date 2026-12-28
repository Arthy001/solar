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

  if (isPending || loading) {
    return <div className="p-6 text-xs text-slate-500">กำลังโหลดรายการของคุณ...</div>;
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg rounded-lg border border-slate-200 bg-white p-6 text-center">
        <h1 className="text-base font-bold text-slate-900">
          เข้าสู่ระบบเพื่อดูรายการของคุณ
        </h1>
        <Link
          href="/login"
          className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
        >
          เข้าสู่ระบบ
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">รายการของฉัน</h1>
          <p className="text-xs text-slate-500">
            อัปเดตสถานะความคืบหน้าโครงการของคุณได้ตลอดเวลา
          </p>
        </div>
        <Link
          href="/submit"
          className="rounded-md bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700"
        >
          + เพิ่มรายการใหม่
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-white p-8 text-center text-xs text-slate-500">
          คุณยังไม่ได้บันทึกข้อมูลโครงการ —{" "}
          <Link href="/submit" className="font-semibold text-amber-700 underline">
            เริ่มบันทึกข้อมูลแรก
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((sub) => (
            <div
              key={sub.id}
              className="rounded-lg border border-slate-200 bg-white p-4 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        sub.utility === "MEA"
                          ? "bg-orange-50 text-orange-700"
                          : "bg-violet-50 text-violet-700"
                      }`}
                    >
                      {sub.utility}
                    </span>
                    <span className="font-semibold text-slate-900">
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
                  <p className="mt-1 text-slate-600">
                    ผู้รับเหมา:{" "}
                    {sub.vendor ? (
                      <Link
                        href={`/vendors/${sub.vendor.vendorCode}`}
                        className="font-medium text-slate-900 underline"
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

                <span className="rounded bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800">
                  {STAGE_LABELS[sub.currentStage] || sub.currentStage}
                </span>
              </div>

              <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:items-center">
                <select
                  value={stageEdits[sub.id] ?? sub.currentStage}
                  onChange={(e) =>
                    setStageEdits((prev) => ({
                      ...prev,
                      [sub.id]: e.target.value,
                    }))
                  }
                  className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5"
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
                  className="flex-1 rounded-md border border-slate-200 px-2.5 py-1.5"
                />
                <button
                  type="button"
                  disabled={savingId === sub.id}
                  onClick={() => handleUpdateStage(sub)}
                  className="rounded-md bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {savingId === sub.id ? "กำลังบันทึก..." : "อัปเดตสถานะ"}
                </button>
              </div>

              {sub.stageLogs.length > 0 && (
                <div className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                  {sub.stageLogs.map((log) => (
                    <div key={log.id} className="flex items-center gap-2">
                      <span className="tabular-nums text-slate-400">
                        {new Date(log.changedAt).toLocaleDateString("th-TH")}
                      </span>
                      <span className="font-medium text-slate-700">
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
