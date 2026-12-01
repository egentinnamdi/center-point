import React from "react"
import { KybReviewView } from "@/components/admin/KybReviewView"

export default async function AdminKybReviewPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <KybReviewView id={id} />
}
