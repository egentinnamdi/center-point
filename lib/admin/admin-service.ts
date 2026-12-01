import type { DecisionAction } from "./types"

/**
 * Frontend-only API stub boundary for Center Point Admin Dashboard (`ADM-01..05`).
 * Replace each method body with authenticated `fetch()` calls when backend APIs are ready.
 */
export const adminApiEndpoints = {
  overview: "/v1/admin/overview",
  verifications: "/v1/admin/verifications",
  verificationDecision: (id: string) =>
    `/v1/admin/verifications/${id}/decision`,
  verifyDocument: (id: string, docId: string) =>
    `/v1/admin/verifications/${id}/documents/${docId}/verify`,
  transactions: "/v1/admin/transactions",
  transactionRelease: (ref: string) => `/v1/admin/transactions/${ref}/release`,
  exportCsv: "/v1/admin/exports/csv",
} as const

export async function submitVerificationDecisionStub(payload: {
  applicationId: string
  action: DecisionAction
  assignedTier?: string
  note: string
}): Promise<{ ok: true; endpoint: string; decidedAt: string }> {
  // TODO(backend-api): POST ${adminApiEndpoints.verificationDecision(payload.applicationId)}
  return {
    ok: true,
    endpoint: adminApiEndpoints.verificationDecision(payload.applicationId),
    decidedAt: new Date().toISOString(),
  }
}

export async function releaseHeldTransactionStub(
  reference: string
): Promise<{ ok: true; endpoint: string }> {
  // TODO(backend-api): POST ${adminApiEndpoints.transactionRelease(reference)}
  return {
    ok: true,
    endpoint: adminApiEndpoints.transactionRelease(reference),
  }
}
