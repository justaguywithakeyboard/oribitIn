import { Suspense } from "react"

import { AppSidebar } from "@/components/layout/app-sidebar"
import { RealtimeUnreadListener } from "@/components/layout/realtime-unread-listener"
import { TopBar } from "@/components/layout/top-bar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { Skeleton } from "@/components/ui/skeleton"
import { requireAuthenticatedProfile } from "@/lib/auth/session"
import { createClient } from "@/lib/supabase/server"

function AppShellFallback() {
  return (
    <div className="flex min-h-svh w-full">
      <div className="hidden w-64 shrink-0 border-r bg-sidebar p-4 md:flex md:flex-col md:gap-4">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-6 w-28" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex h-14 items-center border-b px-4">
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="flex flex-col gap-4 p-6">
          <Skeleton className="h-28 w-full rounded-xl" />
          <div className="grid gap-4 md:grid-cols-3">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  )
}

async function AuthenticatedAppShell({ children }: { children: React.ReactNode }) {
  const { userId, profile } = await requireAuthenticatedProfile()
  const supabase = await createClient()

  const [{ count: unreadNotifications }, { data: unreadConvRows }] = await Promise.all([
    supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .eq("is_read", false),
    supabase
      .from("conversation_participants")
      .select("unread_count")
      .eq("profile_id", userId)
      .gt("unread_count", 0),
  ])

  const unreadMessages = (unreadConvRows ?? []).reduce(
    (sum, row) => sum + (row.unread_count ?? 0),
    0
  )

  return (
    <SidebarProvider>
      <RealtimeUnreadListener userId={userId} />
      <AppSidebar
        profile={profile}
        unreadMessages={unreadMessages}
        unreadNotifications={unreadNotifications ?? 0}
      />
      <SidebarInset className="min-w-0">
        <TopBar profile={profile} unreadNotifications={unreadNotifications ?? 0} />
        <main className="flex min-w-0 flex-1 flex-col gap-6 p-4 md:p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <AuthenticatedAppShell>{children}</AuthenticatedAppShell>
    </Suspense>
  )
}
