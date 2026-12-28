import fs from "node:fs/promises";
import path from "node:path";
import { PrismaClient, UtilityProvider } from "@prisma/client";

const prisma = new PrismaClient();

interface RawVendor {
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

function normalizeTaxId(taxId: string | null): string | null {
  if (!taxId) return null;
  const digits = taxId.replace(/\D/g, "");
  return digits.length > 0 ? digits : null;
}

async function main() {
  const dataPath = path.resolve(import.meta.dir, "data/vendors.json");
  const raw = await fs.readFile(dataPath, "utf8");
  const parsed = JSON.parse(raw) as { vendors: RawVendor[] };
  const vendors = parsed.vendors;

  console.log(`Seeding ${vendors.length} vendors into PostgreSQL...`);

  const batchSize = 100;
  let processed = 0;

  for (let i = 0; i < vendors.length; i += batchSize) {
    const batch = vendors.slice(i, i + batchSize);
    await prisma.$transaction(
      batch.map((v) =>
        prisma.vendor.upsert({
          where: { vendorCode: v.vendorCode },
          update: {
            rawCode: v.rawCode,
            utility: v.utility === "MEA" ? UtilityProvider.MEA : UtilityProvider.PEA,
            nameTh: v.nameTh,
            taxId: normalizeTaxId(v.taxId),
            province: v.province,
            address: v.address,
            provinces: v.provinces ?? [],
            phone: v.phone,
            email: v.email,
            contactName: v.contactName,
            installSizes: v.installSizes ?? [],
            selectionCount: v.selectionCount,
            isActive: true,
          },
          create: {
            vendorCode: v.vendorCode,
            rawCode: v.rawCode,
            utility: v.utility === "MEA" ? UtilityProvider.MEA : UtilityProvider.PEA,
            nameTh: v.nameTh,
            taxId: normalizeTaxId(v.taxId),
            province: v.province,
            address: v.address,
            provinces: v.provinces ?? [],
            phone: v.phone,
            email: v.email,
            contactName: v.contactName,
            installSizes: v.installSizes ?? [],
            selectionCount: v.selectionCount,
            isActive: true,
          },
        })
      )
    );
    processed += batch.length;
    console.log(`  Upserted ${processed}/${vendors.length}`);
  }

  const totalInDb = await prisma.vendor.count();
  const meaCount = await prisma.vendor.count({ where: { utility: UtilityProvider.MEA } });
  const peaCount = await prisma.vendor.count({ where: { utility: UtilityProvider.PEA } });

  console.log(`Seed completed! Total in DB: ${totalInDb} (MEA: ${meaCount}, PEA: ${peaCount})`);
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
