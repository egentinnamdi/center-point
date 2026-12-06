"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import { ChevronDown, RefreshCw, SlidersHorizontal } from "lucide-react"
import { useAdminStore } from "@/components/admin/AdminStoreProvider"
import { StatusPill } from "@/components/admin/StatusPill"
import type { ApplicationStatus, Tone } from "@/lib/admin/types"

export type QueueTab = "all" | "individuals" | "businesses" | "resubmitted"
type SortMode = "newest" | "sla" | "face"

const PAGE_SIZE = 10

function statusTone(status: ApplicationStatus): Tone {
  switch (status) {
    case "In review":
    case "Resubmitted":
      return "info"
    case "PND":
      return "warning"
    case "Flagged":
    case "Rejected":
      return "danger"
    case "Approved":
      return "success"
  }
}

export function VerificationQueueView({
  initialTab = "all",
}: {
  initialTab?: QueueTab
}) {
  const { verifications, counts, loading, globalSearch, refreshAll } =
    useAdminStore()
  const [activeTab, setActiveTab] = useState<QueueTab>(initialTab)
  const [sortMode, setSortMode] = useState<SortMode>("newest")
  const [onlyFlagged, setOnlyFlagged] = useState(false)
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase()
    const list = verifications.filter((app) => {
      if (activeTab === "individuals" && app.kind !== "individual") return false
      if (activeTab === "businesses" && app.kind !== "business") return false
      if (activeTab === "resubmitted" && app.status !== "Resubmitted")
        return false
      if (onlyFlagged && app.status !== "Flagged" && app.slaTone !== "danger") {
        return false
      }
      if (!q) return true
      return (
        app.applicantName.toLowerCase().includes(q) ||
        app.identifierSubtext.toLowerCase().includes(q) ||
        app.referenceCode.toLowerCase().includes(q) ||
        app.accountNumber.toLowerCase().includes(q) ||
        app.id.toLowerCase().includes(q)
      )
    })

    if (sortMode === "sla") {
      return [...list].sort((a, b) => a.slaUrgencyHours - b.slaUrgencyHours)
    }
    if (sortMode === "face") {
      return [...list].sort(
        (a, b) => (b.faceMatchScore ?? -1) - (a.faceMatchScore ?? -1)
      )
    }
    return list
  }, [activeTab, globalSearch, onlyFlagged, sortMode, verifications])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  )

  const tabs: { id: QueueTab; label: string }[] = [
    { id: "all", label: `All (${counts.total})` },
    { id: "individuals", label: `Individuals (${counts.individuals})` },
    { id: "businesses", label: `Businesses (${counts.businesses})` },
    { id: "resubmitted", label: `Action needed (${counts.resubmitted})` },
  ]

  const sortLabel =
    sortMode === "newest"
      ? "Sort: Newest first"
      : sortMode === "sla"
        ? "Sort: SLA urgent"
        : "Sort: Highest match"

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-[28px] font-bold leading-9 tracking-[-0.02em] text-[#15193B]">
            KYC / KYB applications
          </h2>
          <p className="mt-1 text-[15px] text-[#6B6F8A]">
            Accounts stay on Post-No-Debit (PND) until approved here. SLA:
            individuals 24h, businesses 48h.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshAll()}
          disabled={loading}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E4E4EA] bg-white px-4 text-[14px] font-medium text-[#15193B] hover:bg-[#F5F4F1] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Sync queue
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-[14px] bg-[#EFEEF3] p-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id)
                  setPage(1)
                }}
                className={
                  active
                    ? "rounded-[10px] bg-white px-4 py-2 text-[14px] font-medium text-[#15193B] shadow-xs"
                    : "rounded-[10px] px-4 py-2 text-[14px] font-medium text-[#6B6F8A] hover:text-[#15193B]"
                }
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setOnlyFlagged((v) => !v)
              setPage(1)
            }}
            className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3.5 text-[14px] font-medium transition-colors ${
              onlyFlagged
                ? "border-[#FF6B2C] bg-[#FFF8F4] text-[#FF6B2C]"
                : "border-[#E4E4EA] bg-white text-[#0E1028] hover:bg-[#F5F4F1]"
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            {onlyFlagged ? "Flagged / Overdue" : "Filters"}
          </button>

          <button
            type="button"
            onClick={() =>
              setSortMode((m) =>
                m === "newest" ? "sla" : m === "sla" ? "face" : "newest"
              )
            }
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E4E4EA] bg-white px-3.5 text-[14px] font-medium text-[#0E1028] hover:bg-[#F5F4F1]"
          >
            {sortLabel}
            <ChevronDown className="h-4 w-4 text-[#6B6F8A]" />
          </button>
        </div>
      </div>

      {/* Applications Table */}
      <div className="overflow-hidden rounded-[20px] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left">
            <thead>
              <tr className="border-b border-[#EFEEF3] bg-[#F5F4F1]/60 text-[11px] font-semibold tracking-[0.05em] text-[#6B6F8A]">
                <th className="py-3.5 pl-6 pr-4">APPLICANT</th>
                <th className="py-3.5 pr-4">TYPE</th>
                <th className="py-3.5 pr-4">SUBMITTED</th>
                <th className="py-3.5 pr-4">ID CHECK</th>
                <th className="py-3.5 pr-4">FACE MATCH</th>
                <th className="py-3.5 pr-4">SLA</th>
                <th className="py-3.5 pr-4">STATUS</th>
                <th className="py-3.5 pl-2 pr-6 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEEF3] text-[14px]">
              {pageItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-12 text-center text-[14px] text-[#6B6F8A]"
                  >
                    No matching KYC/KYB applications found.
                  </td>
                </tr>
              ) : (
                pageItems.map((app) => {
                  const reviewHref =
                    app.kind === "business"
                      ? `/admin/verifications/kyb/${app.id}`
                      : `/admin/verifications/kyc/${app.id}`
                  const isPendingIndividual =
                    app.kind === "individual" &&
                    app.status !== "Approved" &&
                    app.status !== "Rejected"
                  const faceColor =
                    app.faceMatchScore === null
                      ? "text-[#0E1028]"
                      : app.faceMatchScore >= 90
                        ? "font-medium text-[#12A150]"
                        : app.faceMatchScore >= 80
                          ? "font-medium text-[#B7791F]"
                          : "font-medium text-[#E5484D]"

                  return (
                    <tr
                      key={app.id}
                      className={
                        isPendingIndividual
                          ? "bg-[#FFF8F4] hover:bg-[#FFF4EC]"
                          : "hover:bg-[#F5F4F1]/50"
                      }
                    >
                      <td className="py-3.5 pl-6 pr-4">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-medium text-[#15193B]"
                            style={{ backgroundColor: app.avatarBg }}
                          >
                            {app.initials}
                          </div>
                          <div>
                            <div className="font-medium text-[#0E1028]">
                              {app.applicantName}
                            </div>
                            <div className="text-[12px] text-[#6B6F8A]">
                              {app.identifierSubtext} · {app.accountNumber}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-4 text-[#0E1028]">
                        {app.typeLabel}
                      </td>
                      <td className="py-3.5 pr-4 text-[#0E1028]">
                        {app.submittedAt}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusPill
                          label={app.idCheckLabel}
                          tone={app.idCheckTone}
                        />
                      </td>
                      <td className={`py-3.5 pr-4 ${faceColor}`}>
                        {app.faceMatchScore !== null
                          ? `${app.faceMatchScore}%`
                          : "—"}
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusPill label={app.slaLabel} tone={app.slaTone} />
                      </td>
                      <td className="py-3.5 pr-4">
                        <StatusPill
                          label={app.status}
                          tone={statusTone(app.status)}
                        />
                      </td>
                      <td className="py-3.5 pl-2 pr-6 text-right">
                        <Link
                          href={reviewHref}
                          className="inline-flex h-9 items-center justify-center rounded-[10px] bg-[#15193B] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#262B5E]"
                        >
                          Review
                        </Link>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[#6B6F8A]">
          Showing{" "}
          {filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1}–
          {Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}{" "}
          applications ({counts.pending} pending review)
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="h-10 rounded-xl border border-[#E4E4EA] bg-white px-4 text-[14px] font-medium text-[#0E1028] hover:bg-[#F5F4F1] disabled:opacity-40"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="h-10 rounded-xl bg-[#15193B] px-5 text-[14px] font-medium text-white hover:bg-[#262B5E] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}
