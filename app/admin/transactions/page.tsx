import React from "react"
import {
  TransactionsMonitorView,
  type TxFilter,
} from "@/components/admin/TransactionsMonitorView"

function parseFilter(raw?: string): TxFilter {
  if (
    raw === "transfers" ||
    raw === "bills" ||
    raw === "airtime_data" ||
    raw === "flagged"
  ) {
    return raw
  }
  return "all"
}

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>
}) {
  const { filter } = await searchParams
  return <TransactionsMonitorView initialFilter={parseFilter(filter)} />
}
