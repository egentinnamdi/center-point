"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Eye,
  FileText,
  X,
} from "lucide-react"
import { useAdminStore } from "@/components/admin/AdminStoreProvider"
import { StatusPill } from "@/components/admin/StatusPill"
import { fetchVerificationDetail } from "@/lib/admin/admin-service"
import type {
  DecisionAction,
  KybDocumentItem,
  VerificationApplication,
} from "@/lib/admin/types"

export function KybReviewView({ id }: { id: string }) {
  const {
    verifications,
    decideApplication,
    escalateToMlro,
    toggleDocumentVerified,
    showToast,
  } = useAdminStore()

  const cached = verifications.find((v) => v.id === id && v.kind === "business")
  const [detailApp, setDetailApp] = useState<VerificationApplication | null>(
    cached ?? null
  )
  const [loadingDetail, setLoadingDetail] = useState(!cached)
  const [decision, setDecision] = useState<DecisionAction>("approve")
  const [note, setNote] = useState(cached?.auditNote ?? "")
  const [submitting, setSubmitting] = useState(false)
  const [previewDoc, setPreviewDoc] = useState<KybDocumentItem | null>(null)

  useEffect(() => {
    let active = true
    async function load() {
      setLoadingDetail(true)
      try {
        const { application } = await fetchVerificationDetail(id)
        if (!active) return
        setDetailApp(application)
        setNote(application.auditNote ?? "")
      } catch {
        // Fallback to cached row
      } finally {
        if (active) setLoadingDetail(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [id])

  const app = detailApp ?? cached

  if (loadingDetail && !app) {
    return (
      <div className="rounded-[20px] bg-white p-8 text-[14px] text-[#6B6F8A]">
        Loading Business KYB application…
      </div>
    )
  }

  if (!app) {
    return (
      <div className="space-y-4 rounded-[20px] bg-white p-8">
        <h2 className="text-[20px] font-semibold text-[#15193B]">
          Business application not found
        </h2>
        <Link
          href="/admin/verifications"
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#15193B] px-4 text-[14px] font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to queue
        </Link>
      </div>
    )
  }

  const handleConfirm = async () => {
    setSubmitting(true)
    try {
      await decideApplication({
        id: app.id,
        action: decision,
        note,
      })
      const refreshed = await fetchVerificationDetail(app.id)
      setDetailApp(refreshed.application)
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save decision.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleEscalate = async () => {
    setSubmitting(true)
    try {
      await escalateToMlro(app.id, note)
      const refreshed = await fetchVerificationDetail(app.id)
      setDetailApp(refreshed.application)
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Escalation failed.")
    } finally {
      setSubmitting(false)
    }
  }

  const handleToggleDoc = async (docId: string) => {
    try {
      await toggleDocumentVerified(app.id, docId)
      const refreshed = await fetchVerificationDetail(app.id)
      setDetailApp(refreshed.application)
      setPreviewDoc(null)
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to update document.")
    }
  }

  const companyRows: { label: string; value: string; highlight?: boolean }[] = [
    { label: "Registered name", value: app.applicantName },
    { label: "RC number", value: app.rcNumber ?? app.identifierSubtext },
    {
      label: "CAC status",
      value: app.cacStatus ?? "Active (CAC API)",
      highlight: true,
    },
    { label: "Incorporated", value: app.incorporatedDate ?? "—" },
    { label: "TIN", value: app.tin ?? "—" },
    { label: "Industry", value: app.industry ?? "—" },
    { label: "Address", value: app.address ?? "—" },
    { label: "Volume", value: app.monthlyVolume ?? "—" },
    { label: "Account no.", value: app.accountNumber },
  ]

  const statusBadge =
    app.status === "Approved"
      ? { label: "Approved · Active", tone: "success" as const }
      : app.status === "Rejected"
        ? { label: "Rejected", tone: "danger" as const }
        : app.status === "Flagged"
          ? { label: "Escalated · MLRO", tone: "danger" as const }
          : { label: "PND · Restricted", tone: "warning" as const }

  return (
    <div className="space-y-6">
      {/* Company Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/admin/verifications"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0E1028] transition-colors hover:bg-[#EFEEF3]"
            aria-label="Back to verification queue"
          >
            <ArrowLeft className="h-[18px] w-[18px]" />
          </Link>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-[#15193B] text-[16px] font-medium text-white">
            {app.initials}
          </div>
          <div>
            <h2 className="text-[28px] font-bold leading-9 tracking-[-0.02em] text-[#15193B]">
              {app.applicantName}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <StatusPill label={statusBadge.label} tone={statusBadge.tone} />
              <StatusPill label="Business · KYB" tone="info" />
              <span className="text-[12px] font-medium text-[#6B6F8A]">
                Application {app.referenceCode} · submitted {app.submittedAt}
              </span>
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-[12px] font-medium text-[#6B6F8A]">SLA</div>
          <div className="text-[22px] font-semibold text-[#E5484D]">
            {app.slaLabel}
          </div>
        </div>
      </div>

      {/* 3-Column Review Workspace */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_1.18fr_1fr]">
        {/* Left: Company Details */}
        <section className="rounded-[20px] bg-white p-6">
          <h3 className="text-[18px] font-semibold text-[#0E1028]">
            Company details
          </h3>
          <dl className="mt-4 space-y-3.5 text-[14px]">
            {companyRows.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[120px_1fr] items-start gap-3"
              >
                <dt className="text-[#6B6F8A]">{row.label}</dt>
                <dd
                  className={
                    row.highlight
                      ? "font-medium text-[#12A150]"
                      : "break-words font-medium text-[#0E1028]"
                  }
                >
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Center: Documents + Directors & Beneficial Owners */}
        <div className="space-y-5">
          <section className="rounded-[20px] bg-white p-6">
            <h3 className="text-[18px] font-semibold text-[#0E1028]">
              Documents
            </h3>
            <div className="mt-4 divide-y divide-[#EFEEF3]">
              {(app.documents ?? []).map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-3.5 py-3.5 first:pt-1 last:pb-1"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F5F4F1] text-[#15193B]">
                    <FileText className="h-[18px] w-[18px]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-medium text-[#0E1028]">
                      {doc.title}
                    </div>
                    <div className="mt-0.5 text-[12px] text-[#6B6F8A]">
                      {doc.meta}
                    </div>
                    <div className="mt-1.5">
                      <StatusPill
                        label={doc.status}
                        tone={doc.status === "Verified" ? "success" : "warning"}
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E4E4EA] bg-white text-[#15193B] transition-colors hover:bg-[#F5F4F1]"
                    aria-label={`Inspect ${doc.title}`}
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[20px] bg-white p-6">
            <h3 className="text-[18px] font-semibold text-[#0E1028]">
              Directors & beneficial owners
            </h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[#EFEEF3] text-[11px] font-semibold tracking-[0.05em] text-[#6B6F8A]">
                    <th className="pb-2.5 pr-3">DIRECTOR / OWNER</th>
                    <th className="pb-2.5 pr-3">SHARES</th>
                    <th className="pb-2.5 text-right">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEEF3] text-[14px]">
                  {(app.directors ?? []).map((dir) => (
                    <tr key={dir.id}>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-3">
                          <div
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-medium text-[#15193B]"
                            style={{ backgroundColor: dir.avatarBg }}
                          >
                            {dir.initials}
                          </div>
                          <div>
                            <div className="font-medium text-[#0E1028]">
                              {dir.name}
                            </div>
                            <div className="text-[12px] text-[#6B6F8A]">
                              {dir.role}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-3 text-[#0E1028]">{dir.shares}</td>
                      <td className="py-3 text-right">
                        <StatusPill
                          label={dir.status}
                          tone={
                            dir.status === "Verified" ? "success" : "warning"
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Right: Decision Panel */}
        <section className="rounded-[20px] bg-white p-6">
          <h3 className="text-[18px] font-semibold text-[#0E1028]">Decision</h3>
          <div className="mt-4 space-y-3">
            <KybDecisionCard
              selected={decision === "approve"}
              activeBorder="border-[#12A150] bg-[#F2FBF5]"
              activeDot="bg-[#12A150]"
              title="Approve & lift PND"
              subtitle="All directors verified, docs checked"
              onClick={() => setDecision("approve")}
            />
            <KybDecisionCard
              selected={decision === "resubmit"}
              activeBorder="border-[#FF6B2C] bg-[#FFF8F4]"
              activeDot="bg-[#FF6B2C]"
              title="Request more information"
              subtitle="e.g. outstanding director KYC"
              onClick={() => setDecision("resubmit")}
            />
            <KybDecisionCard
              selected={decision === "reject"}
              activeBorder="border-[#E5484D] bg-[#FFF5F5]"
              activeDot="bg-[#E5484D]"
              title="Reject application"
              subtitle="Close account and notify customer"
              onClick={() => setDecision("reject")}
            />
          </div>

          <div className="mt-4">
            <label
              htmlFor="kyb-audit-note"
              className="block text-[14px] font-medium text-[#0E1028]"
            >
              Note (saved to audit log)
            </label>
            <textarea
              id="kyb-audit-note"
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="mt-2 w-full rounded-xl border border-[#E4E4EA] bg-white p-3 text-[13px] leading-5 text-[#0E1028] focus:border-[#FF6B2C] focus:outline-none"
            />
          </div>

          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirm()}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2C] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#ea5d21] disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              {submitting ? "Saving to Neon…" : "Confirm decision"}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleEscalate()}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E4E4EA] bg-white px-4 text-[14px] font-medium text-[#15193B] transition-colors hover:bg-[#F5F4F1] disabled:opacity-60"
            >
              <AlertTriangle className="h-4 w-4" />
              Escalate to MLRO
            </button>
          </div>
        </section>
      </div>

      {/* Document Inspector Modal */}
      {previewDoc ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1028]/55 p-4">
          <div className="w-full max-w-lg rounded-[24px] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h4 className="text-[18px] font-semibold text-[#15193B]">
                  {previewDoc.title}
                </h4>
                <p className="mt-0.5 text-[13px] text-[#6B6F8A]">
                  {previewDoc.meta}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="rounded-full bg-[#F5F4F1] p-1.5 text-[#0E1028] hover:bg-[#EFEEF3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 flex h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-[#E4E4EA] bg-[#F5F4F1] p-6 text-center">
              <FileText className="h-10 w-10 text-[#6B6F8A]" />
              <p className="mt-3 text-[14px] font-medium text-[#15193B]">
                {previewDoc.title}
              </p>
              <p className="mt-1 text-[12px] text-[#6B6F8A]">
                Review verification status below — updates persist directly to
                Neon Postgres and the audit log.
              </p>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="h-10 rounded-xl border border-[#E4E4EA] px-4 text-[14px] font-medium text-[#0E1028] hover:bg-[#F5F4F1]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => void handleToggleDoc(previewDoc.id)}
                className="h-10 rounded-xl bg-[#15193B] px-4 text-[14px] font-medium text-white hover:bg-[#262B5E]"
              >
                {previewDoc.status === "Verified"
                  ? "Mark as To review"
                  : "Mark as Verified"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function KybDecisionCard({
  selected,
  activeBorder,
  activeDot,
  title,
  subtitle,
  onClick,
}: {
  selected: boolean
  activeBorder: string
  activeDot: string
  title: string
  subtitle: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-colors ${
        selected
          ? `${activeBorder} border-[1.5px]`
          : "border-[#E4E4EA] bg-white hover:bg-[#F5F4F1]/60"
      }`}
    >
      <span
        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
          selected ? `${activeDot} border-transparent` : "border-[#C9CCE8]"
        }`}
      >
        {selected ? <span className="h-2 w-2 rounded-full bg-white" /> : null}
      </span>
      <span className="min-w-0">
        <span className="block text-[14px] font-medium text-[#0E1028]">
          {title}
        </span>
        <span className="mt-0.5 block text-[12px] text-[#6B6F8A]">
          {subtitle}
        </span>
      </span>
    </button>
  )
}
