import { Suspense } from "react"
import type { Metadata } from "next"

import { NotificationsList } from "@/components/notifications/notifications-list"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"

export const metadata: Metadata = {
  title: "Notifications",
}

async function NotificationsContent() {
  const [{ userId }, supabase] = await Promise.all([
    requireAuthenticatedProfile(),
    createClient(),
  ])

  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("recipient_id", userId)
    .order("created_at", { ascending: false })
    .limit(60)

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
        <p className="text-sm text-muted-foreground">
          Stay updated on mentorship requests, TeamUp decisions, replies, and new messages.
        </p>
      </div>
      <NotificationsList notifications={notifications ?? []} />
    </div>
  )
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
      <NotificationsContent />
    </Suspense>
  )
}
