"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { BellIcon, CheckCheckIcon } from "lucide-react"
import { toast } from "sonner"

import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/notifications"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import type { Database } from "@/types/database"

type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"]

function matchesCategory(type: string, filter: string): boolean {
  if (filter === "all") return true
  if (filter === "mentorship") return type.startsWith("mentorship_")
  if (filter === "teamup") return type.startsWith("team_")
  if (filter === "community") return type === "post_reply" || type === "comment_reply"
  if (filter === "messages") return type === "new_message"
  return true
}

export function NotificationsList({
  notifications,
}: {
  notifications: NotificationRow[]
}) {
  const router = useRouter()
  const [filter, setFilter] = React.useState("all")
  const [unreadOnly, setUnreadOnly] = React.useState(false)
  const [markingAll, setMarkingAll] = React.useState(false)

  const filtered = React.useMemo(
    () =>
      notifications.filter(
        (n) => (!unreadOnly || !n.is_read) && matchesCategory(n.type, filter)
      ),
    [notifications, unreadOnly, filter]
  )

  const unreadCount = notifications.filter((n) => !n.is_read).length

  async function handleOpen(n: NotificationRow) {
    if (!n.is_read) {
      await markNotificationReadAction(n.id)
    }
    router.push(n.href)
  }

  async function handleMarkAll() {
    setMarkingAll(true)
    const res = await markAllNotificationsReadAction()
    setMarkingAll(false)
    if (res.error) toast.error(res.error)
    else toast.success("All notifications marked as read.")
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={filter} onValueChange={setFilter}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="mentorship">Mentorship</TabsTrigger>
            <TabsTrigger value="teamup">TeamUp</TabsTrigger>
            <TabsTrigger value="community">Community</TabsTrigger>
            <TabsTrigger value="messages">Messages</TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={unreadOnly ? "default" : "outline"}
            onClick={() => setUnreadOnly((v) => !v)}
          >
            Unread ({unreadCount})
          </Button>
          {unreadCount > 0 && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={markingAll}
              onClick={handleMarkAll}
            >
              {markingAll ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <CheckCheckIcon data-icon="inline-start" />
              )}
              Mark All Read
            </Button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BellIcon />
            </EmptyMedia>
            <EmptyTitle>You&apos;re all caught up</EmptyTitle>
            <EmptyDescription>
              Notifications for mentorship requests, team approvals, replies, and DMs appear here.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-2.5">
          {filtered.map((n) => (
            <Card
              key={n.id}
              className={cn(
                "cursor-pointer transition-colors hover:bg-muted/40",
                !n.is_read && "border-primary/40 bg-primary/5"
              )}
              onClick={() => handleOpen(n)}
            >
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-medium wrap-break-word">{n.title}</span>
                    {!n.is_read && <Badge className="shrink-0 whitespace-nowrap">New</Badge>}
                  </div>
                  {n.body && (
                    <p className="text-xs text-muted-foreground wrap-break-word">{n.body}</p>
                  )}
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(n.created_at).toLocaleString("en-IN")}
                  </span>
                </div>
                <Badge variant="outline" className="shrink-0 whitespace-nowrap">
                  {n.type.replace(/_/g, " ")}
                </Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
