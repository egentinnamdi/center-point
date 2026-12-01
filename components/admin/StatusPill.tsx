import React from "react"
import { cn } from "@/lib/utils"
import type { Tone } from "@/lib/admin/types"

const TONE_STYLES: Record<Tone, { bg: string; text: string; dot: string }> = {
  success: {
    bg: "bg-[#E3F6EB]",
    text: "text-[#12A150]",
    dot: "bg-[#12A150]",
  },
  warning: {
    bg: "bg-[#FFF4DE]",
    text: "text-[#B7791F]",
    dot: "bg-[#B7791F]",
  },
  danger: {
    bg: "bg-[#FDE8E8]",
    text: "text-[#E5484D]",
    dot: "bg-[#E5484D]",
  },
  info: {
    bg: "bg-[#E7ECFC]",
    text: "text-[#3B5BDB]",
    dot: "bg-[#3B5BDB]",
  },
  neutral: {
    bg: "bg-[#EFEEF3]",
    text: "text-[#6B6F8A]",
    dot: "bg-[#6B6F8A]",
  },
}

export function StatusPill({
  label,
  tone = "neutral",
  showDot = true,
  className,
}: {
  label: string
  tone?: Tone
  showDot?: boolean
  className?: string
}) {
  const style = TONE_STYLES[tone]
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[12px] font-medium leading-4",
        style.bg,
        style.text,
        className
      )}
    >
      {showDot ? (
        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", style.dot)} />
      ) : null}
      {label}
    </span>
  )
}
