"use client"

import React, { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Building2,
  FileText,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquare,
  Receipt,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { AdminLoginView } from "./AdminLoginView"
import { useAdminStore } from "./AdminStoreProvider"

interface NavItem {
  label: string
  href: string
  icon: React.ComponentType<{ className?: string }>
  badge?: number
  match: (pathname: string) => boolean
}

function getHeaderMeta(pathname: string): {
  breadcrumb: string
  title: string
} {
  if (pathname.startsWith("/admin/verifications/kyc")) {
    return {
      breadcrumb: "Compliance / Verification queue",
      title: "KYC review — individual",
    }
  }
  if (pathname.startsWith("/admin/verifications/kyb")) {
    return {
      breadcrumb: "Compliance / Verification queue",
      title: "KYB review — business",
    }
  }
  if (pathname.startsWith("/admin/verifications")) {
    return {
      breadcrumb: "Compliance",
      title: "Verification queue",
    }
  }
  if (pathname.startsWith("/admin/transactions")) {
    return {
      breadcrumb: "Operations",
      title: "Transactions monitor",
    }
  }
  if (pathname.startsWith("/admin/support")) {
    return {
      breadcrumb: "Customer Care",
      title: "Support chat",
    }
  }
  if (pathname.startsWith("/admin/users")) {
    return {
      breadcrumb: "Operations",
      title: "Customer users",
    }
  }
  if (pathname.startsWith("/admin/settings")) {
    return {
      breadcrumb: "Administration",
      title: "Platform controls & settings",
    }
  }
  return {
    breadcrumb: "Dashboard",
    title: "Overview",
  }
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const {
    admin,
    authReady,
    loading,
    error,
    verifications,
    pendingQueueCount,
    disputesCount,
    globalSearch,
    setGlobalSearch,
    toastMessage,
    clearToast,
    showToast,
    auditLog,
    logout,
    refreshAll,
  } = useAdminStore()

  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [alertsOpen, setAlertsOpen] = useState(false)

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F4F1]">
        <div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-[14px] font-medium text-[#15193B] shadow-sm">
          <RefreshCw className="h-4 w-4 animate-spin text-[#FF6B2C]" />
          Loading Center Point Admin…
        </div>
      </div>
    )
  }

  if (!admin) {
    return <AdminLoginView />
  }

  const headerMeta = getHeaderMeta(pathname)
  const firstIndividualId =
    verifications.find((v) => v.kind === "individual")?.id ?? ""

  const navItems: NavItem[] = [
    {
      label: "Overview",
      href: "/admin",
      icon: LayoutGrid,
      match: (p) => p === "/admin",
    },
    {
      label: "Verification queue",
      href: "/admin/verifications",
      icon: ShieldCheck,
      badge: pendingQueueCount,
      match: (p) => p.startsWith("/admin/verifications"),
    },
    {
      label: "Customers",
      href: "/admin/users",
      icon: Users,
      match: (p) => p.startsWith("/admin/users"),
    },
    {
      label: "Businesses",
      href: "/admin/verifications?tab=businesses",
      icon: Building2,
      match: () => false,
    },
    {
      label: "Transactions",
      href: "/admin/transactions",
      icon: ArrowLeftRight,
      match: (p) => p.startsWith("/admin/transactions"),
    },
    {
      label: "Support chat",
      href: "/admin/support",
      icon: MessageSquare,
      match: (p) => p.startsWith("/admin/support"),
    },
    {
      label: "Disputes",
      href: "/admin/transactions?filter=flagged",
      icon: AlertTriangle,
      badge: disputesCount,
      match: () => false,
    },
    {
      label: "Limits & tiers",
      href: firstIndividualId
        ? `/admin/verifications/kyc/${firstIndividualId}`
        : "/admin/verifications",
      icon: BarChart3,
      match: () => false,
    },
    {
      label: "Bill payments",
      href: "/admin/transactions?filter=bills",
      icon: Receipt,
      match: () => false,
    },
    {
      label: "Audit log",
      href: "#audit-log",
      icon: FileText,
      match: () => false,
    },
    {
      label: "Settings",
      href: "/admin/settings",
      icon: Settings,
      match: (p) => p.startsWith("/admin/settings"),
    },
  ]

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#15193B] text-white">
      {/* Brand Header */}
      <div className="flex h-[76px] items-center justify-between px-6">
        <Link href="/admin" className="flex items-center">
          <Image
            src="/assets/logo_16_3.svg"
            alt="centerpoint."
            width={150}
            height={26}
            priority
            className="h-[26px] w-auto"
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          className="rounded-lg p-1.5 text-[#C9CCE8] hover:bg-[#262B5E] lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-2">
        <div className="px-3 pb-2 text-[11px] font-semibold tracking-[0.06em] text-[#8A8EB0]">
          MENU
        </div>
        <nav className="space-y-1">
          {navItems.map((item) => {
            const active = item.match(pathname)
            const Icon = item.icon
            const isVirtual = item.href.startsWith("#")
            if (isVirtual) {
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false)
                    if (item.href === "#audit-log") {
                      setAlertsOpen(true)
                    } else {
                      showToast(
                        "Connected live to Neon Lakebase Postgres + Object Storage."
                      )
                    }
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] font-medium text-[#C9CCE8] transition-colors hover:bg-[#262B5E]/70 hover:text-white"
                >
                  <Icon className="h-[18px] w-[18px] shrink-0 text-[#8A8EB0]" />
                  <span className="flex-1 truncate">{item.label}</span>
                </button>
              )
            }
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileNavOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors",
                  active
                    ? "bg-[#262B5E] text-white"
                    : "text-[#C9CCE8] hover:bg-[#262B5E]/60 hover:text-white"
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0",
                    active ? "text-[#FF6B2C]" : "text-[#8A8EB0]"
                  )}
                />
                <span className="flex-1 truncate">{item.label}</span>
                {typeof item.badge === "number" && item.badge > 0 ? (
                  <span className="inline-flex min-w-[24px] items-center justify-center rounded-full bg-[#FF6B2C] px-2 py-0.5 text-[12px] font-medium text-white">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Officer Profile Card */}
      <div className="p-3">
        <div className="flex items-center gap-3 rounded-2xl bg-[#262B5E] px-3 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF6B2C] text-[12px] font-medium text-white">
            {admin.initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-medium text-white">
              {admin.fullName}
            </div>
            <div className="truncate text-[12px] text-[#A7AAC8]">
              {admin.roleLabel}
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out of Center Point Admin"
            className="rounded-lg p-1.5 text-[#A7AAC8] transition-colors hover:bg-[#15193B] hover:text-white"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#F5F4F1] text-[#0E1028]">
      {/* Desktop Fixed Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-[256px] shrink-0 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0E1028]/50"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 h-full w-[264px]">{sidebarContent}</div>
        </div>
      ) : null}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between gap-4 border-b border-[#E4E4EA] bg-white px-5 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-xl border border-[#E4E4EA] p-2 text-[#15193B] hover:bg-[#F5F4F1] lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="truncate text-[12px] font-medium text-[#6B6F8A]">
                {headerMeta.breadcrumb}
              </div>
              <h1 className="truncate text-[20px] font-semibold leading-7 tracking-[-0.01em] text-[#15193B] lg:text-[22px]">
                {headerMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="relative hidden w-[320px] items-center md:flex">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#6B6F8A]" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search customers, accounts, references…"
                className="h-10 w-full rounded-xl bg-[#F5F4F1] pl-10 pr-4 text-[14px] text-[#0E1028] placeholder:text-[#6B6F8A] focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/40"
              />
            </div>

            <button
              type="button"
              onClick={() => void refreshAll()}
              disabled={loading}
              title="Refresh live data from Neon Postgres"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F4F1] text-[#0E1028] transition-colors hover:bg-[#EFEEF3] disabled:opacity-50"
            >
              <RefreshCw
                className={cn("h-[17px] w-[17px]", loading && "animate-spin")}
              />
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setAlertsOpen((v) => !v)}
                className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F4F1] text-[#0E1028] transition-colors hover:bg-[#EFEEF3]"
                aria-label="Audit log & alerts"
              >
                <Bell className="h-[18px] w-[18px]" />
                {auditLog.length > 0 ? (
                  <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#FF6B2C]" />
                ) : null}
              </button>

              {alertsOpen ? (
                <div className="absolute right-0 mt-2 w-[360px] rounded-2xl border border-[#E4E4EA] bg-white p-4 shadow-xl">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="text-[14px] font-semibold text-[#15193B]">
                      Live compliance audit log ({auditLog.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setAlertsOpen(false)}
                      className="text-[#6B6F8A] hover:text-[#0E1028]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="max-h-[300px] space-y-2.5 overflow-y-auto">
                    {auditLog.length === 0 ? (
                      <div className="rounded-xl bg-[#F5F4F1] p-3 text-[12px] text-[#6B6F8A]">
                        No audit entries recorded yet.
                      </div>
                    ) : (
                      auditLog.map((entry) => (
                        <div
                          key={entry.id}
                          className="rounded-xl bg-[#F5F4F1] p-3 text-[12px]"
                        >
                          <div className="font-medium text-[#0E1028]">
                            {entry.action} · {entry.target}
                          </div>
                          <div className="mt-0.5 text-[#6B6F8A]">
                            {entry.note}
                          </div>
                          <div className="mt-1 text-[11px] text-[#8A8EB0]">
                            {entry.actor} · {entry.timestamp}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#15193B] text-[14px] font-medium text-white">
              {admin.initials}
            </div>
          </div>
        </header>

        {/* Connection Error Banner */}
        {error ? (
          <div className="mx-auto mt-4 w-full max-w-[1240px] px-5 lg:px-8">
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#FEECEE] px-4 py-3 text-[13px] font-medium text-[#E5484D]">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void refreshAll()}
                className="rounded-lg bg-white px-3 py-1 text-[12px] font-semibold text-[#E5484D] hover:bg-[#FFF5F5]"
              >
                Retry
              </button>
            </div>
          </div>
        ) : null}

        {/* Page Body */}
        <main className="mx-auto w-full max-w-[1240px] flex-1 px-5 py-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>

      {/* Live Action Toast */}
      {toastMessage ? (
        <div className="fixed bottom-6 right-6 z-50 flex max-w-md items-center gap-3 rounded-2xl bg-[#15193B] px-4 py-3 text-[14px] font-medium text-white shadow-2xl">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[#FF6B2C]" />
          <span className="flex-1">{toastMessage}</span>
          <button
            type="button"
            onClick={clearToast}
            className="text-[#A7AAC8] hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  )
}
