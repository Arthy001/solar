# ☀️ Solar People Tracker (แพลตฟอร์มสำรวจผู้รับเหมาและสถานะโครงการโซลาร์ภาคประชาชน)

แพลตฟอร์ม Crowdsourced Tracker & Directory สำหรับให้ประชาชนที่ลงทะเบียนหรือสนใจเข้าร่วม **โครงการโซลาร์ภาคประชาชน (MEA / PEA ปี 2569–2570)** เข้ามาแชร์ข้อมูลแพ็กเกจ ราคาจริง รูปแบบการเงิน (ไม่ต้องสำรองจ่าย / กู้ธนาคาร / สำรองจ่ายเอง) อัปเดตไทม์ไลน์สถานะ และรีวิวผู้รับเหมาที่ขึ้นทะเบียนกับการไฟฟ้า

> **เป้าหมายสำคัญ:** ระบบต้องเบา เร็ว ประหยัดทรัพยากร ไม่เก็บไฟล์รูปภาพ/หลักฐานส่วนตัวใดๆ (ลดภาระ Storage และความเสี่ยงด้าน PDPA) เน้นการกรอกข้อมูลเป็นหลัก

---

## 1. Tech Stack & Architecture

- **Runtime:** `Bun`
- **Frontend:** `Next.js` (App Router) + `Tailwind CSS` + `Recharts` (Dashboard กราฟสรุปสถิติ)
- **Backend API:** `ElysiaJS` (รันบน Bun, เชื่อมต่อกับ Next.js แบบ Type-safe ด้วย `Eden Treaty`)
- **Database:** `PostgreSQL` (16 หรือ 17)
- **ORM:** `Prisma ORM`
- **Authentication:** `Better-Auth` (รองรับ Email/Password และขยายต่อเป็น Google / LINE Login ได้)
- **Infrastructure:** `Docker & Docker Compose` บน **Oracle Cloud Infrastructure (OCI Always Free ARM64)**
- **Reverse Proxy / CDN:** `Caddy` + `Cloudflare` (SSL, Caching หน้า Dashboard, DDoS Protection)

### โครงสร้างโฟลเดอร์แนะนำ (Monorepo / Multi-service)

```text
solar-people-tracker/
├── apps/
│   ├── web/                # Next.js (App Router, Tailwind CSS, Recharts)
│   └── api/                # ElysiaJS (Bun, Prisma Client, Better-Auth, Rate Limit)
├── prisma/
│   ├── data/
│   │   └── vendors.json    # ข้อมูลรายชื่อผู้รับเหมา MEA / PEA ตั้งต้น (Fallback-safe)
│   ├── schema.prisma       # Database Schema
│   └── seed.ts             # Script นำเข้าข้อมูล Vendor เริ่มต้นจาก JSON/CSV
├── .env.example            # ตัวอย่างไฟล์ตั้งค่า Environment Variables
├── docker-compose.yml
├── Caddyfile
└── README.md
```

---

## 2. บริบททางธุรกิจ & เงื่อนไขโครงการรัฐที่ต้องรองรับ

- **เงินสนับสนุนจากรัฐ:** สูงสุดไม่เกิน **75,000 บาท / ครัวเรือน** (ขนาดติดตั้ง 3 – 10 kWp)
- **ผู้รับเหมา (Vendors):** ต้องขึ้นทะเบียนกับ กฟน. (MEA) หรือ กฟภ. (PEA) จัดขนาดบริษัทเป็น `S`, `M`, `L`, `XL`
  - แหล่งข้อมูลอ้างอิง MEA: https://peoplesolar.mea.or.th/vendor
  - แหล่งข้อมูลอ้างอิง PEA: https://peoplesolar.pea.co.th/vendors
  - **แนวทางการนำเข้าข้อมูล Vendor:** ใช้การนำเข้าจากไฟล์ `prisma/data/vendors.json` (หรือ CSV) ผ่าน `seed.ts` / Admin Import เป็นแกนหลัก เพื่อป้องกันกรณีเว็บภาครัฐเปลี่ยนโครงสร้างหน้าเว็บหรือบล็อก IP ของ Cloud (OCI) ส่วนระบบ Cronjob Auto-sync ให้ทำเป็นตัวเสริม

- **รูปแบบการจ่ายเงิน / เงื่อนไขโครงการ (`FundingType`):**
  - `NO_LOAN_DIRECT_VENDOR` — ไม่กู้เงิน (3–4.99 kWp) รัฐจ่ายตรงให้ผู้รับเหมา / ไม่ต้องสำรองจ่าย 75,000.-
  - `NO_LOAN_PROMPTPAY` — ไม่กู้เงิน (5–10 kWp) ลูกค้าสำรองจ่ายก่อน รัฐโอนคืนทางพร้อมเพย์
  - `BANK_LOAN` — กู้ธนาคาร (3–10 kWp เช่น ออมสิน / ธอส. / ธ.ก.ส.) รัฐโอนให้ธนาคารตัดยอดหนี้
  - `VENDOR_ADVANCE` — ผู้รับเหมาออกเงินส่วน 75,000.- ให้ก่อน (นอกเหนือเกณฑ์บังคับ เช่น ชุด 5kW+)

- **รูปแบบการเชื่อมต่อไฟ (`ConnectionType`):**
  - `PARALLEL_ONLY` — ขนานไฟอย่างเดียว (ค่าธรรมเนียมการไฟฟ้า ~535 บาท)
  - `PARALLEL_AND_SELL` — ขนานไฟ + ขายไฟคืน 2.20 บ./หน่วย (ค่าธรรมเนียมการไฟฟ้า ~2,140 บาท)

---

## 3. Database Schema (`prisma/schema.prisma`)

> **หมายเหตุ (Better-Auth):** ตาราง `User`, `Session`, `Account`, และ `Verification` ด้านล่างจัดวางตามโครงสร้างมาตรฐานของ **Better-Auth** (เก็บรหัสผ่านไว้ที่ `Account.password` และใช้ `User.name` สำหรับชื่อที่แสดงผล) ตอนติดตั้งจริงสามารถรัน `bunx @better-auth/cli generate` เพื่อตรวจสอบให้ตรงกับเวอร์ชันที่ใช้ได้อีกครั้ง

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

// ---------- ENUMS ----------
enum UserRole {
  USER
  ADMIN
}

enum UtilityProvider {
  MEA
  PEA
}

enum VendorSize {
  S
  M
  L
  XL
}

enum SolarSystemType {
  ON_GRID
  HYBRID_NO_BATTERY
  HYBRID_WITH_BATTERY
  MICRO_INVERTER
}

enum FundingType {
  NO_LOAN_DIRECT_VENDOR // ไม่กู้ 3-4.99 kWp (รัฐจ่ายตรงผู้รับเหมา)
  NO_LOAN_PROMPTPAY     // ไม่กู้ 5-10 kWp (รัฐโอนคืนพร้อมเพย์)
  BANK_LOAN             // กู้ธนาคาร 3-10 kWp (รัฐจ่ายให้ธนาคาร)
  VENDOR_ADVANCE        // ผู้รับเหมาสำรองให้ก่อน
}

enum ConnectionType {
  PARALLEL_ONLY         // ขนานไฟอย่างเดียว (535.-)
  PARALLEL_AND_SELL     // ขนานไฟ + ขายไฟคืน (2,140.-)
}

enum ProjectStage {
  REGISTERED
  RIGHT_APPROVED
  CONTRACT_SIGNED
  INSTALLED
  GRID_SUBMITTED
  COD_COMPLETED
  SUBSIDY_RECEIVED
  CANCELLED
}

// ---------- AUTH MODELS (Better-Auth) ----------
model User {
  id            String       @id @default(cuid())
  name          String       // ชื่อที่ใช้แสดงผล (Display Name)
  email         String       @unique
  emailVerified Boolean      @default(false)
  image         String?
  role          UserRole     @default(USER)
  createdAt     DateTime     @default(now())
  updatedAt     DateTime     @updatedAt

  sessions      Session[]
  accounts      Account[]
  submissions   Submission[]
}

model Session {
  id        String   @id @default(cuid())
  expiresAt DateTime
  token     String   @unique
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  ipAddress String?
  userAgent String?
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

model Account {
  id                    String    @id @default(cuid())
  accountId             String
  providerId            String
  userId                String
  user                  User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  accessToken           String?
  refreshToken          String?
  idToken               String?
  accessTokenExpiresAt  DateTime?
  refreshTokenExpiresAt DateTime?
  scope                 String?
  password              String?   // Better-Auth เก็บ Password Hash (Email/Password) ไว้ที่นี่
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt

  @@index([userId])
}

model Verification {
  id         String    @id @default(cuid())
  identifier String
  value      String
  expiresAt  DateTime
  createdAt  DateTime? @default(now())
  updatedAt  DateTime? @updatedAt

  @@index([identifier])
}

// ---------- DOMAIN MODELS ----------
model Vendor {
  id           String          @id @default(cuid())
  vendorCode   String          @unique // รหัส กฟน. / กฟภ. เช่น 00282 หรือ P00389
  utility      UtilityProvider
  nameTh       String
  nameEn       String?
  taxId        String?
  size         VendorSize?
  provinces    String[]        // พื้นที่ให้บริการ
  phone        String?
  website      String?
  isActive     Boolean         @default(true)
  updatedAt    DateTime        @updatedAt

  submissions  Submission[]

  @@index([utility, size])
  @@index([nameTh])
}

model Submission {
  id                 String          @id @default(cuid())
  userId             String
  vendorId           String?         // null ได้กรณีลงทะเบียนแล้วแต่ยังไม่ได้เลือกเจ้า

  // พื้นที่และบ้าน
  utility            UtilityProvider
  province           String
  district           String?
  monthlyBillBefore  Int?            // ค่าไฟเฉลี่ยก่อนติด (บาท)
  phaseType          Int             @default(1) // 1 หรือ 3 เฟส
  meterSize          String?         // เช่น 15(45), 30(100)
  roofType           String?         // เมทัลชีท / ซีแพค / ลอนคู่ / ดาดฟ้า

  // ระบบและอุปกรณ์
  systemType         SolarSystemType?
  solarSizeKwp       Float?          // 3.0 - 10.0 kWp
  inverterBrand      String?
  inverterModel      String?
  inverterSizeKw     Float?
  panelBrand         String?
  panelWatt          Int?
  panelCount         Int?
  batterySizeKwh     Float?          @default(0)

  // การเงินและเงื่อนไขโครงการรัฐ
  fundingType        FundingType?
  bankName           String?         // กรณีกู้ธนาคาร
  quotedPrice        Int?            // ราคาใบเสนอราคาสุทธิ (บาท)
  extraSiteCost      Int?            @default(0) // ค่าใช้จ่ายหน้างานเพิ่มเติม
  utilityFee         Int?            // ค่าธรรมเนียมการไฟฟ้า (535 / 2140)
  connectionType     ConnectionType?
  subsidyReceivedAmt Int?            // ยอดเงินสนับสนุนที่ได้รับจริง (สูงสุด 75000)

  // สถานะปัจจุบัน & ไทม์ไลน์ (เก็บในตารางเดียวเพื่อ Query Dashboard เร็ว)
  currentStage       ProjectStage    @default(REGISTERED)
  registeredAt       DateTime?
  approvedAt         DateTime?
  installedAt        DateTime?
  gridSubmittedAt    DateTime?
  codCompletedAt     DateTime?
  subsidyReceivedAt  DateTime?

  // รีวิว & การกลั่นกรอง (Moderation)
  ratingDocument     Int?            // 1-5
  ratingInstall      Int?            // 1-5
  ratingAfterSales   Int?            // 1-5
  reviewComment      String?
  isPublished        Boolean         @default(true) // Admin สามารถซ่อนรายการสแปม/ไม่เหมาะสมได้
  reportCount        Int             @default(0)    // จำนวนครั้งที่ถูกแจ้งรายงานข้อมูลผิดปกติ

  createdAt          DateTime        @default(now())
  updatedAt          DateTime        @updatedAt

  user               User            @relation(fields: [userId], references: [id], onDelete: Cascade)
  vendor             Vendor?         @relation(fields: [vendorId], references: [id], onDelete: SetNull)
  stageLogs          StageLog[]

  @@index([utility, province])
  @@index([vendorId, currentStage])
  @@index([fundingType])
  @@index([solarSizeKwp])
  @@index([isPublished])
}

model StageLog {
  id           String       @id @default(cuid())
  submissionId String
  stage        ProjectStage
  note         String?
  changedAt    DateTime     @default(now())

  submission   Submission   @relation(fields: [submissionId], references: [id], onDelete: Cascade)

  @@index([submissionId])
}
```

### ตัวอย่าง `.env.example`

ระบุชื่อตัวแปรให้ตรงกันทั้งฝั่ง `apps/web` และ `apps/api` รวมถึงตั้งค่า Cross-Origin สำหรับ Cookie ของ Better-Auth:

```env
# Database (PostgreSQL)
DATABASE_URL="postgresql://postgres:password@localhost:5432/solar_tracker?schema=public"

# Better-Auth & Security
AUTH_SECRET="your-super-secret-random-string-at-least-32-chars"
BETTER_AUTH_SECRET="your-super-secret-random-string-at-least-32-chars"
BETTER_AUTH_URL="http://localhost:3001"

# API & CORS (อนุญาตให้ส่ง HTTP-Only Cookie ข้าม Port ระหว่าง Web กับ API)
API_PORT=3001
CORS_ORIGIN="http://localhost:3000"

# Frontend (Next.js)
NEXT_PUBLIC_API_URL="http://localhost:3001"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

---

## 4. ฟีเจอร์หลัก & API Endpoints (ElysiaJS)

### A. Auth (Better-Auth Handler)
Mount handler ของ Better-Auth ไว้ที่ `ALL /api/auth/*` บน ElysiaJS (พร้อมเปิด CORS `credentials: true`):
- `POST /api/auth/sign-up/email` — สมัครสมาชิก (`email`, `password`, `name`)
- `POST /api/auth/sign-in/email` — เข้าสู่ระบบ
- `POST /api/auth/sign-out` — ออกจากระบบ
- `GET /api/auth/get-session` — ดึงข้อมูลผู้ใช้และ Session ปัจจุบัน

### B. Vendors (รายชื่อผู้รับเหมาจากการไฟฟ้า)
- `GET /api/vendors` — ค้นหาและกรองผู้รับเหมา (Query: `utility`, `province`, `size`, `search`, `page`, `limit`)
- `GET /api/vendors/:id` — ดูรายละเอียดผู้รับเหมา + สถิติสรุปจาก Submission ที่ `isPublished = true` (จำนวนคนใช้, ราคาเฉลี่ย, ระยะเวลาเดินเอกสารเฉลี่ย, คะแนนรีวิวเฉลี่ย)

### C. Submissions (ข้อมูลสำรวจและอัปเดตสถานะ)
- `GET /api/submissions` — รายการข้อมูลสำรวจเฉพาะ `isPublished = true` (รองรับ Filter: `utility`, `province`, `vendorId`, `fundingType`, `systemType`, `currentStage`)
- `POST /api/submissions` — สร้างรายการใหม่ (Auth Required)
- `PATCH /api/submissions/:id` — แก้ไขรายละเอียด / อัปเดตสถานะ พร้อมบันทึกลง `StageLog` อัตโนมัติ (Auth Required & Owner Only)
- `GET /api/submissions/mine` — ดูรายการของตัวเองเพื่อกดอัปเดตสถานะได้ง่าย (Auth Required)
- `POST /api/submissions/:id/report` — แจ้งรายงานข้อมูลผิดปกติหรือสแปม (เพิ่ม `reportCount`)

### D. Admin / Moderation (เฉพาะ `role = ADMIN`)
- `PATCH /api/admin/submissions/:id/visibility` — สลับสถานะ `isPublished` (`true` / `false`) เพื่อซ่อนคอมเมนต์สแปมหรือข้อความไม่เหมาะสมโดยไม่ต้องลบข้อมูลออกจากฐานข้อมูล
- `POST /api/admin/vendors/import` — นำเข้า/อัปเดตรายชื่อ Vendor จากไฟล์ JSON (กรณีต้องการอัปเดตข้อมูลใหม่จากการไฟฟ้า)

### E. Dashboard & Stats (ควรทำ In-memory Cache 5–15 นาที)
- `GET /api/stats/overview` — สรุปภาพรวมจากรายการที่ `isPublished = true` (จำนวนผู้บันทึกข้อมูลทั้งหมด, แยกตาม MEA/PEA, แยกตาม `FundingType`, แยกตาม `ProjectStage`)
- `GET /api/stats/top-vendors` — อันดับผู้รับเหมาที่มีคนเลือกและรีวิวสูงสุด
- `GET /api/stats/provinces` — สรุปยอดข้อมูลสำรวจและจำนวนผู้รับเหมาราย 77 จังหวัด (สำหรับแสดงบนแผนที่ประเทศไทยแบบ Dashboard)

### F. ความปลอดภัย ป้องกันสแปม และความเป็นส่วนตัว (Security, Anti-Spam & PDPA)
1. **Rate Limiting ต่อ IP:** เนื่องจากเว็บนี้ไม่มีการแนบหลักฐานและเปิดให้สมัคร/ส่งข้อมูลเอง ต้องใส่ Rate Limit พื้นฐานที่ฝั่ง API (เช่น จำกัดความถี่การยิง `POST /api/auth/sign-up/email`, `POST /api/submissions`, และ `POST /api/submissions/:id/report` ต่อ IP) เพื่อป้องกันบอตป่วนระบบ
2. **จำกัดโควตาต่อบัญชีผู้ใช้ (Quota per User):** จำกัดให้ 1 บัญชีผู้ใช้สร้าง `Submission` ได้สูงสุดไม่เกิน **3 รายการ** (รองรับกรณีมีบ้านหลายหลัง) และป้องกันการส่งรีวิวผู้รับเหมา (`vendorId`) เจ้าเดิมซ้ำในจังหวัดเดียวกัน เพื่อป้องกันการปั่นคะแนนรีวิว
3. **การปกปิดข้อมูลส่วนบุคคลใน Public API (PDPA Masking):** ใน `GET /api/submissions` และหน้ารีวิว `GET /api/vendors/:id` **ห้ามส่ง `email` หรือ `userId` จริงออกไปใน JSON Response เด็ดขาด** ให้ส่งออกเฉพาะชื่อที่ Mask บางส่วน (เช่น `สมชาย -> ส***ย`) เท่านั้น

---

## 5. แนวทาง UX/UI สำหรับหน้าเว็บ (Next.js)

- **หน้าหลัก (Dashboard / Overview):**
  - แสดงตัวเลขสถิติรวม (ยอดคนกรอกข้อมูล, ยอดอนุมัติแล้ว, ยอดได้รับเงิน 75,000 แล้ว)
  - **แผนที่ประเทศไทย 77 จังหวัด (Interactive SVG Choropleth Map):** ใช้ไฟล์ GeoJSON/TopoJSON แบบ Offline (ไม่มีค่าใช้จ่าย API) แสดงความหนาแน่นรายจังหวัด พร้อม Hover ดูยอดและคลิกเพื่อกรองผู้รับเหมาในจังหวัดนั้นๆ
  - กราฟเปรียบเทียบรูปแบบการเงิน (`NO_LOAN_DIRECT_VENDOR` vs `BANK_LOAN` vs `NO_LOAN_PROMPTPAY` vs `VENDOR_ADVANCE`)
  - ตาราง Top Vendors พร้อมป้ายแท็กบอกชัดเจนว่าเจ้าไหนมีเคส *"ไม่ต้องสำรองจ่าย"* หรือ *"ผู้รับเหมาสำรองให้ก่อน"*

- **หน้าค้นหาผู้รับเหมา (`/vendors`):**
  - Filter ตาม MEA/PEA, จังหวัด, ขนาดบริษัท (S/M/L/XL)
  - กดเข้าไปดูหน้า Detail เพื่อเทียบราคาเฉลี่ย ค่าใช้จ่ายแฝง (`extraSiteCost`) และอ่านรีวิวจากคนที่กรอกจริง พร้อมปุ่ม *"แจ้งข้อมูลผิดปกติ"*

- **หน้าฟอร์มกรอกข้อมูล (`/submit` & `/my-submissions`):**
  - ออกแบบเป็น **Progressive Form**: บังคับกรอกแค่ข้อมูลจำเป็นใน Step แรก (`utility`, `province`, `currentStage`, `fundingType`) ส่วนสเปกแผง/อินเวอร์เตอร์/ราคา/รีวิว ให้กรอกหรือกลับมาอัปเดตทีหลังได้

- **การกรองข้อมูลผิดปกติ (Outlier Filtering):**
  - เนื่องจากไม่มีการตรวจแนบหลักฐาน ใน Query หาค่าเฉลี่ยราคา (`quotedPrice`) ให้กรองเฉพาะช่วงที่สมเหตุสมผล (เช่น `20,000 <= quotedPrice <= 1,000,000`) และคำนวณเฉพาะรายการที่ `isPublished = true`

---

## 6. แผนการพัฒนา (Implementation Phases for Google Antigravity)

- **Phase 1: Project Setup & Database**
  - Initialize workspace (`apps/web` Next.js + `apps/api` ElysiaJS on Bun) และตั้งค่า `.env` ตาม `.env.example`
  - Setup `prisma/schema.prisma` (รวมตาราง Better-Auth), เชื่อมต่อ PostgreSQL, รัน `prisma migrate dev`
  - สร้าง Seed script นำเข้าข้อมูล Vendor ตั้งต้นจาก `prisma/data/vendors.json` (MEA/PEA)

- **Phase 2: Backend API (`apps/api`)**
  - ติดตั้ง Better-Auth (`ALL /api/auth/*`) พร้อมตั้งค่า CORS (`credentials: true`)
  - Implement Vendor Endpoints, Submission CRUD + `StageLog` (พร้อมโควตาสูงสุด 3 รายการ/บัญชี และ PDPA Name Masking)
  - Implement Rate Limiting ต่อ IP, ระบบ Report/Admin Visibility (`isPublished`), และ Stats Endpoints พร้อม In-memory Cache

- **Phase 3: Frontend UI (`apps/web`)**
  - สร้างหน้า Layout, Navigation, Register/Login เชื่อมกับ Better-Auth Client และ Eden Treaty
  - สร้างหน้า Dashboard สรุปผลด้วย Recharts + แผนที่ประเทศไทย 77 จังหวัด (SVG Choropleth Map แบบไม่มีค่า API)
  - สร้างหน้า Vendor Directory & Detail
  - สร้างหน้า Progressive Form สำหรับกรอกและอัปเดตสถานะ

- **Phase 4: Deployment (Oracle Cloud + Docker)**
  - สร้าง `Dockerfile` สำหรับ `apps/web` (`output: 'standalone'`) และ `apps/api` (Bun)
  - สร้าง `docker-compose.yml` รวม `postgres`, `api`, `web`, `caddy`
  - ปิดพอร์ต `5432` ไม่ให้ออกสู่สาธารณะ และตั้ง Cronjob `pg_dump` สำรองข้อมูลรายวัน
