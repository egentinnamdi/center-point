"use client"

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react"
import {
  INITIAL_ADMIN_TRANSACTIONS,
  INITIAL_VERIFICATIONS,
} from "@/lib/admin/mock-data"
import {
  releaseHeldTransactionStub,
  submitVerificationDecisionStub,
} from "@/lib/admin/admin-service"
import type {
  AdminTransactionItem,
  AuditLogEntry,
  DecisionAction,
  VerificationApplication,
} from "@/lib/admin/types"

interface AdminStoreValue {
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
  decideApplication: (params: {
    id: string
    action: DecisionAction
    assignedTier?: string
    note: string
  }) => Promise<void>
  escalateToMlro: (id: string, note: string) => void
  toggleDocumentVerified: (applicationId: string, docId: string) => void
  releaseHeldTransaction: (reference: string) => Promise<void>
  flagOrFreezeTransaction: (reference: string) => void
}

const AdminStoreContext = createContext<AdminStoreValue | null>(null)

export function AdminStoreProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [verifications, setVerifications] = useState<VerificationApplication[]>(
    INITIAL_VERIFICATIONS
  )
  const [transactions, setTransactions] = useState<AdminTransactionItem[]>(
    INITIAL_ADMIN_TRANSACTIONS
  )
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([
    {
      id: "aud_1",
      actor: "Funmi Adeyemi",
      action: "Opened review",
      target: "Okafor Ventures Ltd (#KYB-00412)",
      note: "MEMART share split 60/40 matches Form CAC 2/7.",
      timestamp: "26 Oct 2026, 2:10 PM",
    },
  ])
  const [globalSearch, setGlobalSearch] = useState("")
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  const showToast = useCallback((message: string) => {
    setToastMessage(message)
  }, [])

  const clearToast = useCallback(() => {
    setToastMessage(null)
  }, [])

  // Baseline 23 matches Figma count (`15` additional queued items beyond the 8 shown on page 1)
  const decidedDelta = useMemo(
    () =>
      verifications.filter(
        (v) => v.status === "Approved" || v.status === "Rejected"
      ).length,
    [verifications]
  )
  const pendingQueueCount = Math.max(0, 23 - decidedDelta)

  const disputesCount = 4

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
      await submitVerificationDecisionStub({
        applicationId: id,
        action,
        assignedTier,
        note,
      })

      const nextStatus =
        action === "approve"
          ? "Approved"
          : action === "reject"
            ? "Rejected"
            : "Resubmitted"

      const actionLabel =
        action === "approve"
          ? "Approved & lifted PND"
          : action === "reject"
            ? "Rejected application"
            : "Requested resubmission"

      setVerifications((prev) =>
        prev.map((app) =>
          app.id === id
            ? {
                ...app,
                status: nextStatus,
                assignedTier: assignedTier ?? app.assignedTier,
                auditNote: note,
              }
            : app
        )
      )

      const targetApp = verifications.find((a) => a.id === id)
      setAuditLog((prev) => [
        {
          id: `aud_${Date.now()}`,
          actor: "Funmi Adeyemi",
          action: actionLabel,
          target: targetApp
            ? `${targetApp.applicantName} (${targetApp.referenceCode})`
            : id,
          note,
          timestamp: "26 Oct 2026, Just now",
        },
        ...prev,
      ])

      showToast(
        `${actionLabel} for ${targetApp?.applicantName ?? id} — saved to audit log.`
      )
    },
    [showToast, verifications]
  )

  const escalateToMlro = useCallback(
    (id: string, note: string) => {
      const targetApp = verifications.find((a) => a.id === id)
      setVerifications((prev) =>
        prev.map((app) =>
          app.id === id
            ? { ...app, status: "Flagged", auditNote: note }
            : app
        )
      )
      setAuditLog((prev) => [
        {
          id: `aud_mlro_${Date.now()}`,
          actor: "Funmi Adeyemi",
          action: "Escalated to MLRO",
          target: targetApp
            ? `${targetApp.applicantName} (${targetApp.referenceCode})`
            : id,
          note,
          timestamp: "26 Oct 2026, Just now",
        },
        ...prev,
      ])
      showToast(
        `Escalated ${targetApp?.applicantName ?? id} to MLRO with compliance note.`
      )
    },
    [showToast, verifications]
  )

  const toggleDocumentVerified = useCallback(
    (applicationId: string, docId: string) => {
      setVerifications((prev) =>
        prev.map((app) => {
          if (app.id !== applicationId || !app.documents) return app
          return {
            ...app,
            documents: app.documents.map((doc) =>
              doc.id === docId
                ? {
                    ...doc,
                    status:
                      doc.status === "Verified" ? "To review" : "Verified",
                  }
                : doc
            ),
          }
        })
      )
      showToast("Document review status updated.")
    },
    [showToast]
  )

  const releaseHeldTransaction = useCallback(
    async (reference: string) => {
      await releaseHeldTransactionStub(reference)
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.reference === reference
            ? {
                ...tx,
                status: "Successful",
                riskLabel: "Cleared by officer",
                riskTone: "success",
                isFlagged: false,
              }
            : tx
        )
      )
      showToast(`Hold released for ${reference} — dispatched via NIP.`)
    },
    [showToast]
  )

  const flagOrFreezeTransaction = useCallback(
    (reference: string) => {
      setTransactions((prev) =>
        prev.map((tx) =>
          tx.reference === reference
            ? {
                ...tx,
                status: "Reversed",
                riskLabel: "Frozen · escalated",
                riskTone: "danger",
                isFlagged: true,
              }
            : tx
        )
      )
      showToast(`Transaction ${reference} reversed and escalated to Fraud Ops.`)
    },
    [showToast]
  )

  const value = useMemo<AdminStoreValue>(
    () => ({
      verifications,
      transactions,
      auditLog,
      globalSearch,
      setGlobalSearch,
      pendingQueueCount,
      disputesCount,
      toastMessage,
      showToast,
      clearToast,
      decideApplication,
      escalateToMlro,
      toggleDocumentVerified,
      releaseHeldTransaction,
      flagOrFreezeTransaction,
    }),
    [
      verifications,
      transactions,
      auditLog,
      globalSearch,
      pendingQueueCount,
      toastMessage,
      showToast,
      clearToast,
      decideApplication,
      escalateToMlro,
      toggleDocumentVerified,
      releaseHeldTransaction,
      flagOrFreezeTransaction,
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
