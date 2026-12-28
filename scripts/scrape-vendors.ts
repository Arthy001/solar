import fs from "node:fs/promises";
import path from "node:path";

export interface ScrapedVendor {
  utility: "MEA" | "PEA";
  vendorCode: string;
  rawCode: string;
  nameTh: string;
  taxId: string | null;
  province: string | null;
  address: string | null;
  provinces: string[];
  phone: string | null;
  email: string | null;
  contactName: string | null;
  installSizes: string[];
  selectionCount: number | null;
}

const HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  "Accept-Language": "th-TH,th;q=0.9,en;q=0.8",
};

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x3A;/gi, ":")
    .replace(/&#x40;/gi, "@")
    .replace(/&#39;/g, "'");
}

function stripTags(html: string): string {
  return decodeHtml(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function parseMeaPage(html: string): ScrapedVendor[] {
  const cards = html.match(/<li class="vendor-card">[\s\S]*?<\/li>\s*(?=<li class="vendor-card">|<\/ul>)/g) || [];
  const results: ScrapedVendor[] = [];

  for (const card of cards) {
    const nameMatch = card.match(/<h3 class="vendor-option-name">([\s\S]*?)<\/h3>/);
    const codeMatch = card.match(/เลขทะเบียนผู้ให้บริการ\s*<b>([^<]+)<\/b>/);
    const taxMatch = card.match(/เลขทะเบียนนิติบุคคล\s*<b>([^<]+)<\/b>/);
    const provMatch = card.match(/<strong class="vendor-province-name">([\s\S]*?)<\/strong>/);
    const addrMatch = card.match(/<span class="vendor-address">([\s\S]*?)<\/span>/);
    const contactMatch = card.match(/<span class="visually-hidden">ผู้ติดต่อ\s*<\/span>([\s\S]*?)<\/span>/);

    const phones = [...card.matchAll(/href="tel[^"]*"[^>]*>[\s\S]*?<\/span>([^<]+)<\/a>/gi)]
      .map((m) => stripTags(m[1]))
      .filter(Boolean);

    const emailMatch = card.match(/href="mailto:[^"]*"[^>]*>[\s\S]*?<\/span>([^<]+)<\/a>/i);
    const sizes = [...card.matchAll(/<li class="vendor-size-chip">([\s\S]*?)<\/li>/g)]
      .map((m) => stripTags(m[1]))
      .filter(Boolean);

    const rawCode = codeMatch ? stripTags(codeMatch[1]) : "";
    const nameTh = nameMatch ? stripTags(nameMatch[1]) : "";
    if (!rawCode || !nameTh) continue;

    const province = provMatch ? stripTags(provMatch[1]) : null;
    results.push({
      utility: "MEA",
      vendorCode: `MEA-${rawCode}`,
      rawCode,
      nameTh,
      taxId: taxMatch ? stripTags(taxMatch[1]) : null,
      province,
      address: addrMatch ? stripTags(addrMatch[1]) : null,
      provinces: province ? [province] : [],
      phone: phones.length > 0 ? phones.join(", ") : null,
      email: emailMatch ? stripTags(emailMatch[1]) : null,
      contactName: contactMatch ? stripTags(contactMatch[1]) : null,
      installSizes: sizes,
      selectionCount: null,
    });
  }

  return results;
}

async function scrapeMEA(): Promise<ScrapedVendor[]> {
  console.log("Fetching MEA page 1...");
  const firstRes = await fetch("https://peoplesolar.mea.or.th/vendor?page=1", { headers: HEADERS });
  if (!firstRes.ok) throw new Error(`MEA page 1 failed: ${firstRes.status}`);
  const firstHtml = await firstRes.text();

  const pageInfoMatch = firstHtml.match(/หน้า\s*\d+\s*จาก\s*(\d+)/);
  const totalPages = pageInfoMatch ? parseInt(pageInfoMatch[1], 10) : 1;
  const seedMatch = firstHtml.match(/vendor(?:&#x3F;|\?)s(?:&#x3D;|=)(\d+)/);
  const seedParam = seedMatch ? `s=${seedMatch[1]}&` : "";
  console.log(`MEA totalPages: ${totalPages}, seed: ${seedMatch?.[1] ?? "none"}`);

  const all: ScrapedVendor[] = [...parseMeaPage(firstHtml)];

  // Fetch remaining pages in small batches using the same seed so order is deterministic
  const batchSize = 5;
  for (let start = 2; start <= totalPages; start += batchSize) {
    const pages = Array.from(
      { length: Math.min(batchSize, totalPages - start + 1) },
      (_, idx) => start + idx
    );
    const batchResults = await Promise.all(
      pages.map(async (page) => {
        const res = await fetch(`https://peoplesolar.mea.or.th/vendor?${seedParam}page=${page}`, { headers: HEADERS });
        if (!res.ok) throw new Error(`MEA page ${page} failed: ${res.status}`);
        const html = await res.text();
        return parseMeaPage(html);
      })
    );
    for (const items of batchResults) all.push(...items);
  }

  return all;
}

async function scrapePEA(): Promise<ScrapedVendor[]> {
  console.log("Fetching PEA page 1...");
  const firstRes = await fetch(`https://peoplesolar.pea.co.th/api/backend/v1/vendors?page=1&limit=20`, {
    headers: { ...HEADERS, Accept: "application/json" },
  });
  if (!firstRes.ok) throw new Error(`PEA page 1 failed: ${firstRes.status}`);
  const firstJson = await firstRes.json();

  const total = Number(firstJson.total ?? firstJson.meta?.total ?? 0);
  const pageSize = Array.isArray(firstJson.data) && firstJson.data.length > 0 ? firstJson.data.length : 20;
  const totalPages = Math.ceil(total / pageSize) || 1;
  console.log(`PEA total: ${total}, pageSize: ${pageSize}, totalPages: ${totalPages}`);

  const mapItem = (item: any): ScrapedVendor => {
    const rawCode = String(item.registrationNo || item.id || "").trim();
    return {
      utility: "PEA",
      vendorCode: `PEA-${rawCode}`,
      rawCode,
      nameTh: String(item.name || "").trim(),
      taxId: item.taxId ? String(item.taxId).trim() : null,
      province: item.province ? String(item.province).trim() : null,
      address: item.address ? String(item.address).trim() : null,
      provinces: Array.isArray(item.provinces) ? item.provinces : [],
      phone: item.phone ? String(item.phone).trim() : null,
      email: item.email ? String(item.email).trim() : null,
      contactName: null,
      installSizes: [],
      selectionCount: typeof item.selectionCount === "number" ? item.selectionCount : null,
    };
  };

  const all: ScrapedVendor[] = (firstJson.data || []).map(mapItem);

  const batchSize = 5;
  for (let start = 2; start <= totalPages; start += batchSize) {
    const pages = Array.from(
      { length: Math.min(batchSize, totalPages - start + 1) },
      (_, idx) => start + idx
    );
    const batchResults = await Promise.all(
      pages.map(async (page) => {
        const res = await fetch(`https://peoplesolar.pea.co.th/api/backend/v1/vendors?page=${page}&limit=${pageSize}`, {
          headers: { ...HEADERS, Accept: "application/json" },
        });
        if (!res.ok) throw new Error(`PEA page ${page} failed: ${res.status}`);
        const json = await res.json();
        return (json.data || []).map(mapItem);
      })
    );
    for (const items of batchResults) all.push(...items);
  }

  return all;
}

async function main() {
  const [meaVendors, peaVendors] = await Promise.all([scrapeMEA(), scrapePEA()]);
  const combined = [...meaVendors, ...peaVendors];

  const outPath = path.resolve(import.meta.dir, "../prisma/data/vendors.json");
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  await fs.writeFile(
    outPath,
    JSON.stringify(
      {
        scrapedAt: new Date().toISOString(),
        counts: {
          mea: meaVendors.length,
          pea: peaVendors.length,
          total: combined.length,
        },
        vendors: combined,
      },
      null,
      2
    ),
    "utf8"
  );

  console.log(`Saved ${combined.length} vendors (MEA: ${meaVendors.length}, PEA: ${peaVendors.length}) to ${outPath}`);
}

main().catch((err) => {
  console.error("Scrape failed:", err);
  process.exit(1);
});
