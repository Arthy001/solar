import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "ข้อกำหนดการใช้งาน | SolarTracker",
  description:
    "ข้อกำหนดและเงื่อนไขการใช้งานแพลตฟอร์ม Solar People Tracker กติกาการแบ่งปันข้อมูลและรีวิวผู้รับเหมาโซลาร์ภาคประชาชน",
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-[#E9E7E0] bg-white p-6 sm:p-10">
        <p className="text-[11px] font-semibold tracking-widest text-[#0D8A72] uppercase">
          Terms of Use
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#14171A] sm:text-3xl">
          ข้อกำหนดในการใช้งานแพลตฟอร์ม
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          อัปเดตล่าสุด: 29 ธันวาคม 2569
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section className="rounded-2xl border border-[#E9E7E0] bg-[#FAF9F5] p-4">
            <h2 className="font-bold text-[#14171A]">
              1. สถานะความเป็นอิสระของแพลตฟอร์ม (Disclaimer)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Solar People Tracker (solar.primenexttech.solutions)
              เป็นแพลตฟอร์มภาคประชาชนอิสระสำหรับรวบรวมข้อมูลสถิติ ราคาอ้างอิง
              และประสบการณ์การติดตั้งจริง{" "}
              <strong>
                ไม่ใช่เว็บไซต์ทางการและไม่มีส่วนเกี่ยวข้องกับ การไฟฟ้านครหลวง
                (MEA) หรือ การไฟฟ้าส่วนภูมิภาค (PEA)
              </strong>{" "}
              รายชื่อผู้รับเหมาเบื้องต้นอ้างอิงจากข้อมูลสาธารณะที่เผยแพร่บนเว็บไซต์โครงการของทั้งสองหน่วยงาน
            </p>
          </section>

          <section>
            <h2 className="font-bold text-[#14171A]">
              2. ความถูกต้องของข้อมูลและข้อจำกัดความรับผิด
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              ข้อมูลราคาใบเสนอราคา ค่าใช้จ่ายหน้างาน ระยะเวลาดำเนินงาน
              และคะแนนรีวิวทั้งหมดเกิดจากการกรอกข้อมูลของสมาชิกโดยไม่มีการบังคับแนบเอกสารสัญญา
              ผู้ใช้ควรใช้ข้อมูลเพื่อประกอบการเปรียบเทียบเบื้องต้นและตรวจสอบใบเสนอราคาตัวจริงกับผู้รับเหมาและการไฟฟ้าอีกครั้งก่อนตัดสินใจทำสัญญา
            </p>
          </section>

          <section>
            <h2 className="font-bold text-[#14171A]">
              3. กติกาการแบ่งปันข้อมูลและรีวิว (พ.ร.บ.คอมพิวเตอร์)
            </h2>
            <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-xs text-slate-600">
              <li>
                ข้อมูลที่ส่งเข้าสู่ระบบต้องเป็นประสบการณ์ตรงและข้อเท็จจริงของผู้ส่ง
                ห้ามสร้างบัญชีปลอมเพื่อปั่นคะแนนรีวิวหรือกลั่นแกล้งผู้รับเหมา
              </li>
              <li>
                ห้ามโพสต์ข้อความหมิ่นประมาท ใส่ร้ายโดยไม่มีมูล คำหยาบคาย
                หรือการโฆษณาชวนเชื่อ/แอบแฝงเบอร์โทรช่างที่ไม่ได้รับอนุญาต
              </li>
              <li>
                ห้ามแนบหรือพิมพ์ข้อมูลส่วนบุคคลของผู้อื่น เช่น ชื่อ-นามสกุลจริง
                เบอร์โทรส่วนตัวของผู้อื่น เลขบัตรประชาชน หรือที่อยู่บ้านชัดเจน
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-bold text-[#14171A]">
              4. สิทธิ์ในการกลั่นกรองและระงับข้อมูล
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              ผู้ดูแลระบบขอสงวนสิทธิ์ในการซ่อนหรือลบรายการที่ถูกรายงานว่าผิดปกติ
              เป็นสแปม หรือเข้าข่ายละเมิดข้อกำหนดโดยไม่ต้องแจ้งให้ทราบล่วงหน้า
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-[#F2EFE8] pt-5 text-xs">
          <Link
            href="/privacy"
            className="font-semibold text-[#0D8A72] hover:underline"
          >
            อ่านนโยบายความเป็นส่วนตัว (PDPA) →
          </Link>
          <Link href="/" className="text-slate-500 hover:text-[#14171A]">
            กลับหน้าหลัก
          </Link>
        </div>
      </div>
    </div>
  );
}
