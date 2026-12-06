"use client"

import React, { useState } from "react"
import Link from "next/link"
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  Download,
  ShieldCheck,
  Users,
} from "lucide-react"
import { useAdminStore } from "@/components/admin/AdminStoreProvider"
import { StatusPill } from "@/components/admin/StatusPill"
import { TRANSFER_VOLUME_14D } from "@/lib/admin/mock-data"
import type { Tone } from "@/lib/admin/types"

function txStatusTone(status: string): Tone {
  switch (status) {
    case "Successful":
      return "success"
    case "Processing":
    case "Awaiting approval":
      return "warning"
    case "Reversed":
      return "danger"
    case "Held":
      return "info"
    default:
      return "neutral"
  }
}

export default function AdminOverviewPage() {
  const {
    admin,
    kpis,
    verifications,
    transactions,
    pendingQueueCount,
    globalSearch,
    exportTransactionsCsv,
  } = useAdminStore()

  const [range, setRange] = useState<"14d" | "7d">("14d")
  const [hoveredDay, setHoveredDay] = useState<string | null>(null)

  const chartData =
    range === "14d" ? TRANSFER_VOLUME_14D : TRANSFER_VOLUME_14D.slice(-7)

  const q = globalSearch.trim().toLowerCase()
  const firstName = admin?.fullName.split(" ")[0] ?? "Officer"

  const todayDateLabel = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  // Show newest pending/recent applications right at the top (so fresh mobile sign-ups appear immediately!)
  const queuePreview = verifications
    .filter(
      (v) =>
        !q ||
        v.applicantName.toLowerCase().includes(q) ||
        v.identifierSubtext.toLowerCase().includes(q) ||
        v.referenceCode.toLowerCase().includes(q)
    )
    .slice(0, 5)

  const overviewTxs = transactions
    .filter(
      (t) =>
        !q ||
        t.customerName.toLowerCase().includes(q) ||
        t.accountNumber.toLowerCase().includes(q) ||
        t.reference.toLowerCase().includes(q)
    )
    .slice(0, 5)

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[28px] font-bold leading-9 tracking-[-0.02em] text-[#15193B]">
            Welcome back, {firstName}
          </h2>
          <p className="mt-1 text-[15px] text-[#6B6F8A]">
            Live compliance & operations telemetry for Center Point —{" "}
            {todayDateLabel}.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void exportTransactionsCsv()}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-[#E4E4EA] bg-white px-4 text-[14px] font-medium text-[#15193B] transition-colors hover:bg-[#F5F4F1]"
        >
          <Download className="h-4 w-4" />
          Export report
        </button>
      </div>

      {/* 4 Live KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[20px] bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFE3D4] text-[#FF6B2C]">
              <Users className="h-5 w-5" />
            </div>
            <span className="text-[14px] text-[#6B6F8A]">Total customers</span>
          </div>
          <div className="mt-4 text-[28px] font-bold leading-9 tracking-[-0.02em] text-[#15193B]">
            {kpis.totalCustomers.toLocaleString()}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <StatusPill label="Live Postgres" tone="success" />
            <span className="text-[12px] font-medium text-[#6B6F8A]">
              registered users
            </span>
          </div>
        </div>

        <Link
          href="/admin/verifications"
          className="block rounded-[20px] bg-white p-5 transition-shadow hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFF4DE] text-[#B7791F]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-[14px] text-[#6B6F8A]">
              Pending verifications
            </span>
          </div>
          <div className="mt-4 text-[28px] font-bold leading-9 tracking-[-0.02em] text-[#15193B]">
            {pendingQueueCount}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <StatusPill
              label={`${kpis.overSlaCount} over SLA`}
              tone={kpis.overSlaCount > 0 ? "warning" : "success"}
            />
            <span className="text-[12px] font-medium text-[#6B6F8A]">
              awaiting PND lift
            </span>
          </div>
        </Link>

        <Link
          href="/admin/transactions"
          className="block rounded-[20px] bg-white p-5 transition-shadow hover:shadow-md"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E7ECFC] text-[#3B5BDB]">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <span className="text-[14px] text-[#6B6F8A]">
              Transfer volume today
            </span>
          </div>
          <div className="mt-4 text-[28px] font-bold leading-9 tracking-[-0.02em] text-[#15193B]">
            {kpis.transferVolumeTodayFormatted}
          </div>
          <div className="mt-3 flex items-center gap-2">
            <StatusPill
              label={`${kpis.transactionsTodayCount} txns`}
              tone="info"
            />
            <span className="text-[12px] font-medium text-[#6B6F8A]">
              NIP & VTU ledger
            </span>
          </div>
        </Link>

        <div className="rounded-[20px] bg-white p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E3F6EB] text-[#12A150]">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <span className="text-[14px] text-[#6B6F8A]">Success rate</span>
          </div>
          <div className="mt-4 text-[28px] font-bold leading-9 tracking-[-0.02em] text-[#15193B]">
            {kpis.successRatePercent}%
          </div>
          <div className="mt-3 flex items-center gap-2">
            <StatusPill
              label={`${kpis.flaggedCount} flagged`}
              tone={kpis.flaggedCount > 0 ? "warning" : "success"}
            />
            <span className="text-[12px] font-medium text-[#6B6F8A]">
              held for review
            </span>
          </div>
        </div>
      </div>

      {/* Middle 2-Column Row: Volume Chart + Live Verification Queue Preview */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.75fr_1fr]">
        {/* Transfer Volume Chart */}
        <section className="rounded-[20px] bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-[18px] font-semibold text-[#0E1028]">
                Transfer volume
              </h3>
              <p className="mt-0.5 text-[12px] font-medium text-[#6B6F8A]">
                {range === "14d"
                  ? "Last 14 days · NIP settlement trend"
                  : "Last 7 days · NIP settlement trend"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setRange((r) => (r === "14d" ? "7d" : "14d"))}
              className="inline-flex items-center gap-2 rounded-xl border border-[#E4E4EA] bg-white px-3.5 py-2 text-[14px] font-medium text-[#0E1028] transition-colors hover:bg-[#F5F4F1]"
            >
              {range === "14d" ? "Last 14 days" : "Last 7 days"}
              <ChevronDown className="h-4 w-4 text-[#6B6F8A]" />
            </button>
          </div>

          <div className="mt-8 flex h-[220px] items-end gap-2 sm:gap-3">
            {chartData.map((bar, idx) => {
              const progress = idx / Math.max(1, chartData.length - 1)
              const slateOpacity = 0.42 + progress * 0.42
              const isHovered = hoveredDay === bar.day
              return (
                <div
                  key={bar.day}
                  onMouseEnter={() => setHoveredDay(bar.day)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="group relative flex h-full flex-1 flex-col items-center justify-end gap-2"
                >
                  {isHovered ? (
                    <div className="pointer-events-none absolute -top-9 z-10 whitespace-nowrap rounded-lg bg-[#15193B] px-2.5 py-1 text-[11px] font-medium text-white shadow-md">
                      {bar.dateLabel}: ₦{Math.round(bar.amountBillions * 1000)}m
                    </div>
                  ) : null}
                  <div
                    className="w-full max-w-[30px] rounded-t-lg rounded-b-[4px] transition-all duration-200 group-hover:opacity-100"
                    style={{
                      height: `${bar.heightPercent}%`,
                      backgroundColor: bar.isToday
                        ? "#FF6B2C"
                        : `rgba(38, 43, 94, ${slateOpacity.toFixed(2)})`,
                    }}
                  />
                  <span className="text-[12px] font-medium text-[#6B6F8A]">
                    {bar.day}
                  </span>
                </div>
              )
            })}
          </div>
        </section>

        {/* Live Verification Queue */}
        <section className="rounded-[20px] bg-white p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-[18px] font-semibold text-[#0E1028]">
              Verification queue
            </h3>
            <Link
              href="/admin/verifications"
              className="text-[14px] font-medium text-[#FF6B2C] hover:underline"
            >
              View all
            </Link>
          </div>

          <div className="mt-4 divide-y divide-[#EFEEF3]">
            {queuePreview.length === 0 ? (
              <div className="py-8 text-center text-[13px] text-[#6B6F8A]">
                No applications in the queue yet. New mobile sign-ups appear
                here automatically.
              </div>
            ) : (
              queuePreview.map((app) => {
                const href =
                  app.kind === "business"
                    ? `/admin/verifications/kyb/${app.id}`
                    : `/admin/verifications/kyc/${app.id}`
                return (
                  <Link
                    key={app.id}
                    href={href}
                    className="-mx-2 flex items-center gap-3 rounded-xl px-2 py-3.5 transition-colors hover:bg-[#F5F4F1]/60"
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-medium text-[#15193B]"
                      style={{ backgroundColor: app.avatarBg }}
                    >
                      {app.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14px] font-medium text-[#0E1028]">
                        {app.applicantName}
                      </div>
                      <div className="truncate text-[12px] font-medium text-[#6B6F8A]">
                        {app.kind === "individual"
                          ? `Individual · ${app.idCheckLabel}`
                          : "Business · KYB"}
                      </div>
                    </div>
                    <StatusPill
                      label={
                        app.status === "Approved"
                          ? "Approved"
                          : app.status === "Rejected"
                            ? "Rejected"
                            : app.slaLabel
                      }
                      tone={
                        app.status === "Approved"
                          ? "success"
                          : app.status === "Rejected"
                            ? "danger"
                            : app.slaTone
                      }
                    />
                  </Link>
                )
              })
            )}
          </div>
        </section>
      </div>

      {/* Recent Transactions Table */}
      <section className="rounded-[20px] bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-[18px] font-semibold text-[#0E1028]">
            Recent transactions
          </h3>
          <Link
            href="/admin/transactions"
            className="text-[14px] font-medium text-[#FF6B2C] hover:underline"
          >
            View all
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[700px] text-left">
            <thead>
              <tr className="border-b border-[#EFEEF3] text-[11px] font-semibold tracking-[0.05em] text-[#6B6F8A]">
                <th className="pb-3 pr-4">CUSTOMER</th>
                <th className="pb-3 pr-4">TYPE</th>
                <th className="pb-3 pr-4">AMOUNT</th>
                <th className="pb-3 pr-4">CHANNEL</th>
                <th className="pb-3 pr-4">STATUS</th>
                <th className="pb-3 text-right">TIME</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEEF3] text-[14px]">
              {overviewTxs.map((tx) => (
                <tr key={tx.reference} className="hover:bg-[#F5F4F1]/50">
                  <td className="py-3.5 pr-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-medium text-[#15193B]"
                        style={{ backgroundColor: tx.avatarBg }}
                      >
                        {tx.initials}
                      </div>
                      <div>
                        <div className="font-medium text-[#0E1028]">
                          {tx.customerName}
                        </div>
                        <div className="text-[12px] text-[#6B6F8A]">
                          {tx.accountNumber}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 pr-4 text-[#0E1028]">{tx.type}</td>
                  <td className="py-3.5 pr-4 font-medium text-[#0E1028]">
                    {tx.amountFormatted}
                  </td>
                  <td className="py-3.5 pr-4 text-[#0E1028]">{tx.channel}</td>
                  <td className="py-3.5 pr-4">
                    <StatusPill
                      label={tx.status}
                      tone={txStatusTone(tx.status)}
                    />
                  </td>
                  <td className="py-3.5 text-right text-[#0E1028]">
                    {tx.timeLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
