import type { Metadata } from "next";
import Link from "next/link";
import { Noto_Sans_Thai, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const notoSansThai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-thai",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  title: "SolarTracker | สำรวจผู้รับเหมาและราคาจริง โซลาร์ภาคประชาชน",
  description:
    "แพลตฟอร์มรวบรวมข้อมูลราคาจริง รูปแบบการเงิน ไทม์ไลน์สถานะ และรีวิวผู้รับเหมาโครงการโซลาร์ภาคประชาชน (MEA / PEA)",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="th" className={`${notoSansThai.variable} ${jakarta.variable}`}>
      <body
        className="min-h-screen bg-[#FAF9F5] text-[#14171A] antialiased"
        style={{ fontFamily: "var(--font-thai), var(--font-sans), sans-serif" }}
      >
        <Navbar />
        <main>{children}</main>
        <footer className="mt-20 border-t border-[#E9E7E0] bg-[#FAF9F5] py-12 text-xs text-slate-500">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-8 md:grid-cols-5">
              <div className="col-span-2">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 text-sm font-bold text-[#14171A]"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#0D8A72] text-[11px] font-bold text-white">
                    S
                  </span>
                  <span>SolarTracker</span>
                </Link>
                <p className="mt-3 max-w-xs leading-relaxed text-slate-500">
                  แพลตฟอร์มรวบรวมข้อมูลผู้รับเหมา ราคาจริง และสถานะโครงการโซลาร์ภาคประชาชน
                  โดยไม่จัดเก็บเอกสารส่วนบุคคล
                </p>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-[#14171A]">สำรวจข้อมูล</p>
                <div className="flex flex-col gap-1.5">
                  <Link href="/" className="hover:text-[#0D8A72]">
                    ภาพรวมและแผนที่ 77 จังหวัด
                  </Link>
                  <Link href="/vendors" className="hover:text-[#0D8A72]">
                    ผู้รับเหมาทั้งหมด 1,713 ราย
                  </Link>
                  <Link href="/vendors?utility=MEA" className="hover:text-[#0D8A72]">
                    เขตนครหลวง (MEA)
                  </Link>
                  <Link href="/vendors?utility=PEA" className="hover:text-[#0D8A72]">
                    เขตภูมิภาค (PEA)
                  </Link>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-[#14171A]">ผู้ใช้งาน</p>
                <div className="flex flex-col gap-1.5">
                  <Link href="/submit" className="hover:text-[#0D8A72]">
                    แชร์ข้อมูลโครงการ
                  </Link>
                  <Link href="/my-submissions" className="hover:text-[#0D8A72]">
                    ติดตามสถานะของฉัน
                  </Link>
                  <Link href="/login" className="hover:text-[#0D8A72]">
                    เข้าสู่ระบบ / สมัครสมาชิก
                  </Link>
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-semibold text-[#14171A]">แหล่งอ้างอิงรัฐ</p>
                <div className="flex flex-col gap-1.5">
                  <a
                    href="https://peoplesolar.mea.or.th/vendor"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#0D8A72]"
                  >
                    กฟน. (MEA)
                  </a>
                  <a
                    href="https://peoplesolar.pea.co.th/vendors"
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-[#0D8A72]"
                  >
                    กฟภ. (PEA)
                  </a>
                </div>
              </div>
            </div>

            <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[#E9E7E0] pt-6 sm:flex-row sm:items-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#EFECE4] px-3 py-1.5 text-[11px] font-medium text-slate-700">
                <span className="h-2 w-2 rounded-full bg-[#0D8A72]" />
                <span>ข้อมูลผู้รับเหมา กฟน. 865 / กฟภ. 848 ราย พร้อมใช้งาน</span>
              </div>
              <p className="text-[11px] text-slate-400">
                © 2026 Solar People Tracker — ข้อมูลจากภาคประชาชน (PDPA-Safe)
              </p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
