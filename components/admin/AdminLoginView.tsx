"use client"

import React, { useState } from "react"
import Image from "next/image"
import { Lock, Mail, ShieldCheck } from "lucide-react"
import { useAdminStore } from "./AdminStoreProvider"

export function AdminLoginView() {
  const { login } = useAdminStore()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await login(email.trim(), password)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to sign in. Check your credentials and backend connection."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F4F1] px-4 py-12">
      <div className="w-full max-w-[440px] rounded-[28px] bg-white p-8 shadow-xl shadow-[#15193B]/5">
        <div className="flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#15193B]">
            <Image
              src="/icon.png"
              alt="Center Point"
              width={36}
              height={36}
              className="rounded-lg"
            />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E3F6EB] px-3 py-1 text-[12px] font-medium text-[#12A150]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Compliance Portal
          </span>
        </div>

        <h1 className="mt-6 text-[26px] font-bold leading-8 tracking-[-0.02em] text-[#15193B]">
          Center Point Admin
        </h1>
        <p className="mt-1.5 text-[14px] text-[#6B6F8A]">
          Sign in with your compliance officer credentials to review KYC/KYB
          applications, lift PND, and monitor live transactions.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-[13px] font-medium text-[#15193B]"
            >
              Work email
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6F8A]" />
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@thecenterpointapp.com"
                className="h-11 w-full rounded-xl border border-[#E4E4EA] bg-white pl-10 pr-4 text-[14px] text-[#0E1028] focus:border-[#FF6B2C] focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-[13px] font-medium text-[#15193B]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6F8A]" />
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="h-11 w-full rounded-xl border border-[#E4E4EA] bg-white pl-10 pr-4 text-[14px] text-[#0E1028] focus:border-[#FF6B2C] focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/20"
              />
            </div>
          </div>

          {error ? (
            <div className="rounded-xl bg-[#FEECEE] px-3.5 py-2.5 text-[13px] font-medium text-[#E5484D]">
              {error}
            </div>
          ) : null}

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-xl bg-[#FF6B2C] text-[14px] font-semibold text-white transition-colors hover:bg-[#ea5d21] disabled:opacity-60"
          >
            {submitting ? "Signing in…" : "Sign in to Admin"}
          </button>
        </form>

        <div className="mt-5 rounded-xl bg-[#F5F4F1] px-3.5 py-3 text-[12px] text-[#6B6F8A]">
          <span className="font-semibold text-[#15193B]">Admin access:</span>{" "}
          Sign in with your authorized <span className="font-medium text-[#15193B]">@thecenterpointapp.com</span> account.
        </div>
      </div>
    </div>
  )
}
