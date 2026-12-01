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
  idCheckLabel: string
  idCheckTone: Tone
  faceMatchScore: number | null
  slaLabel: string
  slaTone: Tone
  slaUrgencyHours: number
  status: ApplicationStatus
  assignedTier?: string
  auditNote: string
  // Individual KYC details (ADM-03)
  fullName?: string
  phone?: string
  email?: string
  dob?: string
  ninMasked?: string
  address?: string
  device?: string
  ipLocation?: string
  accountNumber: string
  balanceLabel?: string
  livenessScore?: string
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
  amountFormatted: string
  channel: string
  status: AdminTxStatus
  riskLabel: string
  riskTone: "success" | "warning" | "danger"
  timeLabel: string
  isFlagged: boolean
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
