import React from "react"
import { KycReviewView } from "@/components/admin/KycReviewView"

export default async function AdminKycReviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <KycReviewView id={id} />
}
