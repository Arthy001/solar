import type { MetadataRoute } from "next";
import { API_URL } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL || "https://solar.primenexttech.solutions";

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${baseUrl}/feed`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/vendors`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/submit`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.3,
    },
  ];

  try {
    const res = await fetch(`${API_URL}/api/vendors/codes`, {
      cache: "no-store",
    });
    if (!res.ok) return staticRoutes;
    const data = (await res.json()) as {
      items?: { vendorCode: string; updatedAt: string }[];
    };
    const vendorRoutes: MetadataRoute.Sitemap = (data.items ?? []).map((v) => ({
      url: `${baseUrl}/vendors/${v.vendorCode}`,
      lastModified: new Date(v.updatedAt),
      changeFrequency: "weekly",
      priority: 0.8,
    }));
    return [...staticRoutes, ...vendorRoutes];
  } catch {
    return staticRoutes;
  }
}
