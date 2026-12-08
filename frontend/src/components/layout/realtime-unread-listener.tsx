"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { createClient } from "@/lib/supabase/client"

export function RealtimeUnreadListener({ userId }: { userId: string }) {
  const router = useRouter()
  const lastRefreshRef = React.useRef(0)

  React.useEffect(() => {
    const supabase = createClient()

    const throttledRefresh = () => {
      const now = Date.now()
      if (now - lastRefreshRef.current < 800) return
      lastRefreshRef.current = now
      router.refresh()
    }

    const channel = supabase
      .channel(`user-activity:${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${userId}`,
        },
        (payload) => {
          const row = payload.new as { title?: string } | undefined
          if (row?.title) {
            toast.info(row.title)
          }
          throttledRefresh()
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversation_participants",
          filter: `profile_id=eq.${userId}`,
        },
        () => {
          throttledRefresh()
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [userId, router])

  return null
}
