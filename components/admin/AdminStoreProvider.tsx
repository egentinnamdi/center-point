"use client"

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"
import {
  AdminApiError,
  downloadTransactionsCsvFile,
  escalateVerification,
  fetchAdminMe,
  fetchAdminOverview,
  freezeHeldTransaction,
  getStoredAdminToken,
  loginAdmin,
  releaseHeldTransaction as releaseHeldTransactionApi,
  setStoredAdminToken,
  submitVerificationDecision,
  toggleKybDocument,
} from "@/lib/admin/admin-service"
import type {
  AdminKpis,
  AdminProfile,
  AdminTransactionItem,
  AdminVerificationCounts,
  AuditLogEntry,
  DecisionAction,
  VerificationApplication,
} from "@/lib/admin/types"

const DEFAULT_KPIS: AdminKpis = {
  totalCustomers: 0,
  pendingVerifications: 0,
  overSlaCount: 0,
  transferVolumeTodayFormatted: "₦0.00",
  successRatePercent: 100,
  flaggedCount: 0,
  transactionsTodayCount: 0,
  failedOrReversedCount: 0,
}

const DEFAULT_COUNTS: AdminVerificationCounts = {
  total: 0,
  pending: 0,
  individuals: 0,
  businesses: 0,
  resubmitted: 0,
  overSla: 0,
}

interface AdminStoreValue {
  admin: AdminProfile | null
  authReady: boolean
  loading: boolean
  error: string | null
  kpis: AdminKpis
  counts: AdminVerificationCounts
  verifications: VerificationApplication[]
  transactions: AdminTransactionItem[]
  auditLog: AuditLogEntry[]
  globalSearch: string
  setGlobalSearch: (q: string) => void
  pendingQueueCount: number
  disputesCount: number
  toastMessage: string | null
  showToast: (message: string) => void
  clearToast: () => void
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  refreshAll: () => Promise<void>
  decideApplication: (params: {
    id: string
    action: DecisionAction
    assignedTier?: string
    note: string
  }) => Promise<void>
  escalateToMlro: (id: string, note: string) => Promise<void>
  toggleDocumentVerified: (
    applicationId: string,
    docId: string
  ) => Promise<void>
  releaseHeldTransaction: (reference: string) => Promise<void>
  flagOrFreezeTransaction: (reference: string) => Promise<void>
  exportTransactionsCsv: () => Promise<void>
}

const AdminStoreContext = createContext<AdminStoreValue | null>(null)

export function AdminStoreProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [admin, setAdmin] = useState<AdminProfile | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [kpis, setKpis] = useState<AdminKpis>(DEFAULT_KPIS)
  const [counts, setCounts] = useState<AdminVerificationCounts>(DEFAULT_COUNTS)
  const [verifications, setVerifications] = useState<VerificationApplication[]>(
    []
  )
  const [transactions, setTransactions] = useState<AdminTransactionItem[]>([])
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([])
  const [globalSearch, setGlobalSearch] = useState("")
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showToast = useCallback((message: string) => {
    setToastMessage(message)
  }, [])

  const clearToast = useCallback(() => {
    setToastMessage(null)
  }, [])

  const refreshAll = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchAdminOverview()
      setKpis(data.kpis)
      setCounts(data.counts)
      setVerifications(data.verifications)
      setTransactions(data.transactions)
      setAuditLog(data.auditLogs)
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 401) {
        setStoredAdminToken(null)
        setAdmin(null)
      }
      setError(
        err instanceof Error ? err.message : "Failed to load admin data."
      )
    } finally {
      setLoading(false)
    }
  }, [])

  // Bootstrap existing admin session on mount
  useEffect(() => {
    let active = true
    async function bootstrap() {
      const token = getStoredAdminToken()
      if (!token) {
        if (active) setAuthReady(true)
        return
      }
      try {
        const { admin: me } = await fetchAdminMe()
        if (!active) return
        setAdmin(me)
        await refreshAll()
      } catch {
        setStoredAdminToken(null)
        if (active) setAdmin(null)
      } finally {
        if (active) setAuthReady(true)
      }
    }
    void bootstrap()
    return () => {
      active = false
    }
  }, [refreshAll])

  const login = useCallback(
    async (email: string, password: string) => {
      const { admin: loggedIn } = await loginAdmin({ email, password })
      setAdmin(loggedIn)
      await refreshAll()
      showToast(`Signed in as ${loggedIn.fullName}.`)
    },
    [refreshAll, showToast]
  )

  const logout = useCallback(() => {
    setStoredAdminToken(null)
    setAdmin(null)
    setVerifications([])
    setTransactions([])
    setAuditLog([])
    setKpis(DEFAULT_KPIS)
    setCounts(DEFAULT_COUNTS)
    showToast("Signed out of Center Point Admin.")
  }, [showToast])

  const decideApplication = useCallback(
    async ({
      id,
      action,
      assignedTier,
      note,
    }: {
      id: string
      action: DecisionAction
      assignedTier?: string
      note: string
    }) => {
      const { application } = await submitVerificationDecision({
        applicationId: id,
        action,
        assignedTier,
        note,
      })

      setVerifications((prev) =>
        prev.map((app) => (app.id === application.id ? application : app))
      )
      await refreshAll()

      const actionLabel =
        action === "approve"
          ? "Approved & lifted PND"
          : action === "reject"
            ? "Rejected application"
            : "Requested resubmission"
      showToast(
        `${actionLabel} for ${application.applicantName} — saved to Neon Postgres & audit log.`
      )
    },
    [refreshAll, showToast]
  )

  const escalateToMlro = useCallback(
    async (id: string, note: string) => {
      const { application } = await escalateVerification({
        applicationId: id,
        note,
      })
      setVerifications((prev) =>
        prev.map((app) => (app.id === application.id ? application : app))
      )
      await refreshAll()
      showToast(
        `Escalated ${application.applicantName} to MLRO and saved compliance note.`
      )
    },
    [refreshAll, showToast]
  )

  const toggleDocumentVerified = useCallback(
    async (applicationId: string, docId: string) => {
      const { application } = await toggleKybDocument({ applicationId, docId })
      setVerifications((prev) =>
        prev.map((app) => (app.id === application.id ? application : app))
      )
      await refreshAll()
      showToast("KYB document status persisted to Postgres.")
    },
    [refreshAll, showToast]
  )

  const releaseHeldTransaction = useCallback(
    async (reference: string) => {
      const { transaction } = await releaseHeldTransactionApi(reference)
      setTransactions((prev) =>
        prev.map((tx) => (tx.reference === reference ? transaction : tx))
      )
      await refreshAll()
      showToast(`Hold released for ${reference} — dispatched via NIP.`)
    },
    [refreshAll, showToast]
  )

  const flagOrFreezeTransaction = useCallback(
    async (reference: string) => {
      const { transaction } = await freezeHeldTransaction(reference)
      setTransactions((prev) =>
        prev.map((tx) => (tx.reference === reference ? transaction : tx))
      )
      await refreshAll()
      showToast(`Transaction ${reference} reversed and escalated to Fraud Ops.`)
    },
    [refreshAll, showToast]
  )

  const exportTransactionsCsv = useCallback(async () => {
    try {
      await downloadTransactionsCsvFile()
      showToast("Downloaded live transactions CSV from Neon Postgres.")
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not export CSV right now."
      )
    }
  }, [showToast])

  const value = useMemo<AdminStoreValue>(
    () => ({
      admin,
      authReady,
      loading,
      error,
      kpis,
      counts,
      verifications,
      transactions,
      auditLog,
      globalSearch,
      setGlobalSearch,
      pendingQueueCount: counts.pending,
      disputesCount: kpis.flaggedCount,
      toastMessage,
      showToast,
      clearToast,
      login,
      logout,
      refreshAll,
      decideApplication,
      escalateToMlro,
      toggleDocumentVerified,
      releaseHeldTransaction,
      flagOrFreezeTransaction,
      exportTransactionsCsv,
    }),
    [
      admin,
      authReady,
      loading,
      error,
      kpis,
      counts,
      verifications,
      transactions,
      auditLog,
      globalSearch,
      toastMessage,
      showToast,
      clearToast,
      login,
      logout,
      refreshAll,
      decideApplication,
      escalateToMlro,
      toggleDocumentVerified,
      releaseHeldTransaction,
      flagOrFreezeTransaction,
      exportTransactionsCsv,
    ]
  )

  return (
    <AdminStoreContext.Provider value={value}>
      {children}
    </AdminStoreContext.Provider>
  )
}

export function useAdminStore(): AdminStoreValue {
  const ctx = useContext(AdminStoreContext)
  if (!ctx) {
    throw new Error("useAdminStore must be used inside AdminStoreProvider")
  }
  return ctx
}
