export const SOLAR_FAQS = [
  {
    q: "โครงการโซลาร์ภาคประชาชน ได้เงินสนับสนุนเท่าไร และติดตั้งขนาดกี่ kWp?",
    a: "ภาครัฐสนับสนุนค่าติดตั้งโซลาร์รูฟท็อปสูงสุดไม่เกิน 75,000 บาทต่อครัวเรือน สำหรับขนาดติดตั้งระหว่าง 3 – 10 kWp โดยมีทั้งรูปแบบไม่กู้เงิน (3–4.99 kWp รัฐจ่ายตรงให้ผู้รับเหมา / 5–10 kWp สำรองจ่ายแล้วรับคืนพร้อมเพย์) และรูปแบบกู้ธนาคาร (ออมสิน, ธอส., ธ.ก.ส.)",
  },
  {
    q: "กรณีไหนบ้างที่ 'ไม่ต้องสำรองจ่าย' ส่วน 75,000 บาท?",
    a: "1) ติดตั้งขนาด 3 – 4.99 kWp แบบไม่กู้ธนาคาร ซึ่งรัฐจ่ายตรงให้ผู้รับเหมา หรือ 2) ติดตั้งชุด 5 kW+ กับผู้รับเหมาที่มีโปรโมชันสำรองส่วน 75,000 บาทให้ก่อน (VENDOR_ADVANCE) หรือ 3) กู้สินเชื่อสีเขียวกับธนาคารที่ร่วมโครงการ",
  },
  {
    q: "MEA (กฟน.) กับ PEA (กฟภ.) ต่างกันอย่างไร ต้องดูผู้รับเหมาที่ไหน?",
    a: "บ้านที่อยู่ในกรุงเทพฯ นนทบุรี และสมุทรปราการ อยู่ในเขต กฟน. (MEA) ส่วน 74 จังหวัดที่เหลืออยู่ในเขต กฟภ. (PEA) โดยผู้รับเหมาที่ขึ้นทะเบียนกับทั้ง 2 การไฟฟ้าจะมีเลขทะเบียนแยกกันคนละชุด เว็บไซต์ SolarTracker ได้รวมทั้ง 1,713 รายมาให้ค้นหาและเทียบรีวิวในที่เดียว",
  },
  {
    q: "ขนานไฟอย่างเดียว กับ ขนานไฟ + ขายไฟคืน 2.20 บ./หน่วย ค่าธรรมเนียมต่างกันไหม?",
    a: "ต่างกันครับ แบบขนานไฟอย่างเดียวมีค่าธรรมเนียมการไฟฟ้าประมาณ 535 บาท ส่วนแบบขนานไฟพร้อมขายไฟคืนอัตรา 2.20 บาท/หน่วย จะมีค่าธรรมเนียมปรับเปลี่ยน/ตรวจสอบมิเตอร์ประมาณ 2,140 บาท",
  },
  {
    q: "เว็บนี้ปลอดภัยด้าน PDPA หรือไม่ เก็บสลิปหรือเอกสารส่วนตัวไหม?",
    a: "ไม่เก็บครับ ระบบถูกออกแบบให้ไม่รับอัปโหลดรูปภาพบัตรประชาชน สัญญา ใบเสร็จ หรือพิกัด GPS ของบ้าน และชื่อผู้รีวิวที่แสดงต่อสาธารณะจะถูกปิดบังบางส่วน (เช่น สมชาย → ส***ย) เสมอ",
  },
];

export function FaqSection() {
  return (
    <section className="rounded-3xl border border-[#E9E7E0] bg-white p-6 sm:p-10">
      <div className="max-w-2xl">
        <p className="text-[11px] font-semibold tracking-widest text-slate-400 uppercase">
          Frequently Asked Questions
        </p>
        <h2 className="mt-2 text-2xl font-bold tracking-tight text-[#14171A] sm:text-3xl">
          คำถามที่พบบ่อย{" "}
          <span className="mint-highlight">โซลาร์ภาคประชาชน</span>
        </h2>
      </div>

      <div className="mt-6 divide-y divide-[#F2EFE8]">
        {SOLAR_FAQS.map((item) => (
          <details key={item.q} className="group py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-[#14171A]">
              <span>{item.q}</span>
              <span className="text-lg font-normal text-slate-400 transition-transform group-open:rotate-45">
                +
              </span>
            </summary>
            <p className="mt-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
              {item.a}
            </p>
          </details>
        ))}
      </div>
    </section>
  );
}
