"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { API_URL } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  CONNECTION_LABELS,
  FUNDING_LABELS,
  MEA_PROVINCES,
  STAGE_LABELS,
  STAGE_ORDER,
  SYSTEM_TYPE_LABELS,
} from "@/lib/constants";
import { THAI_PROVINCES } from "@/lib/provinces";

interface VendorOption {
  id: string;
  vendorCode: string;
  rawCode: string;
  utility: "MEA" | "PEA";
  nameTh: string;
}

function SubmitFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = authClient.useSession();

  const [step, setStep] = useState(1);
  const [utility, setUtility] = useState<"MEA" | "PEA">(
    searchParams.get("utility") === "PEA" ? "PEA" : "MEA"
  );
  const [province, setProvince] = useState("กรุงเทพมหานคร");
  const [currentStage, setCurrentStage] = useState("REGISTERED");
  const [fundingType, setFundingType] = useState(
    searchParams.get("fundingType") || "NO_LOAN_DIRECT_VENDOR"
  );

  const [vendorSearch, setVendorSearch] = useState("");
  const [vendorOptions, setVendorOptions] = useState<VendorOption[]>([]);
  const [vendorId, setVendorId] = useState(searchParams.get("vendorId") ?? "");

  const [solarSizeKwp, setSolarSizeKwp] = useState("");
  const [systemType, setSystemType] = useState("ON_GRID");
  const [connectionType, setConnectionType] = useState("PARALLEL_ONLY");
  const [quotedPrice, setQuotedPrice] = useState("");
  const [extraSiteCost, setExtraSiteCost] = useState("");
  const [bankName, setBankName] = useState("");
  const [inverterBrand, setInverterBrand] = useState("");
  const [panelBrand, setPanelBrand] = useState("");
  const [ratingDocument, setRatingDocument] = useState("");
  const [ratingInstall, setRatingInstall] = useState("");
  const [ratingAfterSales, setRatingAfterSales] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const qs = new URLSearchParams({ utility, limit: "30" });
    if (vendorSearch.trim()) qs.set("search", vendorSearch.trim());
    fetch(`${API_URL}/api/vendors?${qs.toString()}`)
      .then((r) => r.json())
      .then((d) => setVendorOptions(d.items ?? []))
      .catch(() => {});
  }, [utility, vendorSearch]);

  function handleProvinceChange(nextProv: string) {
    setProvince(nextProv);
    setUtility(MEA_PROVINCES.includes(nextProv) ? "MEA" : "PEA");
    setVendorId("");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!consentAccepted) {
      setError("กรุณาติ๊กยอมรับข้อกำหนดการใช้งานและความยินยอมก่อนบันทึกข้อมูล");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/submissions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          utility,
          province,
          currentStage,
          fundingType,
          vendorId: vendorId || null,
          solarSizeKwp: solarSizeKwp ? Number(solarSizeKwp) : null,
          systemType: systemType || null,
          connectionType: connectionType || null,
          quotedPrice: quotedPrice ? Number(quotedPrice) : null,
          extraSiteCost: extraSiteCost ? Number(extraSiteCost) : 0,
          bankName: bankName.trim() || null,
          inverterBrand: inverterBrand.trim() || null,
          panelBrand: panelBrand.trim() || null,
          ratingDocument: ratingDocument ? Number(ratingDocument) : null,
          ratingInstall: ratingInstall ? Number(ratingInstall) : null,
          ratingAfterSales: ratingAfterSales ? Number(ratingAfterSales) : null,
          reviewComment: reviewComment.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "ไม่สามารถบันทึกข้อมูลได้");
        return;
      }

      router.push("/my-submissions");
      router.refresh();
    } finally {
      setSubmitting(false);
    }
  }

  if (isPending) {
    return (
      <div className="mx-auto max-w-2xl p-8 text-xs text-slate-500">
        กำลังตรวจสอบสถานะ...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12">
        <div className="rounded-3xl border border-[#E9E7E0] bg-white p-8 text-center">
          <h1 className="text-lg font-bold text-[#14171A]">
            กรุณาเข้าสู่ระบบก่อนแชร์ข้อมูล
          </h1>
          <p className="mt-1.5 text-xs text-slate-500">
            เพื่อให้คุณกลับมาอัปเดตสถานะโครงการและป้องกันสแปมข้อมูล
          </p>
          <Link
            href="/login"
            className="mt-5 inline-block rounded-full bg-[#0D8A72] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#0A735F]"
          >
            เข้าสู่ระบบ / สมัครสมาชิก
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div className="rounded-3xl border border-[#E9E7E0] bg-white p-6 sm:p-8">
        <div className="border-b border-[#F2EFE8] pb-5">
          <h1 className="text-xl font-bold text-[#14171A]">
            แชร์ข้อมูล <span className="mint-highlight">โครงการโซลาร์ของฉัน</span>
          </h1>
          <p className="mt-1.5 text-xs text-slate-500">
            กรอกเฉพาะข้อมูลที่ทราบก่อนได้ และกลับมาอัปเดตภายหลังได้ (สูงสุด 3 รายการ/บัญชี)
          </p>

          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            {[1, 2, 3].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStep(s)}
                className={`rounded-full px-3.5 py-1.5 font-semibold transition-colors ${
                  step === s
                    ? "bg-[#0D8A72] text-white"
                    : "bg-[#F3F2EC] text-slate-600"
                }`}
              >
                {s === 1 && "1. พื้นที่และสถานะ"}
                {s === 2 && "2. ผู้รับเหมาและการเงิน"}
                {s === 3 && "3. อุปกรณ์และรีวิว"}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4 text-xs">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block font-medium text-slate-700">
                  จังหวัดที่ติดตั้ง *
                </label>
                <select
                  value={province}
                  onChange={(e) => handleProvinceChange(e.target.value)}
                  className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3.5 py-2.5"
                >
                  {THAI_PROVINCES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block font-medium text-slate-700">
                  การไฟฟ้าที่รับผิดชอบ *
                </label>
                <div className="flex gap-3">
                  {(["MEA", "PEA"] as const).map((u) => (
                    <label
                      key={u}
                      className={`flex flex-1 cursor-pointer items-center justify-center rounded-xl border py-2.5 font-semibold transition-colors ${
                        utility === u
                          ? "border-[#0D8A72] bg-[#EAF8F2] text-[#0D8A72]"
                          : "border-[#E2DFD5] text-slate-600"
                      }`}
                    >
                      <input
                        type="radio"
                        name="utility"
                        value={u}
                        checked={utility === u}
                        onChange={() => setUtility(u)}
                        className="sr-only"
                      />
                      {u === "MEA" ? "กฟน. (MEA)" : "กฟภ. (PEA)"}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-medium text-slate-700">
                  สถานะโครงการปัจจุบัน *
                </label>
                <select
                  value={currentStage}
                  onChange={(e) => setCurrentStage(e.target.value)}
                  className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3.5 py-2.5"
                >
                  {STAGE_ORDER.map((st) => (
                    <option key={st} value={st}>
                      {STAGE_LABELS[st]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-full bg-[#0D8A72] px-5 py-2.5 font-semibold text-white hover:bg-[#0A735F]"
                >
                  ถัดไป →
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block font-medium text-slate-700">
                  ค้นหาและเลือกผู้รับเหมา ({utility}) — ข้ามได้ถ้ายังไม่เลือก
                </label>
                <input
                  type="text"
                  value={vendorSearch}
                  onChange={(e) => setVendorSearch(e.target.value)}
                  placeholder="พิมพ์ชื่อบริษัท หรือเลขทะเบียน เช่น 00665..."
                  className="mb-2 w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                />
                <select
                  value={vendorId}
                  onChange={(e) => setVendorId(e.target.value)}
                  className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3.5 py-2.5"
                >
                  <option value="">-- ยังไม่ได้เลือกผู้รับเหมา --</option>
                  {vendorOptions.map((v) => (
                    <option key={v.id} value={v.id}>
                      [{v.utility} #{v.rawCode}] {v.nameTh}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block font-medium text-slate-700">
                  รูปแบบการจ่ายเงิน / เงื่อนไขโครงการ
                </label>
                <select
                  value={fundingType}
                  onChange={(e) => setFundingType(e.target.value)}
                  className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3.5 py-2.5"
                >
                  {Object.entries(FUNDING_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              {fundingType === "BANK_LOAN" && (
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ธนาคารที่กู้ (เช่น ออมสิน / ธอส. / ธ.ก.ส.)
                  </label>
                  <input
                    type="text"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ราคาใบเสนอราคาสุทธิ (บาท)
                  </label>
                  <input
                    type="number"
                    value={quotedPrice}
                    onChange={(e) => setQuotedPrice(e.target.value)}
                    placeholder="เช่น 135000"
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ค่าใช้จ่ายหน้างานเพิ่มเติม (บาท)
                  </label>
                  <input
                    type="number"
                    value={extraSiteCost}
                    onChange={(e) => setExtraSiteCost(e.target.value)}
                    placeholder="0"
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                </div>
              </div>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-full border border-[#E2DFD5] px-5 py-2.5 font-medium text-slate-700"
                >
                  ← ย้อนกลับ
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="rounded-full bg-[#0D8A72] px-5 py-2.5 font-semibold text-white hover:bg-[#0A735F]"
                >
                  ถัดไป →
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ขนาดติดตั้ง (kWp)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={solarSizeKwp}
                    onChange={(e) => setSolarSizeKwp(e.target.value)}
                    placeholder="เช่น 5.0"
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ประเภทระบบ
                  </label>
                  <select
                    value={systemType}
                    onChange={(e) => setSystemType(e.target.value)}
                    className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3.5 py-2.5"
                  >
                    {Object.entries(SYSTEM_TYPE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-medium text-slate-700">
                  การเชื่อมต่อไฟ
                </label>
                <select
                  value={connectionType}
                  onChange={(e) => setConnectionType(e.target.value)}
                  className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3.5 py-2.5"
                >
                  {Object.entries(CONNECTION_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ยี่ห้อ Inverter
                  </label>
                  <input
                    type="text"
                    value={inverterBrand}
                    onChange={(e) => setInverterBrand(e.target.value)}
                    placeholder="เช่น Huawei / Deye / Solis"
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ยี่ห้อแผงโซลาร์
                  </label>
                  <input
                    type="text"
                    value={panelBrand}
                    onChange={(e) => setPanelBrand(e.target.value)}
                    placeholder="เช่น LONGi / Jinko / JA"
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: "เดินเอกสาร (1-5)", val: ratingDocument, set: setRatingDocument },
                  { label: "งานติดตั้ง (1-5)", val: ratingInstall, set: setRatingInstall },
                  { label: "หลังการขาย (1-5)", val: ratingAfterSales, set: setRatingAfterSales },
                ].map((r) => (
                  <div key={r.label}>
                    <label className="mb-1.5 block font-medium text-slate-700">
                      {r.label}
                    </label>
                    <select
                      value={r.val}
                      onChange={(e) => r.set(e.target.value)}
                      className="w-full rounded-xl border border-[#E2DFD5] bg-white px-2.5 py-2.5"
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
                <label className="mb-1.5 block font-medium text-slate-700">
                  ความคิดเห็น / รีวิวเพิ่มเติม
                </label>
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="แชร์ประสบการณ์จริง เช่น เดินเอกสารไว, ช่างเก็บงานเรียบร้อย, มีค่าใช้จ่ายแฝงไหม..."
                  className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#EAE7DE] bg-[#FAF9F5] p-3.5 text-[11px] leading-relaxed text-slate-600">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[#0D8A72]"
                />
                <span>
                  ข้าพเจ้ายืนยันว่าข้อมูลที่กรอกเป็นความจริงจากประสบการณ์ตรง
                  ไม่ใส่ข้อมูลส่วนบุคคลของผู้อื่น และยอมรับ{" "}
                  <Link
                    href="/terms"
                    target="_blank"
                    className="font-semibold text-[#0D8A72] underline"
                  >
                    ข้อกำหนดการใช้งาน
                  </Link>{" "}
                  และ{" "}
                  <Link
                    href="/privacy"
                    target="_blank"
                    className="font-semibold text-[#0D8A72] underline"
                  >
                    นโยบายความเป็นส่วนตัว (PDPA)
                  </Link>
                </span>
              </label>

              <div className="flex justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-full border border-[#E2DFD5] px-5 py-2.5 font-medium text-slate-700"
                >
                  ← ย้อนกลับ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-full bg-[#0D8A72] px-6 py-2.5 font-semibold text-white hover:bg-[#0A735F] disabled:opacity-50"
                >
                  {submitting ? "กำลังบันทึก..." : "บันทึกข้อมูล"}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export default function SubmitPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl p-8 text-xs text-slate-500">
          กำลังโหลด...
        </div>
      }
    >
      <SubmitFormContent />
    </Suspense>
  );
}
