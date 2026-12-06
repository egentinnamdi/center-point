"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Maximize2,
  UserRound,
  X,
} from "lucide-react"
import { useAdminStore } from "@/components/admin/AdminStoreProvider"
import { StatusPill } from "@/components/admin/StatusPill"
import { fetchVerificationDetail } from "@/lib/admin/admin-service"
import type { DecisionAction, VerificationApplication } from "@/lib/admin/types"

const TIER_OPTIONS = [
  "Tier 1 · ₦50k/day",
  "Tier 2 · ₦200k/day",
  "Tier 3 · ₦5m/day",
]

export function KycReviewView({ id }: { id: string }) {
  const { verifications, decideApplication, escalateToMlro, showToast } =
    useAdminStore()

  const cached = verifications.find((v) => v.id === id && v.kind === "individual")
  const [detailApp, setDetailApp] = useState<VerificationApplication | null>(
    cached ?? null
  )
  const [loadingDetail, setLoadingDetail] = useState(!cached)
  const [decision, setDecision] = useState<DecisionAction>("approve")
  const [tier, setTier] = useState(
    cached?.assignedTier ?? "Tier 2 · ₦200k/day"
  )
  const [note, setNote] = useState(cached?.auditNote ?? "")
  const [submitting, setSubmitting] = useState(false)
  const [zoomSelfie, setZoomSelfie] = useState(false)

  // Always hydrate fresh detail (including a fresh presigned Neon Object Storage selfie URL)
  useEffect(() => {
    let active = true
    async function load() {
      setLoadingDetail(true)
      try {
        const { application } = await fetchVerificationDetail(id)
        if (!active) return
        setDetailApp(application)
        setTier(application.assignedTier ?? "Tier 2 · ₦200k/day")
        setNote(application.auditNote ?? "")
      } catch {
        // Fallback to cached list row if available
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
        Loading applicant KYC record and biometric selfie…
      </div>
    )
  }

  if (!app) {
    return (
      <div className="space-y-4 rounded-[20px] bg-white p-8">
        <h2 className="text-[20px] font-semibold text-[#15193B]">
          Application not found
        </h2>
        <p className="text-[14px] text-[#6B6F8A]">
          This KYC application may have been removed or the ID is invalid.
        </p>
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
        assignedTier: tier,
        note,
      })
      const refreshed = await fetchVerificationDetail(app.id)
      setDetailApp(refreshed.application)
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not save decision."
      )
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

  const idLabel = app.idType ? app.idType.toUpperCase() : "NIN / BVN"

  const detailRows: [string, string][] = [
    ["Full name", app.fullName ?? app.applicantName],
    ["Phone", app.phone ?? app.identifierSubtext],
    ["Email", app.email ?? "Not provided"],
    ["Date of birth", app.dob ?? "Not provided"],
    [idLabel, app.ninMasked ?? "Not submitted"],
    ["Address", app.address ?? "Nigeria"],
    ["Device", app.device ?? "Center Point Mobile App"],
    ["IP / location", app.ipLocation ?? "Nigeria"],
    ["Account no.", `${app.accountNumber} · 9PSB`],
    ["Balance", app.balanceLabel ?? "₦0.00 (PND)"],
  ]

  const statusBadge =
    app.status === "Approved"
      ? { label: "Approved · Active", tone: "success" as const }
      : app.status === "Rejected"
        ? { label: "Rejected · Closed", tone: "danger" as const }
        : app.status === "Resubmitted"
          ? { label: "Action needed", tone: "info" as const }
          : app.status === "Flagged"
            ? { label: "Escalated · MLRO", tone: "danger" as const }
            : { label: "PND · Restricted", tone: "warning" as const }

  return (
    <div className="space-y-6">
      {/* Applicant Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link
            href="/admin/verifications"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#0E1028] transition-colors hover:bg-[#EFEEF3]"
            aria-label="Back to verification queue"
          >
            <ArrowLeft className="h-[18px] w-[18px]" />
          </Link>
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[14px] font-medium"
            style={{ backgroundColor: app.avatarBg, color: app.avatarText }}
          >
            {app.initials}
          </div>
          <div>
            <h2 className="text-[28px] font-bold leading-9 tracking-[-0.02em] text-[#15193B]">
              {app.applicantName}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <StatusPill label={statusBadge.label} tone={statusBadge.tone} />
              <StatusPill label="Individual" tone="info" />
              <span className="text-[12px] font-medium text-[#6B6F8A]">
                Application {app.referenceCode} · submitted {app.submittedAt}
              </span>
            </div>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-[12px] font-medium text-[#6B6F8A]">
            SLA status
          </div>
          <div className="text-[22px] font-semibold text-[#B7791F]">
            {app.slaLabel}
          </div>
        </div>
      </div>

      {/* 3-Column Review Workspace */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1fr_1.15fr_1fr]">
        {/* Left: Applicant Details */}
        <section className="rounded-[20px] bg-white p-6">
          <h3 className="text-[18px] font-semibold text-[#0E1028]">
            Applicant details
          </h3>
          <dl className="mt-4 space-y-3.5 text-[14px]">
            {detailRows.map(([label, value]) => (
              <div
                key={label}
                className="grid grid-cols-[110px_1fr] items-start gap-3"
              >
                <dt className="text-[#6B6F8A]">{label}</dt>
                <dd className="break-words font-medium text-[#0E1028]">
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Center: Identity Match + Live Neon Object Storage Selfie + Automated Checks */}
        <div className="space-y-5">
          <section className="rounded-[20px] bg-white p-6">
            <h3 className="text-[18px] font-semibold text-[#0E1028]">
              Identity match
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-4">
              <div>
                <div className="flex aspect-[4/4.3] items-center justify-center rounded-2xl bg-[#EFEEF3] text-[#8A8EB0]">
                  <UserRound className="h-14 w-14 stroke-[1.5]" />
                </div>
                <div className="mt-2.5 text-[14px] font-medium text-[#0E1028]">
                  {idLabel} photo
                </div>
                <div className="text-[12px] text-[#6B6F8A]">
                  {app.idType === "bvn" ? "NIBSS record" : "NIMC record"}
                </div>
              </div>
              <div>
                <div className="group relative flex aspect-[4/4.3] items-center justify-center overflow-hidden rounded-2xl bg-[#EFEEF3] text-[#8A8EB0]">
                  {app.selfiePreviewUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={app.selfiePreviewUrl}
                        alt={`${app.applicantName} live selfie`}
                        className="h-full w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setZoomSelfie(true)}
                        title="Enlarge selfie"
                        className="absolute right-2 top-2 rounded-lg bg-[#15193B]/75 p-1.5 text-white opacity-90 transition-opacity hover:opacity-100"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <UserRound className="h-14 w-14 stroke-[1.5]" />
                  )}
                </div>
                <div className="mt-2.5 text-[14px] font-medium text-[#0E1028]">
                  Live selfie
                </div>
                <div className="text-[12px] text-[#6B6F8A]">
                  {app.selfiePreviewUrl
                    ? `Stored in Neon Object Storage${app.selfieCapturedAt ? ` · ${app.selfieCapturedAt}` : ""}`
                    : "No selfie uploaded yet"}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEEF3] pt-4">
              <div className="flex items-center gap-2.5">
                <span className="text-[14px] text-[#6B6F8A]">Face match</span>
                <span className="text-[26px] font-bold leading-none text-[#12A150]">
                  {app.faceMatchScore !== null ? `${app.faceMatchScore}%` : "—"}
                </span>
                {app.faceMatchScore !== null ? (
                  <StatusPill
                    label={
                      app.faceMatchScore >= 85 ? "Strong match" : "Review match"
                    }
                    tone={app.faceMatchScore >= 85 ? "success" : "warning"}
                  />
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[14px] text-[#6B6F8A]">Liveness</span>
                <StatusPill
                  label={app.livenessScore ?? "Pending"}
                  tone={
                    app.livenessScore?.startsWith("Passed")
                      ? "success"
                      : "warning"
                  }
                />
              </div>
            </div>
          </section>

          <section className="rounded-[20px] bg-white p-6">
            <h3 className="text-[18px] font-semibold text-[#0E1028]">
              Automated checks
            </h3>
            <div className="mt-4 divide-y divide-[#EFEEF3]">
              {(app.automatedChecks ?? []).map((check) => (
                <div
                  key={check.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3">
                    {check.tone === "success" ? (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E3F6EB] text-[#12A150]">
                        <Check className="h-4 w-4" />
                      </div>
                    ) : (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FFF4DE] text-[#B7791F]">
                        <AlertTriangle className="h-3.5 w-3.5" />
                      </div>
                    )}
                    <span className="text-[14px] font-medium text-[#0E1028]">
                      {check.label}
                    </span>
                  </div>
                  <span
                    className={
                      check.tone === "warning"
                        ? "text-[12px] font-medium text-[#B7791F]"
                        : check.tone === "danger"
                          ? "text-[12px] font-medium text-[#E5484D]"
                          : "text-[12px] font-medium text-[#6B6F8A]"
                    }
                  >
                    {check.result}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Decision Panel */}
        <section className="rounded-[20px] bg-white p-6">
          <h3 className="text-[18px] font-semibold text-[#0E1028]">Decision</h3>
          <div className="mt-4 space-y-3">
            <DecisionRadioCard
              selected={decision === "approve"}
              activeBorder="border-[#12A150] bg-[#F2FBF5]"
              activeDot="bg-[#12A150]"
              title="Approve & lift PND"
              subtitle="Unlocks transfers, bills and airtime immediately"
              onClick={() => setDecision("approve")}
            />
            <DecisionRadioCard
              selected={decision === "resubmit"}
              activeBorder="border-[#FF6B2C] bg-[#FFF8F4]"
              activeDot="bg-[#FF6B2C]"
              title="Request resubmission"
              subtitle="Shows your note in the app so the user retakes KYC"
              onClick={() => setDecision("resubmit")}
            />
            <DecisionRadioCard
              selected={decision === "reject"}
              activeBorder="border-[#E5484D] bg-[#FFF5F5]"
              activeDot="bg-[#E5484D]"
              title="Reject application"
              subtitle="Closes account and revokes active mobile sessions"
              onClick={() => setDecision("reject")}
            />
          </div>

          {/* Tier Selector */}
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-[#F5F4F1] px-4 py-3">
            <span className="text-[14px] text-[#6B6F8A]">Assign tier</span>
            <div className="relative flex items-center">
              <select
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                aria-label="Assign tier"
                className="appearance-none bg-transparent pr-6 text-right text-[14px] font-medium text-[#0E1028] focus:outline-none"
              >
                {TIER_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-0 h-4 w-4 text-[#6B6F8A]" />
            </div>
          </div>

          {/* Audit Note */}
          <div className="mt-4">
            <label
              htmlFor="kyc-audit-note"
              className="block text-[14px] font-medium text-[#0E1028]"
            >
              Note (saved to audit log)
            </label>
            <textarea
              id="kyc-audit-note"
              rows={4}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add compliance note or resubmission instructions…"
              className="mt-2 w-full rounded-xl border border-[#E4E4EA] bg-white p-3 text-[13px] leading-5 text-[#0E1028] placeholder:text-[#8A8EB0] focus:border-[#FF6B2C] focus:outline-none"
            />
          </div>

          {/* Actions */}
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

      {/* Selfie Lightbox */}
      {zoomSelfie && app.selfiePreviewUrl ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1028]/75 p-4"
          onClick={() => setZoomSelfie(false)}
        >
          <div
            className="relative max-h-[85vh] max-w-lg overflow-hidden rounded-3xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomSelfie(false)}
              className="absolute right-5 top-5 rounded-full bg-[#15193B]/80 p-2 text-white"
            >
              <X className="h-4 w-4" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={app.selfiePreviewUrl}
              alt={`${app.applicantName} full selfie`}
              className="max-h-[78vh] w-full rounded-2xl object-contain"
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}

function DecisionRadioCard({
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
