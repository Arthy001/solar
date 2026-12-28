import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "ฟีดประสบการณ์จริง โซลาร์ภาคประชาชน",
  description:
    "อ่านประสบการณ์จริงจากผู้ติดโซลาร์ภาคประชาชน MEA และ PEA ทั่วไทย เปรียบเทียบราคา ยี่ห้อ Inverter แผงโซลาร์ และระยะเวลารอเงินอุดหนุน 75,000 บาท",
  alternates: {
    canonical: "/feed",
  },
  openGraph: {
    title: "ฟีดประสบการณ์จริง โซลาร์ภาคประชาชน | SolarTracker",
    description:
      "รวมรีวิวและราคาติดตั้งจริงจากประชาชนในโครงการโซลาร์ภาคประชาชน 77 จังหวัด",
    url: "/feed",
  },
};

export default function FeedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
