"use client"

import React, { useState } from "react"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  UserRound,
} from "lucide-react"
import { useAdminStore } from "@/components/admin/AdminStoreProvider"
import { StatusPill } from "@/components/admin/StatusPill"
import type { DecisionAction } from "@/lib/admin/types"

const TIER_OPTIONS = [
  "Tier 1 · ₦50k/day",
  "Tier 2 · ₦200k/day",
  "Tier 3 · ₦5m/day",
]

export function KycReviewView({ id }: { id: string }) {
  const { verifications, decideApplication, escalateToMlro } = useAdminStore()

  const app =
    verifications.find((v) => v.id === id && v.kind === "individual") ??
    verifications.find((v) => v.id === "KYC-20871") ??
    verifications[0]

  const [decision, setDecision] = useState<DecisionAction>("approve")
  const [tier, setTier] = useState(app.assignedTier ?? "Tier 2 · ₦200k/day")
  const [note, setNote] = useState(app.auditNote)
  const [submitting, setSubmitting] = useState(false)

  const handleConfirm = async () => {
    setSubmitting(true)
    await decideApplication({
      id: app.id,
      action: decision,
      assignedTier: tier,
      note,
    })
    setSubmitting(false)
  }

  const detailRows: [string, string][] = [
    ["Full name", app.fullName ?? app.applicantName],
    ["Phone", app.phone ?? app.identifierSubtext],
    ["Email", app.email ?? "applicant@centerpoint.ng"],
    ["Date of birth", app.dob ?? "14 Mar 1996"],
    ["NIN", app.ninMasked ?? "1234 •••• 901"],
    ["Address", app.address ?? "12 Bode Thomas St, Surulere, Lagos"],
    ["Device", app.device ?? "iPhone 13 · iOS 18"],
    ["IP / location", app.ipLocation ?? "102.89.x.x · Lagos"],
    ["Account no.", app.accountNumber],
    ["Balance", app.balanceLabel ?? "₦25,000.00 (PND)"],
  ]

  const statusBadge =
    app.status === "Approved"
      ? { label: "Approved · Active", tone: "success" as const }
      : app.status === "Rejected"
        ? { label: "Rejected", tone: "danger" as const }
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
            SLA remaining
          </div>
          <div className="text-[22px] font-semibold text-[#B7791F]">
            {app.id === "KYC-20871" ? "1h 52m" : app.slaLabel}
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

        {/* Center: Identity Match + Automated Checks */}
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
                  NIN photo
                </div>
                <div className="text-[12px] text-[#6B6F8A]">
                  NIMC record · 2019
                </div>
              </div>
              <div>
                <div className="flex aspect-[4/4.3] items-center justify-center rounded-2xl bg-[#EFEEF3] text-[#8A8EB0]">
                  <UserRound className="h-14 w-14 stroke-[1.5]" />
                </div>
                <div className="mt-2.5 text-[14px] font-medium text-[#0E1028]">
                  Live selfie
                </div>
                <div className="text-[12px] text-[#6B6F8A]">
                  Captured 09:12 · liveness passed
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEEF3] pt-4">
              <div className="flex items-center gap-2.5">
                <span className="text-[14px] text-[#6B6F8A]">Face match</span>
                <span className="text-[26px] font-bold leading-none text-[#12A150]">
                  {app.faceMatchScore ?? 98}%
                </span>
                <StatusPill label="Strong match" tone="success" />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[14px] text-[#6B6F8A]">Liveness</span>
                <StatusPill
                  label={app.livenessScore ?? "Passed · 0.97"}
                  tone="success"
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
              subtitle="Unlocks transfers, bills and airtime"
              onClick={() => setDecision("approve")}
            />
            <DecisionRadioCard
              selected={decision === "resubmit"}
              activeBorder="border-[#FF6B2C] bg-[#FFF8F4]"
              activeDot="bg-[#FF6B2C]"
              title="Request resubmission"
              subtitle="Customer gets a push + SMS with the reason"
              onClick={() => setDecision("resubmit")}
            />
            <DecisionRadioCard
              selected={decision === "reject"}
              activeBorder="border-[#E5484D] bg-[#FFF5F5]"
              activeDot="bg-[#E5484D]"
              title="Reject application"
              subtitle="Account closed; funds returned to sender"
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
              className="mt-2 w-full rounded-xl border border-[#E4E4EA] bg-white p-3 text-[13px] leading-5 text-[#6B6F8A] focus:border-[#FF6B2C] focus:text-[#0E1028] focus:outline-none"
            />
          </div>

          {/* Actions */}
          <div className="mt-4 space-y-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirm}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B2C] px-4 text-[14px] font-medium text-white transition-colors hover:bg-[#ea5d21] disabled:opacity-60"
            >
              <Check className="h-4 w-4" />
              {submitting ? "Saving..." : "Confirm decision"}
            </button>
            <button
              type="button"
              onClick={() => escalateToMlro(app.id, note)}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#E4E4EA] bg-white px-4 text-[14px] font-medium text-[#15193B] transition-colors hover:bg-[#F5F4F1]"
            >
              <AlertTriangle className="h-4 w-4" />
              Escalate to MLRO
            </button>
          </div>
        </section>
      </div>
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
