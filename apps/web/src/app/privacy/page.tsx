import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "นโยบายความเป็นส่วนตัวและความยินยอม (PDPA) | SolarTracker",
  description:
    "นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA) ของ Solar People Tracker ไม่เก็บสลิป เอกสารส่วนตัว หรือพิกัดบ้าน พร้อมสิทธิในการลบข้อมูล",
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="rounded-3xl border border-[#E9E7E0] bg-white p-6 sm:p-10">
        <p className="text-[11px] font-semibold tracking-widest text-[#0D8A72] uppercase">
          Privacy Policy &amp; PDPA Consent
        </p>
        <h1 className="mt-2 text-2xl font-bold text-[#14171A] sm:text-3xl">
          ข้อตกลงความเป็นส่วนตัวและความยินยอม
        </h1>
        <p className="mt-2 text-xs text-slate-500">
          อัปเดตล่าสุด: 29 ธันวาคม 2569
        </p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section className="rounded-2xl border border-[#E9E7E0] bg-[#EAF8F2] p-4">
            <h2 className="font-bold text-[#0E6B58]">
              หลักการสำคัญ: เก็บข้อมูลเท่าที่จำเป็น (Data Minimization)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              แพลตฟอร์มถูกออกแบบมาเพื่อความปลอดภัยด้าน PDPA:{" "}
              <strong>
                ไม่มีการอัปโหลดรูปภาพบัตรประชาชน สัญญา ใบเสร็จ หรือพิกัด GPS
                ของบ้านผู้ใช้งาน
              </strong>{" "}
              แผนที่บนเว็บไซต์แสดงผลรวมระดับจังหวัดเท่านั้น
            </p>
          </section>

          <section>
            <h2 className="font-bold text-[#14171A]">
              1. ข้อมูลที่เราจัดเก็บและวัตถุประสงค์
            </h2>
            <ul className="mt-1.5 list-disc space-y-1.5 pl-5 text-xs text-slate-600">
              <li>
                <strong>ข้อมูลบัญชีผู้ใช้:</strong> อีเมลและชื่อที่ใช้แสดงผล
                (จากการสมัครสมาชิกหรือ Google Login) ใช้เพื่อยืนยันตัวตน
                จำกัดโควตาสแปม และให้คุณกลับมาแก้ไข/อัปเดตสถานะโครงการของตัวเองได้
              </li>
              <li>
                <strong>ข้อมูลโครงการโซลาร์:</strong> จังหวัด เขตการไฟฟ้า
                ขนาดติดตั้ง ราคาอ้างอิง เงื่อนไขการเงิน สถานะโครงการ และรีวิว
                ใช้เพื่อสรุปเป็นสถิติสาธารณะ
              </li>
              <li>
                <strong>การปกปิดตัวตนสาธารณะ (PDPA Masking):</strong>{" "}
                ในหน้าเว็บสาธารณะและ API จะไม่แสดงอีเมลหรือรหัสผู้ใช้จริง
                และจะปิดบังชื่อที่แสดงผลบางส่วนเสมอ (เช่น{" "}
                <code>สมชาย → ส***ย</code>)
              </li>
            </ul>
          </section>

          <section>
            <h2 className="font-bold text-[#14171A]">
              2. คุกกี้และความปลอดภัย (Cookies &amp; Security)
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              ระบบใช้ HTTP-Only Session Cookie ที่จำเป็นต่อการเข้าสู่ระบบเท่านั้น
              และใช้การจำกัดอัตราการยิงคำขอ (Rate Limiting) ต่อ IP
              เพื่อป้องกันบอตและการโจมตีระบบ
            </p>
          </section>

          <section>
            <h2 className="font-bold text-[#14171A]">
              3. สิทธิของเจ้าของข้อมูลในการแก้ไขและลบข้อมูล
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              ผู้ใช้งานสามารถเข้าไปที่หน้า{" "}
              <Link
                href="/my-submissions"
                className="font-semibold text-[#0D8A72] underline"
              >
                รายการของฉัน
              </Link>{" "}
              เพื่อแก้ไข อัปเดตสถานะ หรือกดปุ่ม <strong>&quot;ลบรายการ&quot;</strong>{" "}
              เพื่อลบข้อมูลสำรวจและรีวิวของตนเองออกจากฐานข้อมูลได้ทันทีตลอดเวลา
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-[#F2EFE8] pt-5 text-xs">
          <Link
            href="/terms"
            className="font-semibold text-[#0D8A72] hover:underline"
          >
            อ่านข้อกำหนดการใช้งาน →
          </Link>
          <Link href="/" className="text-slate-500 hover:text-[#14171A]">
            กลับหน้าหลัก
          </Link>
        </div>
      </div>
    </div>
  );
}
