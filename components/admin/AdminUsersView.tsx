"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  Building2,
  RefreshCw,
  Search,
  Trash2,
  User,
  X,
} from "lucide-react"
import {
  AdminApiError,
  deleteAdminUser,
  fetchAdminUsers,
} from "@/lib/admin/admin-service"
import type {
  AdminCustomerUser,
  AdminCustomerUserCounts,
  Tone,
} from "@/lib/admin/types"
import { useAdminStore } from "./AdminStoreProvider"
import { StatusPill } from "./StatusPill"

type AccountFilter = "all" | "individual" | "business"

function kycTone(status: string): Tone {
  switch (status) {
    case "verified":
      return "success"
    case "pnd_review":
    case "pending":
      return "warning"
    case "rejected":
      return "danger"
    default:
      return "neutral"
  }
}

function kycLabel(status: string): string {
  switch (status) {
    case "verified":
      return "Verified"
    case "pnd_review":
      return "PND review"
    case "rejected":
      return "Rejected"
    case "unverified":
      return "Onboarding"
    default:
      return status
  }
}

function formatDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  })
}

export function AdminUsersView() {
  const { admin, globalSearch, showToast, refreshAll } = useAdminStore()
  const isHigherAdmin = Boolean(
    admin?.isHigherAdmin || admin?.role === "super_admin"
  )

  const [users, setUsers] = useState<AdminCustomerUser[]>([])
  const [counts, setCounts] = useState<AdminCustomerUserCounts>({
    total: 0,
    individuals: 0,
    businesses: 0,
    verified: 0,
  })
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<AccountFilter>("all")
  const [localSearch, setLocalSearch] = useState("")
  const [userToDelete, setUserToDelete] = useState<AdminCustomerUser | null>(
    null
  )
  const [deleting, setDeleting] = useState(false)

  const loadUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchAdminUsers()
      setUsers(res.users)
      setCounts(res.counts)
    } catch (err) {
      showToast(
        err instanceof AdminApiError
          ? err.message
          : "Could not load customer users."
      )
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  const filtered = useMemo(() => {
    const q = (localSearch.trim() || globalSearch.trim()).toLowerCase()
    return users.filter((u) => {
      if (filter !== "all" && u.accountType !== filter) return false
      if (!q) return true
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.phoneE164.toLowerCase().includes(q) ||
        (u.email ?? "").toLowerCase().includes(q) ||
        (u.username ?? "").toLowerCase().includes(q) ||
        (u.accountNumber ?? "").toLowerCase().includes(q)
      )
    })
  }, [users, filter, localSearch, globalSearch])

  async function handleConfirmDelete() {
    if (!userToDelete) return
    setDeleting(true)
    try {
      const res = await deleteAdminUser(userToDelete.id)
      setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id))
      setCounts((prev) => ({
        total: Math.max(0, prev.total - 1),
        individuals:
          userToDelete.accountType === "individual"
            ? Math.max(0, prev.individuals - 1)
            : prev.individuals,
        businesses:
          userToDelete.accountType === "business"
            ? Math.max(0, prev.businesses - 1)
            : prev.businesses,
        verified:
          userToDelete.kycStatus === "verified"
            ? Math.max(0, prev.verified - 1)
            : prev.verified,
      }))
      showToast(`Deleted user ${res.fullName} (${res.phoneE164}).`)
      setUserToDelete(null)
      void refreshAll()
    } catch (err) {
      showToast(
        err instanceof AdminApiError ? err.message : "Failed to delete user."
      )
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-[28px] font-bold leading-9 tracking-[-0.02em] text-[#15193B]">
            Customer users
          </h2>
          <p className="mt-1 text-[15px] text-[#6B6F8A]">
            View registered individual and business accounts. Higher Admins can
            permanently remove user accounts and free their phone/email/ID.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadUsers()}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E4E4EA] bg-white px-4 text-[14px] font-medium text-[#15193B] hover:bg-[#F5F4F1] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-[20px] bg-white p-5">
          <div className="text-[14px] text-[#6B6F8A]">Total users</div>
          <div className="mt-2 text-[26px] font-bold text-[#15193B]">
            {counts.total.toLocaleString()}
          </div>
          <div className="mt-2">
            <StatusPill label="Live directory" tone="info" />
          </div>
        </div>

        <div className="rounded-[20px] bg-white p-5">
          <div className="text-[14px] text-[#6B6F8A]">Individuals</div>
          <div className="mt-2 text-[26px] font-bold text-[#15193B]">
            {counts.individuals.toLocaleString()}
          </div>
          <div className="mt-2">
            <StatusPill label="Personal accounts" tone="neutral" />
          </div>
        </div>

        <div className="rounded-[20px] bg-white p-5">
          <div className="text-[14px] text-[#6B6F8A]">Businesses</div>
          <div className="mt-2 text-[26px] font-bold text-[#15193B]">
            {counts.businesses.toLocaleString()}
          </div>
          <div className="mt-2">
            <StatusPill label="Corporate KYB" tone="neutral" />
          </div>
        </div>

        <div className="rounded-[20px] bg-white p-5">
          <div className="text-[14px] text-[#6B6F8A]">Verified accounts</div>
          <div className="mt-2 text-[26px] font-bold text-[#15193B]">
            {counts.verified.toLocaleString()}
          </div>
          <div className="mt-2">
            <StatusPill label="KYC approved" tone="success" />
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: `All (${counts.total})` },
              { id: "individual", label: `Individuals (${counts.individuals})` },
              { id: "business", label: `Businesses (${counts.businesses})` },
            ] as const
          ).map((pill) => {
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

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6F8A]" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search name, phone, @user, NUBAN…"
            className="h-10 w-full rounded-xl border border-[#E4E4EA] bg-white pl-10 pr-3 text-[13px] text-[#15193B] placeholder:text-[#8A8EB0] focus:border-[#FF6B2C] focus:outline-none"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="overflow-hidden rounded-[20px] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left">
            <thead>
              <tr className="border-b border-[#EFEEF3] bg-[#F5F4F1]/60 text-[11px] font-semibold tracking-[0.05em] text-[#6B6F8A]">
                <th className="py-3.5 pl-6 pr-4">CUSTOMER</th>
                <th className="py-3.5 pr-4">CONTACT</th>
                <th className="py-3.5 pr-4">WALLET ACCOUNT</th>
                <th className="py-3.5 pr-4">TYPE &amp; KYC</th>
                <th className="py-3.5 pr-4">JOINED</th>
                <th className="py-3.5 pl-2 pr-6 text-right">ACTION</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEEF3] text-[14px]">
              {loading && users.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-[14px] text-[#6B6F8A]"
                  >
                    Loading customer accounts…
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-[14px] text-[#6B6F8A]"
                  >
                    No customer users match this filter.
                  </td>
                </tr>
              ) : (
                filtered.map((u) => (
                  <tr
                    key={u.id}
                    className="transition-colors hover:bg-[#F5F4F1]/50"
                  >
                    <td className="py-3.5 pl-6 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFE3D4] text-[12px] font-semibold text-[#15193B]">
                          {u.initials}
                        </div>
                        <div>
                          <div className="font-medium text-[#0E1028]">
                            {u.fullName}
                          </div>
                          <div className="text-[12px] font-medium text-[#FF6B2C]">
                            {u.username ?? "No username yet"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="font-mono text-[13px] text-[#0E1028]">
                        {u.phoneE164}
                      </div>
                      <div className="text-[12px] text-[#6B6F8A]">
                        {u.email ?? "No email"}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="font-mono text-[13px] font-medium text-[#0E1028]">
                        {u.accountNumber ?? "Pending wallet"}
                      </div>
                      <div className="text-[12px] text-[#6B6F8A]">
                        {u.balanceFormatted}
                        {u.pndActive ? " · PND active" : ""}
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F4F1] px-2.5 py-0.5 text-[11px] font-medium text-[#15193B]">
                          {u.accountType === "business" ? (
                            <Building2 className="h-3 w-3" />
                          ) : (
                            <User className="h-3 w-3" />
                          )}
                          {u.accountType === "business"
                            ? "Business"
                            : `Tier ${u.tier}`}
                        </span>
                        <StatusPill
                          label={kycLabel(u.kycStatus)}
                          tone={kycTone(u.kycStatus)}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 pr-4 text-[13px] text-[#6B6F8A]">
                      {formatDate(u.createdAt)}
                    </td>
                    <td className="py-3.5 pl-2 pr-6 text-right">
                      {isHigherAdmin ? (
                        <button
                          type="button"
                          onClick={() => setUserToDelete(u)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5484D]/30 bg-white px-3 py-1.5 text-[13px] font-medium text-[#E5484D] transition-colors hover:bg-[#FFF5F5]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      ) : (
                        <span className="text-[12px] text-[#8A8EB0]">
                          Higher Admin only
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {userToDelete ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1028]/55 p-4">
          <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF0F0] text-[#E5484D]">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h4 className="text-[18px] font-semibold text-[#15193B]">
                    Delete user permanently?
                  </h4>
                  <p className="text-[13px] text-[#6B6F8A]">
                    This action cannot be undone.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setUserToDelete(null)}
                className="rounded-full bg-[#F5F4F1] p-1.5 text-[#0E1028] hover:bg-[#EFEEF3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl bg-[#F5F4F1] p-4 text-[13px]">
              <div className="flex justify-between gap-3">
                <span className="text-[#6B6F8A]">Name</span>
                <span className="font-semibold text-[#15193B]">
                  {userToDelete.fullName}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#6B6F8A]">Phone</span>
                <span className="font-mono text-[#15193B]">
                  {userToDelete.phoneE164}
                </span>
              </div>
              {userToDelete.email ? (
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B6F8A]">Email</span>
                  <span className="text-[#15193B]">{userToDelete.email}</span>
                </div>
              ) : null}
              {userToDelete.accountNumber ? (
                <div className="flex justify-between gap-3">
                  <span className="text-[#6B6F8A]">Account &amp; Balance</span>
                  <span className="font-mono font-medium text-[#15193B]">
                    {userToDelete.accountNumber} ·{" "}
                    {userToDelete.balanceFormatted}
                  </span>
                </div>
              ) : null}
            </div>

            <p className="mt-3 text-[12px] leading-5 text-[#6B6F8A]">
              Deleting removes the customer&apos;s wallet, active sessions,
              KYC/KYB profile, transactions, notifications, and support chats
              from Center Point so their phone number, email, and BVN/NIN can
              register cleanly again. An audit log entry will be kept.
            </p>

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setUserToDelete(null)}
                className="inline-flex h-11 flex-1 items-center justify-center rounded-xl border border-[#E4E4EA] text-[14px] font-medium text-[#15193B] hover:bg-[#F5F4F1] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#E5484D] text-[14px] font-semibold text-white hover:bg-[#cf393e] disabled:opacity-60"
              >
                <Trash2 className="h-4 w-4" />
                {deleting ? "Deleting…" : "Delete permanently"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
