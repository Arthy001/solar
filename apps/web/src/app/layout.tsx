import type { Metadata } from "next";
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
  title: "Solar People Tracker | สำรวจผู้รับเหมาและสถานะโซลาร์ภาคประชาชน",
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
        className="min-h-screen bg-slate-50 text-slate-900 antialiased"
        style={{ fontFamily: "var(--font-thai), var(--font-sans), sans-serif" }}
      >
        <Navbar />
        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
        <footer className="mt-12 border-t border-slate-200 bg-white py-6 text-xs text-slate-500">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
            <p>
              Solar People Tracker — ข้อมูลจากภาคประชาชน (ไม่เก็บเอกสารส่วนตัว)
            </p>
            <p>อ้างอิงรายชื่อผู้รับเหมา กฟน. (MEA) และ กฟภ. (PEA)</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
