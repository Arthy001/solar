import { formatBaht } from "@/lib/constants";

export function StatsCurveBanner({
  totalVendors,
  totalSubmissions,
  avgQuotedPrice,
}: {
  totalVendors: number;
  totalSubmissions: number;
  avgQuotedPrice: number | null;
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-[#E9E7E0] bg-white px-6 py-10 sm:px-10 sm:py-12">
      {/* Subtle dotted rising curve decoration matching Image 8 */}
      <svg
        viewBox="0 0 800 240"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-75"
        aria-hidden="true"
      >
        <path
          d="M 0 220 Q 420 205 800 25"
          fill="none"
          stroke="#FB7185"
          strokeWidth="1.5"
          strokeDasharray="3 5"
        />
        <path
          d="M 0 225 Q 450 210 800 65"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="1.5"
          strokeDasharray="3 5"
        />
        <path
          d="M 0 230 Q 480 218 800 115"
          fill="none"
          stroke="#0D8A72"
          strokeWidth="1.5"
          strokeDasharray="3 5"
        />
        <path
          d="M 0 234 Q 510 224 800 165"
          fill="none"
          stroke="#38BDF8"
          strokeWidth="1.5"
          strokeDasharray="3 5"
        />
      </svg>

      <div className="relative z-10 max-w-2xl">
        <h2 className="text-2xl font-bold tracking-tight text-[#14171A] sm:text-3xl">
          ข้อมูลจริงจากภาคประชาชน
          <br />
          เช็กเทียบราคาก่อนตัดสินใจติดโซลาร์
        </h2>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div>
            <div className="flex gap-1">
              <span className="h-3 w-1 rounded-full bg-rose-400" />
              <span className="h-3 w-1 rounded-full bg-rose-300" />
              <span className="h-3 w-1 rounded-full bg-rose-200" />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-[#14171A]">
              {totalVendors.toLocaleString("th-TH")}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              ผู้รับเหมาขึ้นทะเบียน MEA &amp; PEA
            </p>
          </div>

          <div>
            <div className="flex gap-1">
              <span className="h-3 w-1 rounded-full bg-amber-400" />
              <span className="h-3 w-1 rounded-full bg-amber-300" />
              <span className="h-3 w-1 rounded-full bg-amber-200" />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-[#14171A]">
              {totalSubmissions.toLocaleString("th-TH")}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              เคสข้อมูลราคาและรีวิวในระบบ
            </p>
          </div>

          <div>
            <div className="flex gap-1">
              <span className="h-3 w-1 rounded-full bg-[#0D8A72]" />
              <span className="h-3 w-1 rounded-full bg-emerald-400" />
              <span className="h-3 w-1 rounded-full bg-emerald-200" />
            </div>
            <p className="mt-2 text-3xl font-bold tabular-nums text-[#14171A]">
              {formatBaht(avgQuotedPrice)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              ราคาใบเสนอราคาเฉลี่ย (ก่อนหัก 75,000)
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
