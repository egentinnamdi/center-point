import React from "react"
import {
  VerificationQueueView,
  type QueueTab,
} from "@/components/admin/VerificationQueueView"

function parseTab(raw?: string): QueueTab {
  if (
    raw === "individuals" ||
    raw === "businesses" ||
    raw === "resubmitted"
  ) {
    return raw
  }
  return "all"
}

export default async function AdminVerificationsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab } = await searchParams
  return <VerificationQueueView initialTab={parseTab(tab)} />
}
