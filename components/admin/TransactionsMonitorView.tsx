"use client"

import React, { useMemo, useState } from "react"
import { Download, RefreshCw, ShieldAlert, X } from "lucide-react"
import { useAdminStore } from "@/components/admin/AdminStoreProvider"
import { StatusPill } from "@/components/admin/StatusPill"
import type { AdminTransactionItem, Tone } from "@/lib/admin/types"

export type TxFilter = "all" | "transfers" | "bills" | "airtime_data" | "flagged"

function statusTone(status: AdminTransactionItem["status"]): Tone {
  switch (status) {
    case "Successful":
      return "success"
    case "Processing":
    case "Awaiting approval":
      return "warning"
    case "Held":
      return "info"
    case "Reversed":
      return "danger"
  }
}

export function TransactionsMonitorView({
  initialFilter = "all",
}: {
  initialFilter?: TxFilter
}) {
  const {
    admin,
    kpis,
    transactions,
    loading,
    globalSearch,
    refreshAll,
    releaseHeldTransaction,
    flagOrFreezeTransaction,
    exportTransactionsCsv,
  } = useAdminStore()

  const isHigherAdmin = Boolean(
    admin?.isHigherAdmin || admin?.role === "super_admin"
  )

  const [filter, setFilter] = useState<TxFilter>(initialFilter)
  const [selectedTx, setSelectedTx] = useState<AdminTransactionItem | null>(
    null
  )
  const [mutating, setMutating] = useState(false)

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    return transactions.filter((tx) => {
      if (filter === "transfers" && tx.category !== "transfers") return false
      if (filter === "bills" && tx.category !== "bills") return false
      if (filter === "airtime_data" && tx.category !== "airtime_data")
        return false
      if (filter === "flagged" && !tx.isFlagged && tx.status !== "Held")
        return false
      if (!q) return true
      return (
        tx.reference.toLowerCase().includes(q) ||
        tx.customerName.toLowerCase().includes(q) ||
        tx.accountNumber.toLowerCase().includes(q) ||
        tx.channel.toLowerCase().includes(q)
      )
    })
  }, [filter, globalSearch, transactions])

  const pills: { id: TxFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "transfers", label: "Transfers" },
    { id: "bills", label: "Bills" },
    { id: "airtime_data", label: "Airtime & data" },
    { id: "flagged", label: `Flagged (${kpis.flaggedCount})` },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[28px] font-bold leading-9 tracking-[-0.02em] text-[#15193B]">
          Transactions
        </h2>
        <p className="mt-1 text-[15px] text-[#6B6F8A]">
          Real-time feed from NIP, VTU and biller partners. High-risk items are
          held for review.
        </p>
      </div>

      {/* 4 Live Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[20px] bg-white p-5">
          <div className="text-[14px] text-[#6B6F8A]">Transactions logged</div>
          <div className="mt-2 text-[24px] font-bold text-[#15193B]">
            {kpis.transactionsTodayCount.toLocaleString()}
          </div>
          <div className="mt-2.5">
            <StatusPill label="Live ledger" tone="success" />
          </div>
        </div>

        <div className="rounded-[20px] bg-white p-5">
          <div className="text-[14px] text-[#6B6F8A]">Total value</div>
          <div className="mt-2 text-[24px] font-bold text-[#15193B]">
            {kpis.transferVolumeTodayFormatted}
          </div>
          <div className="mt-2.5">
            <StatusPill label={`${kpis.successRatePercent}% ok`} tone="success" />
          </div>
        </div>

        <div className="rounded-[20px] bg-white p-5">
          <div className="text-[14px] text-[#6B6F8A]">Failed / reversed</div>
          <div className="mt-2 text-[24px] font-bold text-[#15193B]">
            {kpis.failedOrReversedCount}
          </div>
          <div className="mt-2.5">
            <StatusPill
              label={kpis.failedOrReversedCount > 0 ? "Reviewed" : "Zero"}
              tone={kpis.failedOrReversedCount > 0 ? "warning" : "success"}
            />
          </div>
        </div>

        <div className="rounded-[20px] bg-white p-5">
          <div className="text-[14px] text-[#6B6F8A]">Flagged for review</div>
          <div className="mt-2 text-[24px] font-bold text-[#15193B]">
            {kpis.flaggedCount}
          </div>
          <div className="mt-2.5">
            <StatusPill
              label={kpis.flaggedCount > 0 ? "Needs action" : "All clear"}
              tone={kpis.flaggedCount > 0 ? "danger" : "success"}
            />
          </div>
        </div>
      </div>

      {/* Filter Pills + Refresh & Export */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {pills.map((pill) => {
            const active = filter === pill.id
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setFilter(pill.id)}
                className={
                  active
                    ? "rounded-full bg-[#15193B] px-4 py-2 text-[14px] font-medium text-white"
                    : "rounded-full border border-[#E4E4EA] bg-white px-4 py-2 text-[14px] font-medium text-[#0E1028] hover:bg-[#F5F4F1]"
                }
              >
                {pill.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void refreshAll()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E4E4EA] bg-white px-3.5 text-[14px] font-medium text-[#0E1028] hover:bg-[#F5F4F1] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>

          <button
            type="button"
            onClick={() => void exportTransactionsCsv()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E4E4EA] bg-white px-4 text-[14px] font-medium text-[#15193B] hover:bg-[#F5F4F1]"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Live Feed Table */}
      <div className="overflow-hidden rounded-[20px] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left">
            <thead>
              <tr className="border-b border-[#EFEEF3] bg-[#F5F4F1]/60 text-[11px] font-semibold tracking-[0.05em] text-[#6B6F8A]">
                <th className="py-3.5 pl-6 pr-4">REFERENCE</th>
                <th className="py-3.5 pr-4">CUSTOMER</th>
                <th className="py-3.5 pr-4">TYPE</th>
                <th className="py-3.5 pr-4">AMOUNT</th>
                <th className="py-3.5 pr-4">CHANNEL</th>
                <th className="py-3.5 pr-4">STATUS</th>
                <th className="py-3.5 pl-2 pr-6">RISK</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEEF3] text-[14px]">
              {filtered.map((tx) => {
                const isHeld = tx.status === "Held"
                const riskDotColor =
                  tx.riskTone === "danger"
                    ? "bg-[#E5484D]"
                    : tx.riskTone === "warning"
                      ? "bg-[#F5A524]"
                      : "bg-[#12A150]"
                return (
                  <tr
                    key={tx.reference}
                    onClick={() => setSelectedTx(tx)}
                    className={`cursor-pointer transition-colors ${
                      isHeld
                        ? "bg-[#FFF8F4] hover:bg-[#FFF2EA]"
                        : "hover:bg-[#F5F4F1]/50"
                    }`}
                  >
                    <td className="py-3.5 pl-6 pr-4 font-mono text-[12px] font-medium text-[#6B6F8A]">
                      {tx.reference}
                    </td>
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
                        tone={statusTone(tx.status)}
                      />
                    </td>
                    <td className="py-3.5 pl-2 pr-6">
                      <span
                        className={`inline-flex items-center gap-2 text-[14px] ${
                          tx.riskTone === "danger"
                            ? "font-medium text-[#E5484D]"
                            : "text-[#0E1028]"
                        }`}
                      >
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${riskDotColor}`}
                        />
                        {tx.riskLabel}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Transaction Risk Inspector Modal */}
      {selectedTx ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1028]/55 p-4">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[12px] font-medium text-[#6B6F8A]">
                  {selectedTx.reference}
                </div>
                <h4 className="mt-1 text-[20px] font-semibold text-[#15193B]">
                  {selectedTx.customerName} · {selectedTx.amountFormatted}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="rounded-full bg-[#F5F4F1] p-1.5 text-[#0E1028] hover:bg-[#EFEEF3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 rounded-2xl bg-[#F5F4F1] p-4 text-[14px]">
              <div className="flex justify-between">
                <span className="text-[#6B6F8A]">Type</span>
                <span className="font-medium text-[#0E1028]">
                  {selectedTx.type}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B6F8A]">Channel</span>
                <span className="font-medium text-[#0E1028]">
                  {selectedTx.channel}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B6F8A]">Account</span>
                <span className="font-medium text-[#0E1028]">
                  {selectedTx.accountNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B6F8A]">Risk signal</span>
                <span className="font-medium text-[#0E1028]">
                  {selectedTx.riskLabel}
                </span>
              </div>
            </div>

            {selectedTx.requiresHigherAdmin ? (
              <div className="mt-3 rounded-xl border border-[#F5A524]/30 bg-[#FFF8EB] px-3.5 py-2.5 text-[12px] leading-5 text-[#9A5B00]">
                <strong>Higher Admin Payout Approval:</strong> Customer wallet
                was debited and shown as Approved. Releasing dispatches the
                external payout; reversing refunds the customer.
                {!isHigherAdmin ? (
                  <span className="mt-1 block font-medium text-[#E5484D]">
                    Only a Higher Admin can release this payout.
                  </span>
                ) : null}
              </div>
            ) : null}

            {selectedTx.status === "Held" ? (
              <div className="mt-5 flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={mutating}
                  onClick={async () => {
                    setMutating(true)
                    try {
                      await flagOrFreezeTransaction(selectedTx.reference)
                      setSelectedTx(null)
                    } finally {
                      setMutating(false)
                    }
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-[#E4E4EA] text-[14px] font-medium text-[#E5484D] hover:bg-[#FFF5F5] disabled:opacity-60"
                >
                  <ShieldAlert className="h-4 w-4" />
                  Reverse & freeze
                </button>
                <button
                  type="button"
                  disabled={
                    mutating ||
                    (Boolean(selectedTx.requiresHigherAdmin) && !isHigherAdmin)
                  }
                  onClick={async () => {
                    setMutating(true)
                    try {
                      await releaseHeldTransaction(selectedTx.reference)
                      setSelectedTx(null)
                    } finally {
                      setMutating(false)
                    }
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center rounded-xl bg-[#12A150] text-[14px] font-medium text-white hover:bg-[#0f8b44] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {selectedTx.requiresHigherAdmin
                    ? "Approve & release"
                    : "Release hold"}
                </button>
              </div>
            ) : (
              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="h-10 rounded-xl bg-[#15193B] px-5 text-[14px] font-medium text-white hover:bg-[#262B5E]"
                >
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
