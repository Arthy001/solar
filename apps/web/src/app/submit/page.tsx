"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Check, Search, Star, X } from "lucide-react";
import { API_URL } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  CONNECTION_LABELS,
  FUNDING_LABELS,
  MEA_PROVINCES,
  STAGE_LABELS,
  STAGE_ORDER,
  SYSTEM_TYPE_LABELS,
  formatBaht,
  getStageLabel,
  getStageOrder,
} from "@/lib/constants";
import { THAI_PROVINCES } from "@/lib/provinces";
import { SearchableSelect } from "@/components/SearchableSelect";

interface VendorOption {
  id: string;
  vendorCode: string;
  rawCode: string;
  utility: "MEA" | "PEA";
  nameTh: string;
  province: string | null;
}

const QUICK_SIZES = ["3", "4.9", "5", "8", "10"];
const INVERTER_BRANDS = ["Huawei", "Deye", "Solis", "Growatt", "Hoymiles", "Sungrow"];
const PANEL_BRANDS = ["LONGi", "Jinko", "JA Solar", "Trina Solar", "Canadian Solar"];

function StarPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null;
  onChange: (val: number | null) => void;
}) {
  return (
    <div className="rounded-2xl border border-[#EAE7DE] bg-[#FAF9F5] p-3">
      <p className="text-[11px] font-medium text-slate-600">{label}</p>
      <div className="mt-2 flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => {
          const active = value !== null && n <= value;
          return (
            <button
              key={n}
              type="button"
              onClick={() => onChange(value === n ? null : n)}
              className="rounded p-0.5 transition-transform hover:scale-110"
              aria-label={`${label} ${n} ดาว`}
            >
              <Star
                className={`h-5 w-5 ${
                  active
                    ? "fill-amber-400 text-amber-400"
                    : "text-slate-300"
                }`}
              />
            </button>
          );
        })}
        <span className="ml-1.5 text-[11px] tabular-nums text-slate-500">
          {value ? `${value}/5` : "ไม่ระบุ"}
        </span>
      </div>
    </div>
  );
}

function SubmitFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session, isPending } = authClient.useSession();

  const [step, setStep] = useState(1);
  const [utility, setUtility] = useState<"MEA" | "PEA">(
    searchParams.get("utility") === "PEA" ? "PEA" : "MEA"
  );
  const [province, setProvince] = useState(
    searchParams.get("utility") === "PEA" ? "เชียงใหม่" : "กรุงเทพมหานคร"
  );
  const [currentStage, setCurrentStage] = useState("REGISTERED");
  const [fundingType, setFundingType] = useState(
    searchParams.get("fundingType") || "NO_LOAN_DIRECT_VENDOR"
  );

  const [vendorSearch, setVendorSearch] = useState("");
  const [vendorOptions, setVendorOptions] = useState<VendorOption[]>([]);
  const [selectedVendor, setSelectedVendor] = useState<VendorOption | null>(null);
  const [vendorId, setVendorId] = useState(searchParams.get("vendorId") ?? "");

  const [solarSizeKwp, setSolarSizeKwp] = useState("");
  const [systemType, setSystemType] = useState("ON_GRID");
  const [connectionType, setConnectionType] = useState("PARALLEL_AND_SELL");
  const [phaseType, setPhaseType] = useState("1");
  const [roofType, setRoofType] = useState("");
  const [monthlyBillBefore, setMonthlyBillBefore] = useState("");
  const [quotedPrice, setQuotedPrice] = useState("");
  const [extraSiteCost, setExtraSiteCost] = useState("");
  const [bankName, setBankName] = useState("");
  const [inverterBrand, setInverterBrand] = useState("");
  const [inverterModel, setInverterModel] = useState("");
  const [panelBrand, setPanelBrand] = useState("");
  const [panelWatt, setPanelWatt] = useState("");
  const [panelCount, setPanelCount] = useState("");
  const [batterySizeKwh, setBatterySizeKwh] = useState("");
  const [ratingDocument, setRatingDocument] = useState<number | null>(null);
  const [ratingInstall, setRatingInstall] = useState<number | null>(null);
  const [ratingAfterSales, setRatingAfterSales] = useState<number | null>(null);
  const [reviewComment, setReviewComment] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load preselected vendor if passed via query string
  useEffect(() => {
    const preId = searchParams.get("vendorId");
    if (!preId) return;
    fetch(`${API_URL}/api/vendors/${encodeURIComponent(preId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.vendor) {
          setSelectedVendor(d.vendor);
          setVendorId(d.vendor.id);
        }
      })
      .catch(() => {});
  }, [searchParams]);

  // Debounced vendor search
  useEffect(() => {
    const timer = setTimeout(() => {
      const qs = new URLSearchParams({ utility, limit: "12" });
      if (vendorSearch.trim()) qs.set("search", vendorSearch.trim());
      fetch(`${API_URL}/api/vendors?${qs.toString()}`)
        .then((r) => r.json())
        .then((d) => setVendorOptions(d.items ?? []))
        .catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [utility, vendorSearch]);

  function handleProvinceChange(nextProv: string) {
    setProvince(nextProv);
    setUtility(MEA_PROVINCES.includes(nextProv) ? "MEA" : "PEA");
    setVendorId("");
    setSelectedVendor(null);
  }

  const parsedPrice = Number(quotedPrice);
  const netAfterSubsidy =
    quotedPrice && !Number.isNaN(parsedPrice) && parsedPrice > 0
      ? Math.max(0, parsedPrice - 75_000)
      : null;

  async function submitEntry(asDraft: boolean) {
    if (!asDraft && !consentAccepted) {
      setError("กรุณาติ๊กยอมรับข้อตกลงในการเปิดเผยข้อมูลก่อนแชร์สู่สาธารณะ");
      return;
    }
    setError(null);
    if (asDraft) setSavingDraft(true);
    else setSubmitting(true);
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
          phaseType: Number(phaseType) || 1,
          roofType: roofType.trim() || null,
          monthlyBillBefore: monthlyBillBefore ? Number(monthlyBillBefore) : null,
          quotedPrice: quotedPrice ? Number(quotedPrice) : null,
          extraSiteCost: extraSiteCost ? Number(extraSiteCost) : 0,
          bankName: bankName.trim() || null,
          inverterBrand: inverterBrand.trim() || null,
          inverterModel: inverterModel.trim() || null,
          panelBrand: panelBrand.trim() || null,
          panelWatt: panelWatt ? Number(panelWatt) : null,
          panelCount: panelCount ? Number(panelCount) : null,
          batterySizeKwh: batterySizeKwh ? Number(batterySizeKwh) : 0,
          ratingDocument,
          ratingInstall,
          ratingAfterSales,
          reviewComment: reviewComment.trim() || null,
          isDraft: asDraft,
          consentAccepted: asDraft ? false : consentAccepted,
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
      setSavingDraft(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await submitEntry(false);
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
            เพื่อให้คุณกลับมาอัปเดตสถานะโครงการและป้องกันสแปมข้อมูล (รองรับ Google Login)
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
                <div className="rounded-xl border border-[#E2DFD5] bg-white px-3.5 py-2.5 text-xs font-medium text-[#14171A]">
                  <SearchableSelect
                    value={province}
                    onChange={handleProvinceChange}
                    options={THAI_PROVINCES.map((p) => ({ value: p, label: p }))}
                    searchPlaceholder="พิมพ์ชื่อจังหวัด..."
                  />
                </div>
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
                        onChange={() => {
                          setUtility(u);
                          setVendorId("");
                          setSelectedVendor(null);
                        }}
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
                  {getStageOrder(fundingType).map((st) => (
                    <option key={st} value={st}>
                      {getStageLabel(st, fundingType)}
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
                  ผู้รับเหมาที่เลือก ({utility}) — กดเลือกจากรายการด้านล่าง (หรือข้ามได้)
                </label>

                {selectedVendor ? (
                  <div className="flex items-center justify-between rounded-2xl border border-[#0D8A72] bg-[#EAF8F2] px-4 py-3">
                    <div>
                      <span className="inline-flex items-center gap-1 font-bold text-[#0D8A72]">
                        <Check className="h-3.5 w-3.5" />
                        [{selectedVendor.utility} #{selectedVendor.rawCode}]{" "}
                        {selectedVendor.nameTh}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVendor(null);
                        setVendorId("");
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:text-rose-600"
                    >
                      <X className="h-3 w-3" />
                      เปลี่ยน
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        value={vendorSearch}
                        onChange={(e) => setVendorSearch(e.target.value)}
                        placeholder="พิมพ์ชื่อบริษัท หรือเลขทะเบียน เช่น 00665..."
                        className="w-full rounded-xl border border-[#E2DFD5] py-2.5 pr-3.5 pl-9 focus:border-[#0D8A72] focus:outline-none"
                      />
                    </div>
                    <div className="max-h-44 divide-y divide-[#F2EFE8] overflow-y-auto rounded-xl border border-[#E2DFD5] bg-[#FAF9F5]">
                      {vendorOptions.length === 0 ? (
                        <p className="p-3 text-center text-[11px] text-slate-400">
                          ไม่พบผู้รับเหมาที่ตรงกับคำค้น
                        </p>
                      ) : (
                        vendorOptions.map((v) => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() => {
                              setSelectedVendor(v);
                              setVendorId(v.id);
                            }}
                            className="flex w-full items-center justify-between px-3.5 py-2 text-left hover:bg-white"
                          >
                            <span className="truncate font-medium text-[#14171A]">
                              <span className="mr-1.5 text-[11px] font-semibold text-[#0D8A72]">
                                #{v.rawCode}
                              </span>
                              {v.nameTh}
                            </span>
                            <span className="ml-2 shrink-0 text-[10px] text-slate-400">
                              เลือก →
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block font-medium text-slate-700">
                  รูปแบบการจ่ายเงิน / เงื่อนไขโครงการ
                </label>
                <select
                  value={fundingType}
                  onChange={(e) => {
                    const nextFunding = e.target.value;
                    setFundingType(nextFunding);
                    if (
                      nextFunding !== "BANK_LOAN" &&
                      (currentStage === "LOAN_APPLIED" || currentStage === "LOAN_APPROVED")
                    ) {
                      setCurrentStage("RIGHT_APPROVED");
                    }
                  }}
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
                    ธนาคารที่กู้ (ดอกเบี้ย 2.50% นาน 7–9 ปี)
                  </label>
                  <input
                    type="text"
                    list="bank-list"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    placeholder="เลือกหรือพิมพ์ชื่อธนาคาร..."
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                  <datalist id="bank-list">
                    <option value="ธนาคารออมสิน" />
                    <option value="ธนาคารอาคารสงเคราะห์ (ธอส.)" />
                    <option value="ธ.ก.ส." />
                    <option value="ธนาคารอิสลามแห่งประเทศไทย (ธอท.)" />
                  </datalist>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ราคาใบเสนอราคาสุทธิ (บาท)
                  </label>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={quotedPrice}
                    onChange={(e) => setQuotedPrice(e.target.value)}
                    placeholder="เช่น 135000"
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                  {netAfterSubsidy !== null && (
                    <p className="mt-1 text-[11px] text-[#0D8A72]">
                      จ่ายจริงหลังหักรัฐช่วย 75,000 ≈{" "}
                      <b>{formatBaht(netAfterSubsidy)}</b>
                    </p>
                  )}
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ค่าใช้จ่ายหน้างานเพิ่มเติม (บาท)
                  </label>
                  <input
                    type="number"
                    min={0}
                    inputMode="numeric"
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
                    ขนาดติดตั้ง (3 – 10 kWp)
                  </label>
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {QUICK_SIZES.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setSolarSizeKwp(sz)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          solarSizeKwp === sz
                            ? "bg-[#0D8A72] text-white"
                            : "bg-[#F3F2EC] text-slate-600 hover:bg-[#E7E4DA]"
                        }`}
                      >
                        {sz} kWp
                      </button>
                    ))}
                  </div>
                  <input
                    type="number"
                    step="0.1"
                    min={1}
                    max={20}
                    inputMode="decimal"
                    value={solarSizeKwp}
                    onChange={(e) => setSolarSizeKwp(e.target.value)}
                    placeholder="หรือพิมพ์ตัวเลข เช่น 5.0"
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
                    list="inverter-brands"
                    value={inverterBrand}
                    onChange={(e) => setInverterBrand(e.target.value)}
                    placeholder="เลือกหรือพิมพ์ยี่ห้อ..."
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                  <datalist id="inverter-brands">
                    {INVERTER_BRANDS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    รุ่น Inverter (ไม่บังคับ)
                  </label>
                  <input
                    type="text"
                    value={inverterModel}
                    onChange={(e) => setInverterModel(e.target.value)}
                    placeholder="เช่น SUN2000-5KTL"
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ยี่ห้อแผงโซลาร์
                  </label>
                  <input
                    type="text"
                    list="panel-brands"
                    value={panelBrand}
                    onChange={(e) => setPanelBrand(e.target.value)}
                    placeholder="เลือกหรือพิมพ์ยี่ห้อ..."
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                  <datalist id="panel-brands">
                    {PANEL_BRANDS.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    จำนวนแผง (แผ่น)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    inputMode="numeric"
                    value={panelCount}
                    onChange={(e) => setPanelCount(e.target.value)}
                    placeholder="เช่น 8 หรือ 10"
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    วัตต์ต่อแผง (W)
                  </label>
                  <input
                    type="number"
                    min={100}
                    max={1000}
                    inputMode="numeric"
                    value={panelWatt}
                    onChange={(e) => setPanelWatt(e.target.value)}
                    placeholder="เช่น 550 หรือ 585"
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ระบบไฟฟ้าบ้าน
                  </label>
                  <select
                    value={phaseType}
                    onChange={(e) => setPhaseType(e.target.value)}
                    className="w-full rounded-xl border border-[#E2DFD5] bg-white px-3.5 py-2.5"
                  >
                    <option value="1">1 เฟส</option>
                    <option value="3">3 เฟส</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    ประเภทหลังคา
                  </label>
                  <input
                    type="text"
                    list="roof-types"
                    value={roofType}
                    onChange={(e) => setRoofType(e.target.value)}
                    placeholder="เมทัลชีท / ซีแพค"
                    className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                  />
                  <datalist id="roof-types">
                    <option value="เมทัลชีท" />
                    <option value="ซีแพค (กระเบื้องคอนกรีต)" />
                    <option value="ลอนคู่" />
                    <option value="ดาดฟ้าคอนกรีต" />
                  </datalist>
                </div>
                <div>
                  <label className="mb-1.5 block font-medium text-slate-700">
                    {systemType === "HYBRID_WITH_BATTERY"
                      ? "ขนาดแบต (kWh)"
                      : "ค่าไฟก่อนติด (บ./เดือน)"}
                  </label>
                  {systemType === "HYBRID_WITH_BATTERY" ? (
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      value={batterySizeKwh}
                      onChange={(e) => setBatterySizeKwh(e.target.value)}
                      placeholder="เช่น 5 หรือ 10"
                      className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                    />
                  ) : (
                    <input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      value={monthlyBillBefore}
                      onChange={(e) => setMonthlyBillBefore(e.target.value)}
                      placeholder="เช่น 4500"
                      className="w-full rounded-xl border border-[#E2DFD5] px-3.5 py-2.5"
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <StarPicker
                  label="เดินเอกสาร"
                  value={ratingDocument}
                  onChange={setRatingDocument}
                />
                <StarPicker
                  label="งานติดตั้ง"
                  value={ratingInstall}
                  onChange={setRatingInstall}
                />
                <StarPicker
                  label="หลังการขาย"
                  value={ratingAfterSales}
                  onChange={setRatingAfterSales}
                />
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

              <div className="rounded-2xl border border-[#EAE7DE] bg-[#FAF9F5] p-4 text-[11px] leading-relaxed text-slate-600">
                <p className="font-bold text-[#14171A]">
                  ข้อตกลงในการเปิดเผยข้อมูล (PDPA)
                </p>
                <p className="mt-1">
                  หากเลือก <strong>&quot;แชร์สู่สาธารณะ&quot;</strong> ข้อมูลจังหวัด สเปกอุปกรณ์
                  ราคา ผู้รับเหมา และรีวิวจะถูกแสดงบนหน้าฟีดและนำไปคำนวณสถิติรวม
                  โดยระบบจะปิดบังชื่อของคุณเป็นอักษรย่อ (เช่น ส***ย) และไม่เปิดเผยอีเมล
                  (หรือสามารถกด <strong>&quot;บันทึกเป็นฉบับร่าง&quot;</strong> เพื่อเก็บไว้ดูส่วนตัวก่อนได้)
                </p>
                <label className="mt-3 flex cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={consentAccepted}
                    onChange={(e) => setConsentAccepted(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#0D8A72]"
                  />
                  <span>
                    ข้าพเจ้ายินยอมให้เปิดเผยข้อมูลนี้สู่สาธารณะตามข้อตกลงข้างต้น
                    ยืนยันว่าเป็นความจริงจากประสบการณ์ตรง และยอมรับ{" "}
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
                      นโยบายความเป็นส่วนตัว
                    </Link>
                  </span>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="rounded-full border border-[#E2DFD5] px-5 py-2.5 font-medium text-slate-700"
                >
                  ← ย้อนกลับ
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={savingDraft || submitting}
                    onClick={() => submitEntry(true)}
                    className="rounded-full border border-[#E2DFD5] bg-white px-5 py-2.5 font-semibold text-[#14171A] hover:bg-[#FAF9F5] disabled:opacity-50"
                  >
                    {savingDraft ? "กำลังบันทึก..." : "บันทึกเป็นฉบับร่าง (ส่วนตัว)"}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || savingDraft}
                    className="rounded-full bg-[#0D8A72] px-6 py-2.5 font-semibold text-white hover:bg-[#0A735F] disabled:opacity-50"
                  >
                    {submitting ? "กำลังแชร์..." : "แชร์สู่สาธารณะ"}
                  </button>
                </div>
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
