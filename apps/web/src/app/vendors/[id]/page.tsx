import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { API_URL } from "@/lib/api";
import { formatBaht } from "@/lib/constants";
import {
  VendorDetailClient,
  type VendorDetailResponse,
} from "./VendorDetailClient";

export const dynamic = "force-dynamic";

async function getVendorDetail(id: string): Promise<VendorDetailResponse | null> {
  try {
    const res = await fetch(`${API_URL}/api/vendors/${encodeURIComponent(id)}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as VendorDetailResponse;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = await getVendorDetail(id);
  if (!data) {
    return { title: "ไม่พบข้อมูลผู้รับเหมา" };
  }

  const { vendor, stats } = data;
  const utilityLabel = vendor.utility === "MEA" ? "กฟน. (MEA)" : "กฟภ. (PEA)";
  const avgPriceText = stats.avgQuotedPrice
    ? ` ราคาเฉลี่ย ${formatBaht(stats.avgQuotedPrice)}`
    : "";
  const description = `${vendor.nameTh} ผู้รับเหมาขึ้นทะเบียน ${utilityLabel} เลขทะเบียน ${vendor.rawCode} (${vendor.province || "ประเทศไทย"})${avgPriceText} ดูรีวิวจากผู้ติดโซลาร์ภาคประชาชนจริง (${stats.totalSubmissions} เคส)`;

  return {
    title: `${vendor.nameTh} (${vendor.utility} #${vendor.rawCode}) รีวิวและราคา`,
    description,
    alternates: {
      canonical: `/vendors/${vendor.vendorCode}`,
    },
    openGraph: {
      title: `${vendor.nameTh} | รีวิวผู้รับเหมาโซลาร์ภาคประชาชน`,
      description,
      url: `/vendors/${vendor.vendorCode}`,
    },
  };
}

export default async function VendorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getVendorDetail(id);
  if (!data) {
    notFound();
  }

  const { vendor, stats } = data;
  const ratingValues = [
    stats.avgRatingDocument,
    stats.avgRatingInstall,
    stats.avgRatingAfterSales,
  ].filter((n): n is number => typeof n === "number");
  const avgRating =
    ratingValues.length > 0
      ? Math.round(
          (ratingValues.reduce((a, b) => a + b, 0) / ratingValues.length) * 10
        ) / 10
      : null;

  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: vendor.nameTh,
    telephone: vendor.phone || undefined,
    email: vendor.email || undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: vendor.address || undefined,
      addressRegion: vendor.province || undefined,
      addressCountry: "TH",
    },
    ...(avgRating && stats.totalSubmissions > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avgRating,
            reviewCount: stats.totalSubmissions,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <VendorDetailClient data={data} />
    </>
  );
}
