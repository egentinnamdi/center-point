"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  CheckCircle2,
  MessageSquare,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
} from "lucide-react"
import {
  fetchSupportConversationDetail,
  fetchSupportConversations,
  sendSupportAdminReply,
  updateSupportConversationStatus,
} from "@/lib/admin/admin-service"
import type {
  AdminSupportConversation,
  SupportConversationStatus,
  SupportMessageItem,
} from "@/lib/admin/types"
import { cn } from "@/lib/utils"
import { useAdminStore } from "./AdminStoreProvider"

type FilterTab = "all" | "open" | "resolved"

function formatTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
}

function formatRelative(iso: string): string {
  const d = new Date(iso)
  const diffMin = Math.max(0, Math.floor((Date.now() - d.getTime()) / 60000))
  if (diffMin < 1) return "Just now"
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return d.toLocaleDateString([], { day: "numeric", month: "short" })
}

export function SupportInboxView() {
  const { showToast } = useAdminStore()
  const [filter, setFilter] = useState<FilterTab>("all")
  const [search, setSearch] = useState("")
  const [conversations, setConversations] = useState<AdminSupportConversation[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeConversation, setActiveConversation] =
    useState<AdminSupportConversation | null>(null)
  const [messages, setMessages] = useState<SupportMessageItem[]>([])
  const [loadingList, setLoadingList] = useState(true)
  const [loadingThread, setLoadingThread] = useState(false)
  const [replyBody, setReplyBody] = useState("")
  const [sending, setSending] = useState(false)
  const [updatingStatus, setUpdatingStatus] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  const loadList = useCallback(async (silent = false) => {
    if (!silent) setLoadingList(true)
    try {
      const res = await fetchSupportConversations()
      setConversations(res.items)
      setError(null)
      setSelectedId((prev) => {
        if (prev && res.items.some((c) => c.id === prev)) return prev
        return res.items[0]?.id ?? null
      })
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : "Could not load support inbox."
        )
      }
    } finally {
      if (!silent) setLoadingList(false)
    }
  }, [])

  const loadDetail = useCallback(async (id: string, silent = false) => {
    if (!silent) setLoadingThread(true)
    try {
      const res = await fetchSupportConversationDetail(id)
      setActiveConversation(res.conversation)
      setMessages(res.messages)
      setConversations((prev) =>
        prev.map((c) =>
          c.id === id ? { ...c, ...res.conversation, unreadByAdmin: 0 } : c
        )
      )
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof Error ? err.message : "Could not load conversation."
        )
      }
    } finally {
      if (!silent) setLoadingThread(false)
    }
  }, [])

  useEffect(() => {
    void loadList(false)
  }, [loadList])

  useEffect(() => {
    if (!selectedId) {
      setActiveConversation(null)
      setMessages([])
      return
    }
    void loadDetail(selectedId, false)
  }, [selectedId, loadDetail])

  // Live 4-second polling for incoming customer messages
  useEffect(() => {
    const timer = window.setInterval(() => {
      void loadList(true)
      if (selectedId) {
        void loadDetail(selectedId, true)
      }
    }, 4000)
    return () => window.clearInterval(timer)
  }, [loadList, loadDetail, selectedId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages.length])

  const filteredConversations = conversations.filter((c) => {
    if (filter === "open" && c.status === "resolved") return false
    if (filter === "resolved" && c.status !== "resolved") return false
    const q = search.trim().toLowerCase()
    if (!q) return true
    return (
      c.customerName.toLowerCase().includes(q) ||
      c.customerPhone.toLowerCase().includes(q) ||
      c.accountNumber.toLowerCase().includes(q) ||
      c.lastMessagePreview.toLowerCase().includes(q)
    )
  })

  async function handleSendReply(e?: React.FormEvent) {
    e?.preventDefault()
    if (!selectedId || !replyBody.trim() || sending) return
    const text = replyBody.trim()
    setSending(true)
    try {
      const res = await sendSupportAdminReply({
        conversationId: selectedId,
        body: text,
      })
      setReplyBody("")
      setActiveConversation(res.conversation)
      setMessages((prev) =>
        prev.some((m) => m.id === res.message.id)
          ? prev
          : [...prev, res.message]
      )
      setConversations((prev) =>
        prev.map((c) => (c.id === selectedId ? res.conversation : c))
      )
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to send support reply."
      )
    } finally {
      setSending(false)
    }
  }

  async function handleToggleStatus() {
    if (!activeConversation || updatingStatus) return
    const nextStatus: SupportConversationStatus =
      activeConversation.status === "resolved" ? "open" : "resolved"
    setUpdatingStatus(true)
    try {
      const res = await updateSupportConversationStatus({
        conversationId: activeConversation.id,
        status: nextStatus,
      })
      setActiveConversation(res.conversation)
      setMessages(res.messages)
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id ? res.conversation : c
        )
      )
      showToast(
        nextStatus === "resolved"
          ? "Conversation marked as resolved."
          : "Conversation reopened."
      )
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Could not update ticket status."
      )
    } finally {
      setUpdatingStatus(false)
    }
  }

  return (
    <div className="space-y-4">
      {error ? (
        <div className="flex items-center justify-between rounded-2xl bg-[#FEECEE] px-4 py-3 text-[13px] font-medium text-[#E5484D]">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadList(false)}
            className="rounded-lg bg-white px-3 py-1 text-[12px] font-semibold"
          >
            Retry
          </button>
        </div>
      ) : null}

      <div className="grid min-h-[640px] grid-cols-1 overflow-hidden rounded-3xl border border-[#E4E4EA] bg-white shadow-sm lg:grid-cols-[360px_1fr]">
        {/* Left Pane — Customer Conversation Inbox */}
        <div className="flex flex-col border-b border-[#E4E4EA] lg:border-b-0 lg:border-r">
          <div className="border-b border-[#E4E4EA] p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold text-[#15193B]">
                Live conversations ({conversations.length})
              </h2>
              <button
                type="button"
                onClick={() => void loadList(false)}
                className="rounded-lg p-1.5 text-[#6B6F8A] hover:bg-[#F5F4F1] hover:text-[#15193B]"
                title="Refresh inbox"
              >
                <RefreshCw
                  className={cn("h-4 w-4", loadingList && "animate-spin")}
                />
              </button>
            </div>

            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6F8A]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, phone, message…"
                className="h-9 w-full rounded-xl bg-[#F5F4F1] pl-9 pr-3 text-[13px] text-[#0E1028] placeholder:text-[#6B6F8A] focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/40"
              />
            </div>

            <div className="mt-3 flex gap-1.5">
              {(["all", "open", "resolved"] as FilterTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[12px] font-medium capitalize transition-colors",
                    filter === tab
                      ? "bg-[#15193B] text-white"
                      : "bg-[#F5F4F1] text-[#6B6F8A] hover:text-[#15193B]"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#EFEEF3]">
            {loadingList && conversations.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-[#6B6F8A]">
                Loading support threads…
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-8 text-center">
                <MessageSquare className="mx-auto h-8 w-8 text-[#C9CCE8]" />
                <div className="mt-2 text-[14px] font-medium text-[#15193B]">
                  No support chats yet
                </div>
                <p className="mt-1 text-[12px] text-[#6B6F8A]">
                  Messages sent by customers from the mobile app appear here
                  automatically.
                </p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = conv.id === selectedId
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedId(conv.id)}
                    className={cn(
                      "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors",
                      isSelected ? "bg-[#FFF5EF]" : "hover:bg-[#F9F8F6]"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold",
                        conv.accountType === "business"
                          ? "bg-[#15193B] text-white"
                          : "bg-[#FFE3D4] text-[#FF6B2C]"
                      )}
                    >
                      {conv.customerInitials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-[14px] font-semibold text-[#15193B]">
                          {conv.customerName}
                        </span>
                        <span className="shrink-0 text-[11px] text-[#8A8EB0]">
                          {formatRelative(conv.lastMessageAt)}
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#6B6F8A]">
                        <span className="capitalize">{conv.accountType}</span>
                        <span>·</span>
                        <span>{conv.customerPhone}</span>
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="truncate text-[12px] text-[#4B4F6B]">
                          {conv.lastMessagePreview || conv.subject}
                        </p>
                        {conv.unreadByAdmin > 0 ? (
                          <span className="inline-flex min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#FF6B2C] px-1.5 py-0.5 text-[11px] font-semibold text-white">
                            {conv.unreadByAdmin}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        {/* Right Pane — Active Chat Thread & Reply Composer */}
        <div className="flex min-h-[540px] flex-col bg-[#F9F8F6]">
          {!activeConversation ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFE3D4] text-[#FF6B2C]">
                <MessageSquare className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-[16px] font-semibold text-[#15193B]">
                Select a conversation
              </h3>
              <p className="mt-1 max-w-sm text-[13px] text-[#6B6F8A]">
                Pick a customer thread on the left to view their account context
                and reply live to their Center Point app.
              </p>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E4EA] bg-white px-5 py-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#15193B] text-[13px] font-semibold text-white">
                    {activeConversation.customerInitials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-[15px] font-semibold text-[#15193B]">
                        {activeConversation.customerName}
                      </span>
                      <span className="rounded-full bg-[#F5F4F1] px-2 py-0.5 text-[11px] font-medium capitalize text-[#4B4F6B]">
                        {activeConversation.accountType}
                      </span>
                      {activeConversation.pndActive ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF4DE] px-2 py-0.5 text-[11px] font-medium text-[#B26A00]">
                          <ShieldAlert className="h-3 w-3" />
                          PND active
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-3 text-[12px] text-[#6B6F8A]">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {activeConversation.customerPhone}
                      </span>
                      <span>NUBAN: {activeConversation.accountNumber}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {activeConversation.accountType === "individual" ? (
                    <Link
                      href={`/admin/verifications/kyc/${activeConversation.userId}`}
                      className="rounded-xl border border-[#E4E4EA] bg-white px-3 py-1.5 text-[12px] font-medium text-[#15193B] hover:bg-[#F5F4F1]"
                    >
                      View KYC
                    </Link>
                  ) : null}
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => void handleToggleStatus()}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-semibold transition-colors disabled:opacity-50",
                      activeConversation.status === "resolved"
                        ? "border border-[#E4E4EA] bg-white text-[#15193B] hover:bg-[#F5F4F1]"
                        : "bg-[#E3F6EB] text-[#117A42] hover:bg-[#D2F0DF]"
                    )}
                  >
                    {activeConversation.status === "resolved" ? (
                      <>
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reopen
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Mark resolved
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Message Stream */}
              <div className="flex-1 space-y-3 overflow-y-auto p-5">
                {loadingThread && messages.length === 0 ? (
                  <div className="py-10 text-center text-[13px] text-[#6B6F8A]">
                    Loading messages…
                  </div>
                ) : (
                  messages.map((msg) => {
                    if (msg.senderType === "system") {
                      return (
                        <div key={msg.id} className="flex justify-center">
                          <div className="max-w-md rounded-xl bg-[#E7ECFC] px-3.5 py-2 text-center text-[12px] text-[#15193B]">
                            {msg.body}
                          </div>
                        </div>
                      )
                    }

                    const isAdmin = msg.senderType === "admin"
                    return (
                      <div
                        key={msg.id}
                        className={cn(
                          "flex",
                          isAdmin ? "justify-end" : "justify-start"
                        )}
                      >
                        <div
                          className={cn(
                            "max-w-[76%] rounded-2xl px-4 py-2.5 shadow-xs",
                            isAdmin
                              ? "rounded-br-sm bg-[#15193B] text-white"
                              : "rounded-bl-sm border border-[#E4E4EA] bg-white text-[#0E1028]"
                          )}
                        >
                          <div
                            className={cn(
                              "mb-0.5 text-[11px] font-semibold",
                              isAdmin ? "text-[#FF9E75]" : "text-[#FF6B2C]"
                            )}
                          >
                            {msg.senderName}
                          </div>
                          <div className="whitespace-pre-wrap text-[14px] leading-relaxed">
                            {msg.body}
                          </div>
                          <div
                            className={cn(
                              "mt-1 text-right text-[10px]",
                              isAdmin ? "text-[#A7AAC8]" : "text-[#8A8EB0]"
                            )}
                          >
                            {formatTime(msg.createdAt)}
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={bottomRef} />
              </div>

              {/* Reply Composer */}
              <form
                onSubmit={(e) => void handleSendReply(e)}
                className="flex items-end gap-3 border-t border-[#E4E4EA] bg-white p-4"
              >
                <textarea
                  rows={2}
                  value={replyBody}
                  onChange={(e) => setReplyBody(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      void handleSendReply()
                    }
                  }}
                  placeholder={`Reply to ${activeConversation.customerName}… (Enter to send)`}
                  className="flex-1 resize-none rounded-2xl bg-[#F5F4F1] px-4 py-2.5 text-[14px] text-[#0E1028] placeholder:text-[#6B6F8A] focus:outline-none focus:ring-2 focus:ring-[#FF6B2C]/40"
                />
                <button
                  type="submit"
                  disabled={sending || !replyBody.trim()}
                  className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#FF6B2C] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#EA5B1F] disabled:opacity-45"
                >
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
