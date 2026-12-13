"use client"

import React, { useCallback, useEffect, useState } from "react"
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  Users,
} from "lucide-react"
import {
  AdminApiError,
  createAdminTeamMember,
  deleteAdminTeamMember,
  fetchAdminTeam,
  fetchPlatformSettings,
  toggleAdminTeamMemberStatus as setAdminTeamMemberStatus,
  updateAppLockSetting as updatePlatformAppLock,
  updatePayoutFeeSetting as updatePlatformTransferFee,
  updateTransferLimitSetting as updatePlatformTransferLimit,
} from "@/lib/admin/admin-service"
import type { AdminProfile, PlatformSettings } from "@/lib/admin/types"
import { useAdminStore } from "./AdminStoreProvider"

export function AdminSettingsView() {
  const { admin, showToast, refreshAll } = useAdminStore()
  const isHigherAdmin = admin?.role === "super_admin"

  const [settings, setSettings] = useState<PlatformSettings | null>(null)
  const [team, setTeam] = useState<AdminProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [busyKey, setBusyKey] = useState<string | null>(null)

  // Editable form states
  const [lockMessage, setLockMessage] = useState("")
  const [feeNaira, setFeeNaira] = useState("")
  const [limitNaira, setLimitNaira] = useState("")

  // New admin team member form
  const [newName, setNewName] = useState("")
  const [newEmail, setNewEmail] = useState("")
  const [newPassword, setNewPassword] = useState("")
  const [newRole, setNewRole] = useState<"compliance_officer" | "super_admin">(
    "compliance_officer"
  )

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const [sRes, tRes] = await Promise.all([
        fetchPlatformSettings(),
        fetchAdminTeam(),
      ])
      setSettings(sRes.settings)
      setLockMessage(sRes.settings.appLockMessage)
      setFeeNaira(String(sRes.settings.payoutTransferFeeNaira))
      setLimitNaira(String(sRes.settings.generalTransferLimitNaira))
      setTeam(tRes.admins)
    } catch (err) {
      showToast(
        err instanceof AdminApiError
          ? err.message
          : "Could not load platform settings."
      )
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleToggleAppLock = async (nextLocked: boolean) => {
    if (!isHigherAdmin) return
    setBusyKey("app_lock")
    try {
      const res = await updatePlatformAppLock({
        locked: nextLocked,
        message: lockMessage.trim() || undefined,
      })
      setSettings(res.settings)
      showToast(
        nextLocked
          ? "Mobile app locked globally for all customers."
          : "Mobile app unlocked and restored."
      )
      await refreshAll()
    } catch (err) {
      showToast(
        err instanceof AdminApiError ? err.message : "Failed to update app lock."
      )
    } finally {
      setBusyKey(null)
    }
  }

  const handleSaveFee = async (e: React.FormEvent) => {
    e.preventDefault()
    const parsed = Number(feeNaira)
    if (!Number.isFinite(parsed) || parsed < 0) {
      showToast("Enter a valid non-negative payout charge in Naira.")
      return
    }
    setBusyKey("fee")
    try {
      const res = await updatePlatformTransferFee({ feeNaira: parsed })
      setSettings(res.settings)
      setFeeNaira(String(res.settings.payoutTransferFeeNaira))
      showToast(
        `Payout transfer charge updated to ₦${res.settings.payoutTransferFeeNaira.toLocaleString("en-NG", { minimumFractionDigits: 2 })}.`
      )
      await refreshAll()
    } catch (err) {
      showToast(
        err instanceof AdminApiError
          ? err.message
          : "Failed to update payout transfer charge."
      )
    } finally {
      setBusyKey(null)
    }
  }

  const handleSaveLimit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isHigherAdmin) return
    const parsed = Number(limitNaira)
    if (!Number.isFinite(parsed) || parsed < 0) {
      showToast("Enter a valid non-negative general payout limit in Naira.")
      return
    }
    setBusyKey("limit")
    try {
      const res = await updatePlatformTransferLimit({ limitNaira: parsed })
      setSettings(res.settings)
      setLimitNaira(String(res.settings.generalTransferLimitNaira))
      showToast(
        parsed > 0
          ? `General payout approval limit set to ₦${parsed.toLocaleString("en-NG")}.`
          : "General payout approval limit disabled."
      )
      await refreshAll()
    } catch (err) {
      showToast(
        err instanceof AdminApiError
          ? err.message
          : "Failed to update transfer approval limit."
      )
    } finally {
      setBusyKey(null)
    }
  }

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isHigherAdmin) return
    setBusyKey("create_admin")
    try {
      const res = await createAdminTeamMember({
        fullName: newName.trim(),
        email: newEmail.trim(),
        password: newPassword,
        role: newRole,
      })
      setTeam((prev) => [...prev, res.admin])
      setNewName("")
      setNewEmail("")
      setNewPassword("")
      showToast(`Created ${res.admin.roleLabel} account for ${res.admin.email}.`)
    } catch (err) {
      showToast(
        err instanceof AdminApiError
          ? err.message
          : "Could not create admin account."
      )
    } finally {
      setBusyKey(null)
    }
  }

  const handleToggleAdminStatus = async (member: AdminProfile) => {
    if (!isHigherAdmin) return
    setBusyKey(`team_${member.id}`)
    try {
      const res = await setAdminTeamMemberStatus({
        id: member.id,
        isActive: !(member.isActive ?? true),
      })
      setTeam((prev) =>
        prev.map((m) => (m.id === member.id ? res.admin : m))
      )
      showToast(
        `${res.admin.fullName} is now ${res.admin.isActive ? "active" : "disabled"}.`
      )
    } catch (err) {
      showToast(
        err instanceof AdminApiError
          ? err.message
          : "Could not update admin status."
      )
    } finally {
      setBusyKey(null)
    }
  }

  const handleDeleteAdmin = async (member: AdminProfile) => {
    if (!isHigherAdmin) return
    const confirmed = window.confirm(
      `Permanently delete admin account "${member.fullName}" (${member.email})? This cannot be undone.`
    )
    if (!confirmed) return
    setBusyKey(`delete_team_${member.id}`)
    try {
      await deleteAdminTeamMember(member.id)
      setTeam((prev) => prev.filter((m) => m.id !== member.id))
      showToast(`Deleted admin account ${member.email}.`)
      void refreshAll()
    } catch (err) {
      showToast(
        err instanceof AdminApiError
          ? err.message
          : "Could not delete admin account."
      )
    } finally {
      setBusyKey(null)
    }
  }

  if (loading || !settings) {
    return (
      <div className="rounded-3xl border border-[#E4E4EA] bg-white p-8 text-[14px] text-[#6B6F8A]">
        Loading platform controls…
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Role Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E4E4EA] bg-white px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF0E8] text-[#FF6B2C]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[15px] font-semibold text-[#15193B]">
              Signed in as {admin?.fullName} ({isHigherAdmin ? "Higher Admin" : "Normal Admin"})
            </div>
            <p className="text-[13px] text-[#6B6F8A]">
              {isHigherAdmin
                ? "Full access: App Lock, General Transfer Approval Limit, Payout Charge, and Admin Team."
                : "Normal Admin access: You can configure the Payout Transfer Charge. App Lock and General Payout Limit require a Higher Admin."}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold ${
            isHigherAdmin
              ? "bg-[#15193B] text-white"
              : "bg-[#F5F4F1] text-[#15193B]"
          }`}
        >
          {isHigherAdmin ? "Higher Admin" : "Normal Admin"}
        </span>
      </div>

      {/* 3 Control Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Payout Transfer Charge — Normal Admin + Higher Admin */}
        <form
          onSubmit={handleSaveFee}
          className="flex flex-col justify-between rounded-3xl border border-[#E4E4EA] bg-white p-6"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#E3F6EB] text-[#12A150]">
                  <Banknote className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-[#15193B]">
                    Payout transfer charge
                  </h2>
                  <p className="text-[12px] text-[#6B6F8A]">
                    Normal Admin &amp; Higher Admin
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#E3F6EB] px-2.5 py-1 text-[11px] font-semibold text-[#12A150]">
                Editable
              </span>
            </div>

            <p className="mt-4 text-[13px] leading-5 text-[#6B6F8A]">
              Fee charged on external Nigerian bank transfers (NIP payouts). Internal Center Point{" "}
              <span className="font-semibold text-[#15193B]">@username</span> transfers remain free (₦0.00).
            </p>

            <div className="mt-4">
              <label className="mb-1.5 block text-[13px] font-medium text-[#15193B]">
                Transfer fee (₦ Naira)
              </label>
              <input
                type="number"
                min={0}
                max={50000}
                step="0.5"
                value={feeNaira}
                onChange={(e) => setFeeNaira(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E4E4EA] bg-[#F5F4F1] px-4 text-[15px] font-semibold text-[#15193B] focus:border-[#FF6B2C] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#EFEEF3] pt-4">
            <span className="text-[12px] text-[#6B6F8A]">
              Active charge:{" "}
              <strong className="text-[#15193B]">
                ₦{settings.payoutTransferFeeNaira.toLocaleString("en-NG", { minimumFractionDigits: 2 })}
              </strong>
            </span>
            <button
              type="submit"
              disabled={busyKey === "fee"}
              className="rounded-xl bg-[#FF6B2C] px-4 py-2.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {busyKey === "fee" ? "Saving…" : "Update fee"}
            </button>
          </div>
        </form>

        {/* 2. Higher Admin App Lock */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E4E4EA] bg-white p-6">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-2xl ${
                    settings.appLocked
                      ? "bg-[#FEECEE] text-[#E5484D]"
                      : "bg-[#E7ECFC] text-[#3B5BDB]"
                  }`}
                >
                  {settings.appLocked ? (
                    <Lock className="h-5 w-5" />
                  ) : (
                    <Unlock className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-[#15193B]">
                    Global app lock
                  </h2>
                  <p className="text-[12px] text-[#6B6F8A]">Higher Admin only</p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  settings.appLocked
                    ? "bg-[#FEECEE] text-[#E5484D]"
                    : "bg-[#E3F6EB] text-[#12A150]"
                }`}
              >
                {settings.appLocked ? "APP LOCKED" : "APP ACTIVE"}
              </span>
            </div>

            <p className="mt-4 text-[13px] leading-5 text-[#6B6F8A]">
              Immediately blocks all customer logins, signups, transfers, and bill payments in the mobile app with a maintenance lock screen. Admin Dashboard stays accessible.
            </p>

            <div className="mt-4">
              <label className="mb-1.5 block text-[13px] font-medium text-[#15193B]">
                Message displayed to locked customers
              </label>
              <input
                type="text"
                maxLength={240}
                disabled={!isHigherAdmin}
                value={lockMessage}
                onChange={(e) => setLockMessage(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E4E4EA] bg-[#F5F4F1] px-4 text-[14px] text-[#15193B] focus:border-[#FF6B2C] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#EFEEF3] pt-4">
            {!isHigherAdmin ? (
              <span className="text-[12px] font-medium text-[#B7791F]">
                Requires Higher Admin permissions
              </span>
            ) : (
              <span className="text-[12px] text-[#6B6F8A]">
                {settings.appLocked ? "Customers are currently locked out" : "All mobile services running"}
              </span>
            )}
            <button
              type="button"
              disabled={!isHigherAdmin || busyKey === "app_lock"}
              onClick={() => void handleToggleAppLock(!settings.appLocked)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 ${
                settings.appLocked ? "bg-[#12A150]" : "bg-[#E5484D]"
              }`}
            >
              {settings.appLocked ? (
                <>
                  <Unlock className="h-4 w-4" />
                  {busyKey === "app_lock" ? "Unlocking…" : "Unlock app"}
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" />
                  {busyKey === "app_lock" ? "Locking…" : "Lock app now"}
                </>
              )}
            </button>
          </div>
        </div>

        {/* 3. General Transfer Payout Approval Limit — Higher Admin ONLY */}
        <form
          onSubmit={handleSaveLimit}
          className="flex flex-col justify-between rounded-3xl border border-[#E4E4EA] bg-white p-6 lg:col-span-2"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#FFF4DE] text-[#B7791F]">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-[16px] font-semibold text-[#15193B]">
                    General transfer payout approval limit
                  </h2>
                  <p className="text-[12px] text-[#6B6F8A]">Higher Admin only</p>
                </div>
              </div>
              <span className="rounded-full bg-[#FFF4DE] px-3 py-1 text-[12px] font-semibold text-[#B7791F]">
                Active limit: ₦{settings.generalTransferLimitNaira.toLocaleString("en-NG")}
              </span>
            </div>

            <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-[#FFF8F4] p-3.5 text-[13px] text-[#15193B]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF6B2C]" />
              <span>
                Any external bank payout <strong>strictly higher than this limit</strong> will{" "}
                <strong>debit the customer immediately</strong> and display{" "}
                <strong>Approved</strong> to the customer, while routing the payout into{" "}
                <strong>Transactions Monitor</strong> as <em>Held</em> for a Higher Admin to approve &amp; dispatch (or reverse &amp; refund). Set to <strong>0</strong> to disable.
              </span>
            </div>

            <div className="mt-4 max-w-sm">
              <label className="mb-1.5 block text-[13px] font-medium text-[#15193B]">
                Approval threshold (₦ Naira)
              </label>
              <input
                type="number"
                min={0}
                max={100000000}
                step="1000"
                disabled={!isHigherAdmin}
                value={limitNaira}
                onChange={(e) => setLimitNaira(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#E4E4EA] bg-[#F5F4F1] px-4 text-[15px] font-semibold text-[#15193B] focus:border-[#FF6B2C] focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#EFEEF3] pt-4">
            <span className="text-[12px] text-[#6B6F8A]">
              {isHigherAdmin
                ? "Only Higher Admins can update this limit or release held above-limit payouts."
                : "Requires Higher Admin permissions to modify."}
            </span>
            <button
              type="submit"
              disabled={!isHigherAdmin || busyKey === "limit"}
              className="rounded-xl bg-[#15193B] px-5 py-2.5 text-[13px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busyKey === "limit" ? "Saving…" : "Save payout limit"}
            </button>
          </div>
        </form>
      </div>

      {/* 4. Admin Team & Role Management */}
      <div className="rounded-3xl border border-[#E4E4EA] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F5F4F1] text-[#15193B]">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[16px] font-semibold text-[#15193B]">
                Admin team &amp; access roles
              </h2>
              <p className="text-[12px] text-[#6B6F8A]">
                Create Normal Admin accounts (payout fee &amp; compliance) or Higher Admin accounts (full control).
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 divide-y divide-[#EFEEF3] rounded-2xl border border-[#EFEEF3]">
          {team.map((member) => (
            <div
              key={member.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#15193B] text-[12px] font-semibold text-white">
                  {member.initials}
                </div>
                <div>
                  <div className="text-[14px] font-semibold text-[#15193B]">
                    {member.fullName}
                  </div>
                  <div className="text-[12px] text-[#6B6F8A]">{member.email}</div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    member.role === "super_admin"
                      ? "bg-[#15193B] text-white"
                      : "bg-[#F5F4F1] text-[#15193B]"
                  }`}
                >
                  {member.role === "super_admin" ? "Higher Admin" : "Normal Admin"}
                </span>
                {isHigherAdmin && member.id !== admin?.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busyKey === `team_${member.id}`}
                      onClick={() => void handleToggleAdminStatus(member)}
                      className="rounded-lg border border-[#E4E4EA] px-3 py-1 text-[12px] font-medium text-[#15193B] hover:bg-[#F5F4F1]"
                    >
                      {member.isActive === false ? "Reactivate" : "Disable"}
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `delete_team_${member.id}`}
                      onClick={() => void handleDeleteAdmin(member)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5484D]/30 px-2.5 py-1 text-[12px] font-medium text-[#E5484D] hover:bg-[#FFF5F5] disabled:opacity-50"
                      title="Delete admin account"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[12px] text-[#12A150]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Active
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {isHigherAdmin ? (
          <form
            onSubmit={handleCreateAdmin}
            className="mt-5 grid grid-cols-1 gap-3 rounded-2xl bg-[#F5F4F1] p-4 md:grid-cols-5"
          >
            <input
              type="text"
              required
              placeholder="Full name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="h-10 rounded-xl border border-[#E4E4EA] bg-white px-3 text-[13px] text-[#15193B] focus:border-[#FF6B2C] focus:outline-none"
            />
            <input
              type="email"
              required
              placeholder="Work email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="h-10 rounded-xl border border-[#E4E4EA] bg-white px-3 text-[13px] text-[#15193B] focus:border-[#FF6B2C] focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={8}
              placeholder="Temp password (8+ chars)"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="h-10 rounded-xl border border-[#E4E4EA] bg-white px-3 text-[13px] text-[#15193B] focus:border-[#FF6B2C] focus:outline-none"
            />
            <select
              value={newRole}
              onChange={(e) =>
                setNewRole(e.target.value as "compliance_officer" | "super_admin")
              }
              className="h-10 rounded-xl border border-[#E4E4EA] bg-white px-3 text-[13px] font-medium text-[#15193B] focus:border-[#FF6B2C] focus:outline-none"
            >
              <option value="compliance_officer">Normal Admin</option>
              <option value="super_admin">Higher Admin</option>
            </select>
            <button
              type="submit"
              disabled={busyKey === "create_admin"}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#FF6B2C] px-4 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {busyKey === "create_admin" ? "Adding…" : "Add admin"}
            </button>
          </form>
        ) : null}
      </div>
    </div>
  )
}
