import type { Metadata } from "next"
import { AdminShell } from "@/components/admin/AdminShell"
import { AdminStoreProvider } from "@/components/admin/AdminStoreProvider"

export const metadata: Metadata = {
  title: "Center Point Admin — Compliance & Operations",
  description:
    "Internal KYC/KYB verification queue, PND controls, and real-time NIP transaction monitoring for Center Point.",
}

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <AdminStoreProvider>
      <AdminShell>{children}</AdminShell>
    </AdminStoreProvider>
  )
}
