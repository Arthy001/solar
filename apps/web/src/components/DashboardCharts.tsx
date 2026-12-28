"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { FUNDING_SHORT_LABELS, STAGE_LABELS } from "@/lib/constants";

interface OverviewData {
  byFundingType: { fundingType: string | null; count: number }[];
  byStage: { stage: string; count: number }[];
}

export function DashboardCharts({ data }: { data: OverviewData }) {
  const fundingChart = data.byFundingType.map((item) => ({
    name:
      (item.fundingType && FUNDING_SHORT_LABELS[item.fundingType]) ||
      item.fundingType ||
      "ไม่ระบุ",
    count: item.count,
  }));

  const stageChart = data.byStage.map((item) => ({
    name: STAGE_LABELS[item.stage] || item.stage,
    count: item.count,
  }));

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="rounded-2xl border border-[#E9E7E0] bg-white p-5">
        <div className="mb-4 border-b border-[#F2EFE8] pb-3">
          <h3 className="text-sm font-bold text-[#14171A]">
            สัดส่วนรูปแบบการจ่ายเงิน (Funding Type)
          </h3>
          <p className="text-xs text-slate-500">
            เปรียบเทียบเคสไม่ต้องสำรองจ่าย vs กู้ธนาคาร vs สำรองจ่ายเอง
          </p>
        </div>

        {fundingChart.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-slate-400">
            ยังไม่มีข้อมูลสำรวจ
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={fundingChart}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F1EA" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="จำนวนเคส"
                  fill="#0D8A72"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-[#E9E7E0] bg-white p-5">
        <div className="mb-4 border-b border-[#F2EFE8] pb-3">
          <h3 className="text-sm font-bold text-[#14171A]">
            ความคืบหน้าโครงการ (Project Stage)
          </h3>
          <p className="text-xs text-slate-500">
            จำนวนผู้ใช้งานแยกตามขั้นตอนตั้งแต่ลงทะเบียนจนรับเงินอุดหนุน
          </p>
        </div>

        {stageChart.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-slate-400">
            ยังไม่มีข้อมูลสถานะโครงการ
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stageChart}
                margin={{ top: 4, right: 12, left: 0, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#F3F1EA" />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10 }}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={48}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="count"
                  name="จำนวนเคส"
                  fill="#14171A"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
