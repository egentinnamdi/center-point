import type {
  AdminCustomerUser,
  AdminCustomerUserCounts,
  AdminKpis,
  AdminProfile,
  AdminSupportConversation,
  AdminTransactionItem,
  AdminVerificationCounts,
  AuditLogEntry,
  DecisionAction,
  PlatformSettings,
  SupportConversationStatus,
  SupportMessageItem,
  VerificationApplication,
} from "./types"

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000"
).replace(/\/$/, "")

const ADMIN_TOKEN_STORAGE_KEY = "cp_admin_access_token"

export const adminApiEndpoints = {
  login: "/v1/admin/auth/login",
  me: "/v1/admin/auth/me",
  overview: "/v1/admin/overview",
  verifications: "/v1/admin/verifications",
  verificationDetail: (id: string) => `/v1/admin/verifications/${encodeURIComponent(id)}`,
  verificationDecision: (id: string) =>
    `/v1/admin/verifications/${encodeURIComponent(id)}/decision`,
  verificationEscalate: (id: string) =>
    `/v1/admin/verifications/${encodeURIComponent(id)}/escalate`,
  toggleDocument: (id: string, docId: string) =>
    `/v1/admin/verifications/${encodeURIComponent(id)}/documents/${encodeURIComponent(docId)}/toggle`,
  transactions: "/v1/admin/transactions",
  transactionRelease: (ref: string) =>
    `/v1/admin/transactions/${encodeURIComponent(ref)}/release`,
  transactionFreeze: (ref: string) =>
    `/v1/admin/transactions/${encodeURIComponent(ref)}/freeze`,
  auditLogs: "/v1/admin/audit-logs",
  exportTransactionsCsv: "/v1/admin/exports/transactions.csv",
  supportConversations: "/v1/admin/support/conversations",
  supportConversationDetail: (id: string) =>
    `/v1/admin/support/conversations/${encodeURIComponent(id)}`,
  supportConversationMessages: (id: string) =>
    `/v1/admin/support/conversations/${encodeURIComponent(id)}/messages`,
  supportConversationStatus: (id: string) =>
    `/v1/admin/support/conversations/${encodeURIComponent(id)}/status`,
  settings: "/v1/admin/settings",
  settingsAppLock: "/v1/admin/settings/app-lock",
  settingsTransferFee: "/v1/admin/settings/transfer-fee",
  settingsTransferLimit: "/v1/admin/settings/transfer-limit",
  team: "/v1/admin/team",
  teamMemberStatus: (id: string) =>
    `/v1/admin/team/${encodeURIComponent(id)}/status`,
  teamMemberDelete: (id: string) =>
    `/v1/admin/team/${encodeURIComponent(id)}`,
  users: "/v1/admin/users",
  userDelete: (id: string) => `/v1/admin/users/${encodeURIComponent(id)}`,
} as const

export function getStoredAdminToken(): string | null {
  if (typeof window === "undefined") return null
  try {
    return window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)
  } catch {
    return null
  }
}

export function setStoredAdminToken(token: string | null): void {
  if (typeof window === "undefined") return
  try {
    if (!token) {
      window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY)
    } else {
      window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token)
    }
  } catch {
    // Ignore storage quota errors
  }
}

export class AdminApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = "AdminApiError"
    this.status = status
    this.code = code
  }
}

async function apiRequest<T>(
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
    body?: Record<string, unknown>
    auth?: boolean
  } = {}
): Promise<T> {
  const { method = "GET", body, auth = true } = options
  const headers: Record<string, string> = {
    Accept: "application/json",
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json"
  }
  if (auth) {
    const token = getStoredAdminToken()
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }
  }

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    })
  } catch {
    throw new AdminApiError(
      `Could not reach Center Point API (${API_BASE_URL}). Make sure the backend server is running.`,
      0,
      "NETWORK_ERROR"
    )
  }

  const payload = await res.json().catch(() => ({}))
  if (!res.ok || payload?.ok === false) {
    const message =
      payload?.error?.message ??
      payload?.message ??
      `Request failed with status ${res.status}`
    throw new AdminApiError(message, res.status, payload?.error?.code)
  }

  return payload.data as T
}

export async function loginAdmin(params: {
  email: string
  password: string
}): Promise<{ accessToken: string; admin: AdminProfile }> {
  const data = await apiRequest<{ accessToken: string; admin: AdminProfile }>(
    adminApiEndpoints.login,
    { method: "POST", body: params, auth: false }
  )
  setStoredAdminToken(data.accessToken)
  return data
}

export async function fetchAdminMe(): Promise<{ admin: AdminProfile }> {
  return apiRequest<{ admin: AdminProfile }>(adminApiEndpoints.me)
}

export interface AdminOverviewResponse {
  kpis: AdminKpis
  counts: AdminVerificationCounts
  verifications: VerificationApplication[]
  transactions: AdminTransactionItem[]
  auditLogs: AuditLogEntry[]
}

export async function fetchAdminOverview(): Promise<AdminOverviewResponse> {
  return apiRequest<AdminOverviewResponse>(adminApiEndpoints.overview)
}

export async function fetchVerificationDetail(
  id: string
): Promise<{ application: VerificationApplication }> {
  return apiRequest<{ application: VerificationApplication }>(
    adminApiEndpoints.verificationDetail(id)
  )
}

export async function submitVerificationDecision(payload: {
  applicationId: string
  action: DecisionAction
  assignedTier?: string
  note: string
}): Promise<{ application: VerificationApplication; decidedAt: string }> {
  return apiRequest<{ application: VerificationApplication; decidedAt: string }>(
    adminApiEndpoints.verificationDecision(payload.applicationId),
    {
      method: "POST",
      body: {
        action: payload.action,
        assignedTier: payload.assignedTier,
        note: payload.note,
      },
    }
  )
}

export async function escalateVerification(payload: {
  applicationId: string
  note: string
}): Promise<{ application: VerificationApplication }> {
  return apiRequest<{ application: VerificationApplication }>(
    adminApiEndpoints.verificationEscalate(payload.applicationId),
    {
      method: "POST",
      body: { note: payload.note },
    }
  )
}

export async function toggleKybDocument(payload: {
  applicationId: string
  docId: string
}): Promise<{ application: VerificationApplication }> {
  return apiRequest<{ application: VerificationApplication }>(
    adminApiEndpoints.toggleDocument(payload.applicationId, payload.docId),
    { method: "POST", body: {} }
  )
}

export async function releaseHeldTransaction(
  reference: string
): Promise<{ transaction: AdminTransactionItem }> {
  return apiRequest<{ transaction: AdminTransactionItem }>(
    adminApiEndpoints.transactionRelease(reference),
    { method: "POST", body: {} }
  )
}

export async function freezeHeldTransaction(
  reference: string
): Promise<{ transaction: AdminTransactionItem }> {
  return apiRequest<{ transaction: AdminTransactionItem }>(
    adminApiEndpoints.transactionFreeze(reference),
    { method: "POST", body: {} }
  )
}

export async function downloadTransactionsCsvFile(): Promise<void> {
  const token = getStoredAdminToken()
  const res = await fetch(`${API_BASE_URL}${adminApiEndpoints.exportTransactionsCsv}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  })
  if (!res.ok) {
    throw new AdminApiError("Failed to export transactions CSV.", res.status)
  }
  const blob = await res.blob()
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `centerpoint_transactions_${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.URL.revokeObjectURL(url)
}

export async function fetchSupportConversations(status?: string): Promise<{
  items: AdminSupportConversation[]
  totalUnread: number
  openCount: number
}> {
  const qs = status && status !== "all" ? `?status=${encodeURIComponent(status)}` : ""
  return apiRequest<{
    items: AdminSupportConversation[]
    totalUnread: number
    openCount: number
  }>(`${adminApiEndpoints.supportConversations}${qs}`)
}

export async function fetchSupportConversationDetail(id: string): Promise<{
  conversation: AdminSupportConversation
  messages: SupportMessageItem[]
}> {
  return apiRequest<{
    conversation: AdminSupportConversation
    messages: SupportMessageItem[]
  }>(adminApiEndpoints.supportConversationDetail(id))
}

export async function sendSupportAdminReply(payload: {
  conversationId: string
  body: string
}): Promise<{
  conversation: AdminSupportConversation
  message: SupportMessageItem
}> {
  return apiRequest<{
    conversation: AdminSupportConversation
    message: SupportMessageItem
  }>(adminApiEndpoints.supportConversationMessages(payload.conversationId), {
    method: "POST",
    body: { body: payload.body },
  })
}

export async function updateSupportConversationStatus(payload: {
  conversationId: string
  status: SupportConversationStatus
}): Promise<{
  conversation: AdminSupportConversation
  messages: SupportMessageItem[]
}> {
  return apiRequest<{
    conversation: AdminSupportConversation
    messages: SupportMessageItem[]
  }>(adminApiEndpoints.supportConversationStatus(payload.conversationId), {
    method: "POST",
    body: { status: payload.status },
  })
}

export async function fetchPlatformSettings(): Promise<{
  settings: PlatformSettings
}> {
  return apiRequest<{ settings: PlatformSettings }>(adminApiEndpoints.settings)
}

export async function updateAppLockSetting(payload: {
  locked: boolean
  message?: string
}): Promise<{ settings: PlatformSettings }> {
  return apiRequest<{ settings: PlatformSettings }>(
    adminApiEndpoints.settingsAppLock,
    { method: "PUT", body: payload }
  )
}

export async function updatePayoutFeeSetting(payload: {
  feeNaira: number
}): Promise<{ settings: PlatformSettings }> {
  return apiRequest<{ settings: PlatformSettings }>(
    adminApiEndpoints.settingsTransferFee,
    { method: "PUT", body: payload }
  )
}

export async function updateTransferLimitSetting(payload: {
  limitNaira: number
}): Promise<{ settings: PlatformSettings }> {
  return apiRequest<{ settings: PlatformSettings }>(
    adminApiEndpoints.settingsTransferLimit,
    { method: "PUT", body: payload }
  )
}

export async function fetchAdminTeam(): Promise<{ admins: AdminProfile[] }> {
  return apiRequest<{ admins: AdminProfile[] }>(adminApiEndpoints.team)
}

export async function createAdminTeamMember(payload: {
  email: string
  fullName: string
  password: string
  role: "compliance_officer" | "mlro" | "super_admin"
}): Promise<{ admin: AdminProfile }> {
  return apiRequest<{ admin: AdminProfile }>(adminApiEndpoints.team, {
    method: "POST",
    body: payload,
  })
}

export async function toggleAdminTeamMemberStatus(payload: {
  id: string
  isActive: boolean
}): Promise<{ admin: AdminProfile }> {
  return apiRequest<{ admin: AdminProfile }>(
    adminApiEndpoints.teamMemberStatus(payload.id),
    { method: "PATCH", body: { isActive: payload.isActive } }
  )
}

export async function deleteAdminTeamMember(
  id: string
): Promise<{ deletedAdminId: string; email: string }> {
  return apiRequest<{ deletedAdminId: string; email: string }>(
    adminApiEndpoints.teamMemberDelete(id),
    { method: "DELETE" }
  )
}

export async function fetchAdminUsers(): Promise<{
  users: AdminCustomerUser[]
  counts: AdminCustomerUserCounts
}> {
  return apiRequest<{
    users: AdminCustomerUser[]
    counts: AdminCustomerUserCounts
  }>(adminApiEndpoints.users)
}

export async function deleteAdminUser(id: string): Promise<{
  deletedUserId: string
  fullName: string
  phoneE164: string
  email: string | null
}> {
  return apiRequest<{
    deletedUserId: string
    fullName: string
    phoneE164: string
    email: string | null
  }>(adminApiEndpoints.userDelete(id), { method: "DELETE" })
}
