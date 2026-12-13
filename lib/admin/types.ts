export type ApplicationKind = "individual" | "business"

export type ApplicationStatus =
  | "In review"
  | "PND"
  | "Flagged"
  | "Resubmitted"
  | "Approved"
  | "Rejected"

export type DecisionAction = "approve" | "resubmit" | "reject"

export type Tone = "success" | "warning" | "danger" | "info" | "neutral"

export interface AdminProfile {
  id: string
  email: string
  fullName: string
  initials: string
  role: "compliance_officer" | "mlro" | "super_admin"
  roleLabel: string
  isHigherAdmin?: boolean
  isActive?: boolean
  lastLoginAt?: string | null
}

export interface PlatformSettings {
  appLocked: boolean
  appLockMessage: string
  appLockedAt: string | null
  payoutTransferFeeKobo: number
  payoutTransferFeeNaira: number
  generalTransferLimitKobo: number
  generalTransferLimitNaira: number
  updatedAt: string
}

export interface AdminKpis {
  totalCustomers: number
  pendingVerifications: number
  overSlaCount: number
  transferVolumeTodayFormatted: string
  successRatePercent: number
  flaggedCount: number
  transactionsTodayCount: number
  failedOrReversedCount: number
}

export interface AdminVerificationCounts {
  total: number
  pending: number
  individuals: number
  businesses: number
  resubmitted: number
  overSla: number
}

export interface KycCheckItem {
  id: string
  label: string
  result: string
  tone: "success" | "warning" | "danger"
}

export interface KybDocumentItem {
  id: string
  title: string
  meta: string
  status: "Verified" | "To review"
}

export interface KybDirectorItem {
  id: string
  initials: string
  name: string
  role: string
  shares: string
  status: "Verified" | "Invite sent"
  avatarBg: string
}

export interface VerificationApplication {
  id: string
  referenceCode: string
  kind: ApplicationKind
  applicantName: string
  initials: string
  avatarBg: string
  avatarText: string
  identifierSubtext: string
  typeLabel: "Individual" | "Business" | "Resubmitted"
  submittedAt: string
  submittedIso?: string
  idCheckLabel: string
  idCheckTone: Tone
  faceMatchScore: number | null
  slaLabel: string
  slaTone: Tone
  slaUrgencyHours: number
  status: ApplicationStatus
  pndActive?: boolean
  assignedTier?: string
  auditNote: string
  // Individual KYC details (ADM-03)
  fullName?: string
  phone?: string
  email?: string
  dob?: string
  idType?: "nin" | "bvn" | null
  ninMasked?: string
  address?: string
  device?: string
  ipLocation?: string
  accountNumber: string
  balanceLabel?: string
  livenessScore?: string
  selfieObjectKey?: string | null
  selfiePreviewUrl?: string | null
  selfieCapturedAt?: string | null
  automatedChecks?: KycCheckItem[]
  // Business KYB details (ADM-04)
  rcNumber?: string
  cacStatus?: string
  incorporatedDate?: string
  tin?: string
  industry?: string
  monthlyVolume?: string
  documents?: KybDocumentItem[]
  directors?: KybDirectorItem[]
}

export type AdminTxCategory = "transfers" | "bills" | "airtime_data"

export type AdminTxStatus =
  | "Successful"
  | "Processing"
  | "Held"
  | "Reversed"
  | "Awaiting approval"

export interface AdminTransactionItem {
  reference: string
  initials: string
  avatarBg: string
  customerName: string
  accountNumber: string
  type: string
  category: AdminTxCategory
  amountKobo?: number
  amountFormatted: string
  channel: string
  status: AdminTxStatus
  riskLabel: string
  riskTone: "success" | "warning" | "danger"
  timeLabel: string
  createdIso?: string
  isFlagged: boolean
  requiresHigherAdmin?: boolean
}

export interface VolumeBarPoint {
  day: string
  dateLabel: string
  amountBillions: number
  heightPercent: number
  isToday?: boolean
}

export interface AuditLogEntry {
  id: string
  actor: string
  action: string
  target: string
  note: string
  timestamp: string
}

export type SupportConversationStatus = "open" | "pending_user" | "resolved"
export type SupportSenderType = "user" | "admin" | "system"

export interface SupportMessageItem {
  id: string
  conversationId: string
  senderType: SupportSenderType
  senderName: string
  body: string
  createdAt: string
}

export interface AdminSupportConversation {
  id: string
  userId: string
  subject: string
  status: SupportConversationStatus
  lastMessagePreview: string
  lastMessageAt: string
  unreadByUser: number
  unreadByAdmin: number
  createdAt: string
  customerName: string
  customerInitials: string
  customerPhone: string
  customerEmail: string | null
  accountType: "individual" | "business"
  accountNumber: string
  pndActive: boolean
  kycStatus: string
  assignedAdminName: string | null
}

export interface AdminCustomerUser {
  id: string
  fullName: string
  initials: string
  phoneE164: string
  email: string | null
  username: string | null
  accountType: "individual" | "business"
  kycStatus: string
  tier: number
  onboardingStep: string
  onboardingCompleted: boolean
  isActive: boolean
  accountNumber: string | null
  balanceKobo: number
  balanceFormatted: string
  pndActive: boolean
  accountStatus: string | null
  lastLoginAt: string | null
  createdAt: string
}

export interface AdminCustomerUserCounts {
  total: number
  individuals: number
  businesses: number
  verified: number
}
