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
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-3 border-b border-slate-100 pb-2">
          <h2 className="text-sm font-semibold text-slate-900">
            เปรียบเทียบรูปแบบการเงิน (Funding Type)
          </h2>
          <p className="text-xs text-slate-500">
            สัดส่วนเคสไม่ต้องสำรองจ่าย vs กู้ธนาคาร vs สำรองจ่ายเอง
          </p>
        </div>

        {fundingChart.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-slate-400">
            ยังไม่มีข้อมูลสำรวจ — เป็นคนแรกที่แชร์ข้อมูลโครงการของคุณ
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={fundingChart}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 16, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fontSize: 11 }}
                />
                <Tooltip />
                <Bar dataKey="count" name="จำนวนเคส" fill="#d97706" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-3 border-b border-slate-100 pb-2">
          <h2 className="text-sm font-semibold text-slate-900">
            สถานะโครงการปัจจุบัน (Project Stage)
          </h2>
          <p className="text-xs text-slate-500">
            ติดตามความคืบหน้าตั้งแต่ลงทะเบียนจนได้รับเงิน 75,000 บาท
          </p>
        </div>

        {stageChart.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-xs text-slate-400">
            ยังไม่มีข้อมูลสถานะโครงการ
          </div>
        ) : (
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stageChart}
                margin={{ top: 4, right: 12, left: 0, bottom: 16 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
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
                <Bar dataKey="count" name="จำนวนเคส" fill="#0f172a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
