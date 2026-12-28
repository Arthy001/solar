import Link from "next/link";
import { Check } from "lucide-react";

interface FundingItem {
  fundingType: string | null;
  count: number;
}

const CARDS = [
  {
    key: "NO_LOAN_DIRECT_VENDOR",
    badge: "3–4.99 kWp",
    tag: "ไม่ต้องสำรองจ่าย",
    bg: "bg-[#EEF6FB]",
    title: "รัฐจ่ายตรงผู้รับเหมา",
    amount: "฿75,000",
    amountSub: "หักลบจากยอดติดตั้งได้เลย",
    points: ["ไม่กู้ธนาคาร", "ลดภาระเงินก้อนแรก", "จ่ายเฉพาะส่วนต่าง"],
    footerTitle: "เหมาะกับบ้านใช้ไฟกลางวัน",
    footerDesc: "ขนาดไม่เกิน 4.99 kWp ที่ผู้รับเหมาหักส่วนสนับสนุนให้ทันที",
  },
  {
    key: "NO_LOAN_PROMPTPAY",
    badge: "5–10 kWp",
    tag: "พร้อมเพย์",
    bg: "bg-[#FDF0F3]",
    title: "สำรองจ่าย รอรับคืน",
    amount: "฿75,000",
    amountSub: "โอนคืนเข้าพร้อมเพย์หลัง COD",
    points: ["ไม่ติดภาระดอกเบี้ย", "ติดตั้งขนาดใหญ่ 5–10 kWp", "รับเงินตรงเข้าบัญชี"],
    footerTitle: "เหมาะกับบ้านใช้ไฟเยอะ",
    footerDesc: "ลูกค้าสำรองจ่ายเต็มก่อน แล้วรอรับเงินสนับสนุนคืนภายหลัง",
  },
  {
    key: "BANK_LOAN",
    badge: "3–10 kWp",
    tag: "สินเชื่อสีเขียว",
    bg: "bg-[#FDF6DF]",
    title: "กู้ธนาคาร รัฐช่วยตัดหนี้",
    amount: "฿75,000",
    amountSub: "รัฐโอนตรงเข้าธนาคารตัดยอด",
    points: ["ออมสิน / ธอส. / ธ.ก.ส. / ธอท.", "ดอกเบี้ยพิเศษ 2.50% ผ่อน 7–9 ปี", "ยื่นกู้ภายใน 31 ก.ค. 2570"],
    footerTitle: "เน้นผ่อนสบายรายเดือน",
    footerDesc: "เงินสนับสนุน 75,000 บาท จะถูกโอนไปลดยอดเงินต้นกับธนาคาร",
  },
  {
    key: "VENDOR_ADVANCE",
    badge: "โปรโมชันช่าง",
    tag: "5kW+ พิเศษ",
    bg: "bg-[#EAF8F2]",
    title: "ผู้รับเหมาสำรองให้ก่อน",
    amount: "0 บ.",
    amountSub: "ไม่ต้องควักส่วน 75,000.- ก่อน",
    points: ["ติดชุด 5 kWp+ ไม่ต้องรอ", "ผู้รับเหมาออกหน้าให้ก่อน", "เช็กรีวิวจริงในเว็บนี้"],
    footerTitle: "โปรฯ พิเศษเฉพาะบางเจ้า",
    footerDesc: "ผู้รับเหมาบางรายยอมสำรองส่วน 75,000 ให้ก่อนแม้ติดขนาด 5 kW+",
  },
];

export function PastelFundingCards({
  byFundingType,
}: {
  byFundingType: FundingItem[];
}) {
  const countMap = new Map<string, number>();
  for (const item of byFundingType) {
    if (item.fundingType) countMap.set(item.fundingType, item.count);
  }

  return (
    <section className="py-4">
      <div className="mb-8 text-center">
        <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
          Funding &amp; Conditions
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#14171A] sm:text-3xl">
          4 รูปแบบการเงิน{" "}
          <span className="mint-highlight">ในโครงการโซลาร์ภาคประชาชน</span>
        </h2>
        <p className="mt-2 text-xs text-slate-500 sm:text-sm">
          ดูสัดส่วนข้อมูลจริงจากผู้ใช้งาน เพื่อเลือกเงื่อนไขที่เหมาะกับงบประมาณและขนาดบ้านของคุณ
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CARDS.map((card) => {
          const count = countMap.get(card.key) ?? 0;
          return (
            <div key={card.key} className="flex flex-col">
              <div
                className={`flex flex-1 flex-col justify-between rounded-2xl p-5 ${card.bg}`}
              >
                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-500">{card.badge}</span>
                    <span className="rounded-full bg-white/80 px-2 py-0.5 font-semibold text-slate-700">
                      {card.tag}
                    </span>
                  </div>

                  <p className="mt-4 text-2xl font-bold tabular-nums text-[#14171A]">
                    {card.amount}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    {card.amountSub}
                  </p>

                  <div className="mt-4 space-y-2 border-t border-black/5 pt-3 text-xs text-slate-700">
                    {card.points.map((pt) => (
                      <div key={pt} className="flex items-center gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#0D8A72] text-white">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                        <span>{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Link
                  href={`/submit?fundingType=${card.key}`}
                  className="mt-5 block w-full rounded-full bg-white py-2 text-center text-xs font-semibold text-[#14171A] shadow-2xs transition-colors hover:bg-[#0D8A72] hover:text-white"
                >
                  มี {count} เคสในระบบ • แชร์เคสนี้
                </Link>
              </div>

              <div className="mt-3 px-1">
                <p className="text-xs font-bold text-[#14171A]">
                  {card.title}
                </p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                  {card.footerDesc}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
