import {
  ConnectionType,
  FundingType,
  PrismaClient,
  ProjectStage,
  SolarSystemType,
  UtilityProvider,
} from "@prisma/client";

const prisma = new PrismaClient();

const TARGET_TOTAL = 1000;

const FIRST_NAMES = [
  "สมชาย", "วิภาดา", "ณัฐพงษ์", "กิตติศักดิ์", "อรทัย", "ธนากร", "ปิยะนุช",
  "ชัยวัฒน์", "สุภาพร", "เอกชัย", "นฤมล", "อนุชา", "กมลชนก", "ประเสริฐ",
  "วรัญญา", "พีรพล", "ศิริพร", "กษิดิศ", "รัตนาภรณ์", "จักรพงษ์", "พิมพ์ชนก",
  "ธนวัฒน์", "สุรชัย", "กัญญาณัฐ", "พงศธร", "นันทนา", "ภาณุพงศ์", "ชลธิชา",
  "ภูมิพัฒน์", "อารยา", "วรวิทย์", "ณัฐิดา", "ธีรภัทร", "จันทร์จิรา", "สราวุธ",
];

const LAST_NAMES = [
  "ใจดี", "รัตนชัย", "ศรีสุข", "พงษ์พานิช", "มณีรัตน์", "วงศ์สุวรรณ", "คำแก้ว",
  "บุญเรือง", "เจริญผล", "ทองดี", "แสนสุข", "รุ่งเรือง", "พัฒนกิจ", "มั่งมี",
  "สุขใจ", "อินทร์แก้ว", "นาคดี", "เลิศล้ำ", "ไชยวงศ์", "มีทรัพย์", "วัฒนา",
  "สมบูรณ์", "กิตติคุณ", "ศิริชัย", "ประทุม", "สุวรรณ", "จันทรา", "อัครเดช",
];

const MEA_PROVS = ["กรุงเทพมหานคร", "นนทบุรี", "สมุทรปราการ"];

const PEA_PROVS = [
  "เชียงใหม่", "ชลบุรี", "ขอนแก่น", "นครราชสีมา", "ภูเก็ต", "สุราษฎร์ธานี",
  "สงขลา", "ระยอง", "ปทุมธานี", "นครปฐม", "พระนครศรีอยุธยา", "อุดรธานี",
  "อุบลราชธานี", "เชียงราย", "ลำปาง", "พิษณุโลก", "นครสวรรค์", "ราชบุรี",
  "กาญจนบุรี", "เพชรบุรี", "ประจวบคีรีขันธ์", "สระบุรี", "ลพบุรี", "สุพรรณบุรี",
  "ฉะเชิงเทรา", "ปราจีนบุรี", "สระแก้ว", "จันทบุรี", "ตราด", "บุรีรัมย์",
  "สุรินทร์", "ศรีสะเกษ", "ร้อยเอ็ด", "มหาสารคาม", "กาฬสินธุ์", "สกลนคร",
  "นครพนม", "หนองคาย", "เลย", "ชัยภูมิ", "ยโสธร", "อำนาจเจริญ", "มุกดาหาร",
  "บึงกาฬ", "หนองบัวลำภู", "น่าน", "พะเยา", "แพร่", "แม่ฮ่องสอน", "ลำพูน",
  "อุตรดิตถ์", "สุโขทัย", "ตาก", "กำแพงเพชร", "พิจิตร", "เพชรบูรณ์", "อุทัยธานี",
  "ชัยนาท", "สิงห์บุรี", "อ่างทอง", "นครนายก", "สมุทรสาคร", "สมุทรสงคราม",
  "ชุมพร", "ระนอง", "พังงา", "กระบี่", "ตรัง", "พัทลุง", "สตูล", "นครศรีธรรมราช",
  "ปัตตานี", "ยะลา", "นราธิวาส",
];

const REVIEW_COMMENTS = [
  "ไม่ต้องสำรองจ่าย 75,000 จริง เดินเอกสารไวมาก ติดตั้งวันเดียวจบ",
  "ทีมช่างเก็บสายบนหลังคาเรียบร้อยดี ราคาตรงตามใบเสนอราคา ไม่มีบวกเพิ่ม",
  "มีค่าเดินท่อร้อยสายและปรับตู้ MDB เพิ่มตามแจ้งล่วงหน้า โดยรวมประทับใจ",
  "กู้ธนาคารดอกเบี้ย 2.50% ผ่านไม่ยาก รัฐโอนตัดยอดเงินต้นเรียบร้อย",
  "ผู้รับเหมาช่วยเดินเรื่องขนานไฟและขายไฟ 2.20 บาท/หน่วย ครบทุกขั้นตอน",
  "เปลี่ยน Smart Meter ฟรีกับการไฟฟ้าเรียบร้อย ค่าไฟกลางวันลดลงเกือบ 80%",
  "ติดชุด 4.9 kWp เข้าเกณฑ์ไม่ต้องสำรองจ่าย คุ้มค่ามากครับ",
  "งานติดตั้งแข็งแรง โครงยึดหลังคามาตรฐาน บริการหลังการขายตอบไลน์ไว",
  "รอคิวตรวจหน้างานจากการไฟฟ้านิดหน่อย แต่ผู้รับเหมาช่วยตามเรื่องให้ตลอด",
  "เลือกติด Hybrid พร้อมแบตเตอรี่ กลางคืนเปิดแอร์ได้สบาย ค่าไฟเหลือหลักร้อย",
  "อธิบายสเปกแผงและอินเวอร์เตอร์ชัดเจน มีแอปดูการผลิตไฟแบบเรียลไทม์",
  "เซ็นสัญญาแล้วเข้าติดตั้งภายใน 2 สัปดาห์ รวดเร็วกว่าที่คิด",
];

const INVERTERS = ["Huawei", "Deye", "Solis", "Growatt", "Hoymiles", "Sungrow"];
const PANELS = ["LONGi", "Jinko", "JA Solar", "Trina Solar", "Canadian Solar"];
const STAGES: ProjectStage[] = [
  "REGISTERED",
  "RIGHT_APPROVED",
  "CONTRACT_SIGNED",
  "INSTALLED",
  "GRID_SUBMITTED",
  "COD_COMPLETED",
  "SUBSIDY_RECEIVED",
];

function pick<T>(arr: T[], idx: number): T {
  return arr[idx % arr.length];
}

async function main() {
  const [meaVendors, peaVendors, existingCount] = await Promise.all([
    prisma.vendor.findMany({
      where: { utility: UtilityProvider.MEA },
      select: { id: true },
      take: 150,
    }),
    prisma.vendor.findMany({
      where: { utility: UtilityProvider.PEA },
      select: { id: true },
      take: 250,
    }),
    prisma.submission.count(),
  ]);

  if (meaVendors.length === 0 || peaVendors.length === 0) {
    throw new Error("Please run db:seed first so vendors exist.");
  }

  const toCreate = Math.max(0, TARGET_TOTAL - existingCount);
  if (toCreate === 0) {
    console.log(`Already have ${existingCount} submissions (>= ${TARGET_TOTAL}). Nothing to do.`);
    return;
  }

  console.log(`Existing submissions: ${existingCount}. Seeding ${toCreate} more (target: ${TARGET_TOTAL})...`);

  const batchSize = 100;
  let created = 0;

  for (let start = 0; start < toCreate; start += batchSize) {
    const count = Math.min(batchSize, toCreate - start);
    const userRows = [];

    for (let j = 0; j < count; j++) {
      const idx = existingCount + start + j + 1;
      const name = `${pick(FIRST_NAMES, idx)} ${pick(LAST_NAMES, idx * 3)}`;
      userRows.push({
        id: `demo-user-${idx}`,
        email: `demo${String(idx).padStart(4, "0")}@solar.local`,
        name,
        emailVerified: true,
      });
    }

    await prisma.user.createMany({
      data: userRows,
      skipDuplicates: true,
    });

    const subRows = [];
    const logRows = [];

    for (let j = 0; j < count; j++) {
      const idx = existingCount + start + j + 1;
      // ~30% MEA, ~70% PEA
      const isMea = idx % 10 < 3;
      const utility = isMea ? UtilityProvider.MEA : UtilityProvider.PEA;
      const province = isMea
        ? pick(MEA_PROVS, idx)
        : idx % 3 === 0
          ? pick(PEA_PROVS.slice(0, 14), idx) // higher weight for major provinces
          : pick(PEA_PROVS, idx);

      const vendorPool = isMea ? meaVendors : peaVendors;
      const vendorId = pick(vendorPool, idx * 7).id;

      const sizes = [3.0, 3.5, 4.2, 4.5, 4.9, 5.0, 5.5, 6.0, 8.0, 10.0];
      const solarSizeKwp = pick(sizes, idx);

      const systemType: SolarSystemType =
        idx % 9 === 0
          ? "HYBRID_WITH_BATTERY"
          : idx % 6 === 0
            ? "HYBRID_NO_BATTERY"
            : idx % 7 === 0
              ? "MICRO_INVERTER"
              : "ON_GRID";

      const fundingType: FundingType =
        solarSizeKwp < 5.0
          ? idx % 4 === 0
            ? "BANK_LOAN"
            : "NO_LOAN_DIRECT_VENDOR"
          : idx % 3 === 0
            ? "BANK_LOAN"
            : idx % 5 === 0
              ? "VENDOR_ADVANCE"
              : "NO_LOAN_PROMPTPAY";

      const basePrice = Math.round(solarSizeKwp * (27_000 + (idx % 6) * 1_200));
      const batteryAdd = systemType === "HYBRID_WITH_BATTERY" ? 75_000 : 0;
      const quotedPrice = basePrice + batteryAdd;
      const extraSiteCost = idx % 3 === 0 ? (idx % 5) * 1_500 : 0;

      const currentStage = pick(STAGES, idx);
      const connectionType: ConnectionType =
        idx % 3 === 0 ? "PARALLEL_ONLY" : "PARALLEL_AND_SELL";

      const subId = `demo-sub-${idx}`;
      subRows.push({
        id: subId,
        userId: `demo-user-${idx}`,
        vendorId,
        utility,
        province,
        solarSizeKwp,
        systemType,
        fundingType,
        connectionType,
        quotedPrice,
        extraSiteCost,
        currentStage,
        inverterBrand: pick(INVERTERS, idx),
        panelBrand: pick(PANELS, idx),
        ratingDocument: 3 + (idx % 3),
        ratingInstall: 4 + (idx % 2),
        ratingAfterSales: 3 + ((idx + 1) % 3),
        reviewComment: pick(REVIEW_COMMENTS, idx),
        registeredAt: new Date(Date.now() - (idx % 60) * 24 * 60 * 60 * 1000),
        isPublished: true,
      });

      logRows.push({
        submissionId: subId,
        stage: currentStage,
        note: "ข้อมูลสำรวจและรีวิวตัวอย่าง",
      });
    }

    await prisma.submission.createMany({
      data: subRows,
      skipDuplicates: true,
    });
    await prisma.stageLog.createMany({
      data: logRows,
      skipDuplicates: true,
    });

    created += count;
    console.log(`  Seeded ${created}/${toCreate}`);
  }

  const finalTotal = await prisma.submission.count({ where: { isPublished: true } });
  console.log(`Done! Total published submissions in DB: ${finalTotal}`);
}

main()
  .catch((err) => {
    console.error("Demo seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
