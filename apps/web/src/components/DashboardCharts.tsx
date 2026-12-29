"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  FUNDING_SHORT_LABELS,
  NON_LOAN_STAGE_ORDER,
  STAGE_ORDER,
  getStageLabel,
} from "@/lib/constants";

interface OverviewData {
  byFundingType: { fundingType: string | null; count: number }[];
  byStage: { stage: string; count: number }[];
  byStageLoan?: { stage: string; count: number }[];
  byStageNonLoan?: { stage: string; count: number }[];
}

export function DashboardCharts({ data }: { data: OverviewData }) {
  const [stageTab, setStageTab] = useState<"ALL" | "NON_LOAN" | "BANK_LOAN">("ALL");

  const fundingChart = data.byFundingType.map((item) => ({
    name:
      (item.fundingType && FUNDING_SHORT_LABELS[item.fundingType]) ||
      item.fundingType ||
      "ไม่ระบุ",
    count: item.count,
  }));

  const rawStageList =
    stageTab === "BANK_LOAN"
      ? data.byStageLoan ?? []
      : stageTab === "NON_LOAN"
        ? data.byStageNonLoan ?? []
        : data.byStage;

  const stageCountMap = Object.fromEntries(
    rawStageList.map((item) => [item.stage, item.count])
  );

  const orderedKeys =
    stageTab === "NON_LOAN" ? NON_LOAN_STAGE_ORDER : STAGE_ORDER;

  const stageChart = orderedKeys
    .filter((st) => stageTab !== "ALL" || (stageCountMap[st] ?? 0) > 0 || st !== "CANCELLED")
    .map((st) => ({
      stage: st,
      name: getStageLabel(
        st,
        stageTab === "BANK_LOAN" ? "BANK_LOAN" : null
      ),
      count: stageCountMap[st] ?? 0,
      isLoanStep: st === "LOAN_APPLIED" || st === "LOAN_APPROVED",
    }));

  const hasAnyStageData = rawStageList.length > 0;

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
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2 border-b border-[#F2EFE8] pb-3">
          <div>
            <h3 className="text-sm font-bold text-[#14171A]">
              ความคืบหน้าโครงการ (Project Stage)
            </h3>
            <p className="text-xs text-slate-500">
              เรียงตามลำดับขั้นตอน (สีส้ม = ขั้นตอนยื่นกู้ธนาคาร)
            </p>
          </div>
          <div className="inline-flex rounded-full border border-[#E2DFD5] bg-[#FAF9F5] p-0.5 text-[11px] font-semibold">
            {(
              [
                { key: "ALL", label: "ทั้งหมด" },
                { key: "NON_LOAN", label: "สายไม่กู้" },
                { key: "BANK_LOAN", label: "สายกู้ธนาคาร" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStageTab(tab.key)}
                className={`rounded-full px-2.5 py-1 transition-colors ${
                  stageTab === tab.key
                    ? "bg-[#14171A] text-white"
                    : "text-slate-600 hover:text-[#14171A]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {!hasAnyStageData ? (
          <div className="flex h-48 items-center justify-center text-xs text-slate-400">
            ยังไม่มีข้อมูลสถานะโครงการในหมวดนี้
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
                <Bar dataKey="count" name="จำนวนเคส" radius={[6, 6, 0, 0]}>
                  {stageChart.map((entry) => (
                    <Cell
                      key={entry.stage}
                      fill={entry.isLoanStep ? "#D97706" : "#14171A"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
