export const MEA_PROVINCES = ["กรุงเทพมหานคร", "นนทบุรี", "สมุทรปราการ"];

export const FUNDING_LABELS: Record<string, string> = {
  NO_LOAN_DIRECT_VENDOR: "ไม่กู้ (3–4.99 kWp) ไม่ต้องสำรองจ่าย",
  NO_LOAN_PROMPTPAY: "ไม่กู้ (5–10 kWp) สำรองจ่าย รอคืนพร้อมเพย์",
  BANK_LOAN: "กู้ธนาคาร (รัฐโอนตัดยอดหนี้)",
  VENDOR_ADVANCE: "ผู้รับเหมาสำรองให้ก่อน (นอกเกณฑ์ 5kW+)",
};

export const FUNDING_SHORT_LABELS: Record<string, string> = {
  NO_LOAN_DIRECT_VENDOR: "ไม่ต้องสำรองจ่าย",
  NO_LOAN_PROMPTPAY: "สำรองจ่าย / พร้อมเพย์",
  BANK_LOAN: "กู้ธนาคาร",
  VENDOR_ADVANCE: "ผู้รับเหมาสำรองให้",
};

export const STAGE_LABELS: Record<string, string> = {
  REGISTERED: "ลงทะเบียนแล้ว",
  RIGHT_APPROVED: "อนุมัติสิทธิ์แล้ว",
  SELECTING_VENDOR: "กำลังเลือกผู้รับเหมา",
  LOAN_APPLIED: "ยื่นกู้ธนาคารแล้ว (รอผลสินเชื่อ)",
  LOAN_APPROVED: "อนุมัติสินเชื่อแล้ว",
  CONTRACT_SIGNED: "เซ็นสัญญาแล้ว",
  INSTALLING: "กำลังติดตั้ง",
  INSTALLED: "ติดตั้งเสร็จแล้ว",
  GRID_SUBMITTED: "ยื่นขนานไฟแล้ว",
  COD_COMPLETED: "ขายไฟ/ขนานไฟสำเร็จ",
  SUBSIDY_RECEIVED: "ได้รับเงิน 75,000 แล้ว",
  CANCELLED: "ยกเลิก",
};

export const STAGE_ORDER = [
  "REGISTERED",
  "RIGHT_APPROVED",
  "SELECTING_VENDOR",
  "LOAN_APPLIED",
  "LOAN_APPROVED",
  "CONTRACT_SIGNED",
  "INSTALLING",
  "INSTALLED",
  "GRID_SUBMITTED",
  "COD_COMPLETED",
  "SUBSIDY_RECEIVED",
  "CANCELLED",
] as const;

export const NON_LOAN_STAGE_ORDER = [
  "REGISTERED",
  "RIGHT_APPROVED",
  "SELECTING_VENDOR",
  "CONTRACT_SIGNED",
  "INSTALLING",
  "INSTALLED",
  "GRID_SUBMITTED",
  "COD_COMPLETED",
  "SUBSIDY_RECEIVED",
  "CANCELLED",
] as const;

export function getStageOrder(fundingType?: string | null) {
  return fundingType === "BANK_LOAN" ? STAGE_ORDER : NON_LOAN_STAGE_ORDER;
}

export function getStageLabel(stage: string, fundingType?: string | null): string {
  if (stage === "SUBSIDY_RECEIVED" && fundingType === "BANK_LOAN") {
    return "รัฐโอนตัดยอดหนี้ธนาคารแล้ว";
  }
  return STAGE_LABELS[stage] || stage;
}

export const SYSTEM_TYPE_LABELS: Record<string, string> = {
  ON_GRID: "On-Grid (มาตรฐาน)",
  HYBRID_NO_BATTERY: "Hybrid (ยังไม่ติดแบต)",
  HYBRID_WITH_BATTERY: "Hybrid + แบตเตอรี่",
  MICRO_INVERTER: "Micro Inverter",
};

export const CONNECTION_LABELS: Record<string, string> = {
  PARALLEL_ONLY: "ขนานไฟอย่างเดียว (ใช้เองภายในบ้าน)",
  PARALLEL_AND_SELL: "ขนานไฟ + ขายไฟส่วนเกิน 2.20 บ./หน่วย (ไม่เกิน 5 kW AC นาน 20 ปี • เปลี่ยน Smart Meter ฟรี)",
};

export function formatBaht(val: number | null | undefined): string {
  if (val === null || val === undefined) return "—";
  return `฿${val.toLocaleString("th-TH")}`;
}
