"use client"

import * as React from "react"
import Link from "next/link"
import { CheckIcon, GraduationCapIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import {
  cancelMentorshipRequestAction,
  endMentorshipConnectionAction,
  respondMentorshipRequestAction,
} from "@/actions/mentorship"
import { MessageUserButton } from "@/components/profiles/message-user-button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { getInitials } from "@/lib/utils"

export type RequestItem = {
  id: string
  message: string
  topics: string[]
  status: "pending" | "accepted" | "rejected" | "cancelled"
  response_note: string | null
  created_at: string
  otherUser: {
    id: string
    username: string
    full_name: string
    avatar_url: string | null
    department: string
    academic_year: number
  }
}

export type ConnectionItem = {
  id: string
  role: "mentor" | "mentee"
  focus_areas: string[]
  status: "active" | "ended"
  started_at: string
  ended_at: string | null
  otherUser: {
    id: string
    username: string
    full_name: string
    avatar_url: string | null
    department: string
    academic_year: number
  }
}

export function MentorshipRequestsPanel({
  received,
  sent,
}: {
  received: RequestItem[]
  sent: RequestItem[]
}) {
  const [busyId, setBusyId] = React.useState<string | null>(null)
  const [notes, setNotes] = React.useState<Record<string, string>>({})

  async function handleRespond(requestId: string, decision: "accepted" | "rejected") {
    setBusyId(requestId)
    const res = await respondMentorshipRequestAction({
      request_id: requestId,
      decision,
      response_note: notes[requestId] ?? "",
    })
    setBusyId(null)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success(decision === "accepted" ? "Mentorship accepted!" : "Request declined.")
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Received Requests ({received.length})</h2>
        {received.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <GraduationCapIcon />
              </EmptyMedia>
              <EmptyTitle>No received requests</EmptyTitle>
              <EmptyDescription>
                Enable &ldquo;Available to Mentor Others&rdquo; in your profile to receive requests.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          received.map((req) => (
            <Card key={req.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar className="size-10">
                    <AvatarImage src={req.otherUser.avatar_url ?? undefined} alt={req.otherUser.full_name} />
                    <AvatarFallback>{getInitials(req.otherUser.full_name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-base">
                      <Link href={`/u/${req.otherUser.username}`} className="hover:underline">
                        {req.otherUser.full_name}
                      </Link>
                    </CardTitle>
                    <CardDescription>
                      {req.otherUser.department} · Year {req.otherUser.academic_year}
                    </CardDescription>
                  </div>
                </div>
                <Badge variant={req.status === "pending" ? "default" : "secondary"}>
                  {req.status}
                </Badge>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <p className="text-sm">{req.message}</p>
                {req.topics.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {req.topics.map((t) => (
                      <Badge key={t} variant="outline">
                        {t}
                      </Badge>
                    ))}
                  </div>
                )}
                {req.status === "pending" && (
                  <Input
                    placeholder="Optional response note..."
                    value={notes[req.id] ?? ""}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [req.id]: e.target.value }))}
                  />
                )}
              </CardContent>
              {req.status === "pending" && (
                <CardFooter className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={busyId === req.id}
                    onClick={() => handleRespond(req.id, "accepted")}
                  >
                    {busyId === req.id ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <CheckIcon data-icon="inline-start" />
                    )}
                    Accept
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyId === req.id}
                    onClick={() => handleRespond(req.id, "rejected")}
                  >
                    <XIcon data-icon="inline-start" />
                    Decline
                  </Button>
                </CardFooter>
              )}
            </Card>
          ))
        )}
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Sent Requests ({sent.length})</h2>
        {sent.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <GraduationCapIcon />
              </EmptyMedia>
              <EmptyTitle>No sent requests</EmptyTitle>
              <EmptyDescription>
                Browse mentors in the Find Mentors tab and reach out when ready.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          sent.map((req) => (
            <Card key={req.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar className="size-10">
                    <AvatarImage src={req.otherUser.avatar_url ?? undefined} alt={req.otherUser.full_name} />
                    <AvatarFallback>{getInitials(req.otherUser.full_name)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <CardTitle className="text-base">
                      <Link href={`/u/${req.otherUser.username}`} className="hover:underline">
                        {req.otherUser.full_name}
                      </Link>
                    </CardTitle>
                    <CardDescription>
                      {req.otherUser.department} · Year {req.otherUser.academic_year}
                    </CardDescription>
                  </div>
                </div>
                <Badge variant={req.status === "pending" ? "default" : "secondary"}>
                  {req.status}
                </Badge>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <p className="text-sm text-muted-foreground">{req.message}</p>
                {req.response_note && (
                  <p className="rounded-md bg-muted p-2 text-xs">
                    <strong>Mentor note:</strong> {req.response_note}
                  </p>
                )}
              </CardContent>
              {req.status === "pending" && (
                <CardFooter>
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={busyId === req.id}
                    onClick={async () => {
                      setBusyId(req.id)
                      const res = await cancelMentorshipRequestAction(req.id)
                      setBusyId(null)
                      if (res.error) toast.error(res.error)
                      else toast.success("Request cancelled.")
                    }}
                  >
                    Cancel Request
                  </Button>
                </CardFooter>
              )}
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export function MentorshipConnectionsPanel({
  connections,
}: {
  connections: ConnectionItem[]
}) {
  const [endingId, setEndingId] = React.useState<string | null>(null)
  const [reason, setReason] = React.useState("")

  const active = connections.filter((c) => c.status === "active")
  const past = connections.filter((c) => c.status === "ended")

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Active Mentorships ({active.length})</h2>
        {active.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <GraduationCapIcon />
              </EmptyMedia>
              <EmptyTitle>No active mentorship connections</EmptyTitle>
              <EmptyDescription>
                Accepted mentorship requests appear here with direct messaging.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {active.map((conn) => (
              <Card key={conn.id}>
                <CardHeader className="flex flex-row items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-11">
                      <AvatarImage src={conn.otherUser.avatar_url ?? undefined} alt={conn.otherUser.full_name} />
                      <AvatarFallback>{getInitials(conn.otherUser.full_name)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <CardTitle className="text-base">
                        <Link href={`/u/${conn.otherUser.username}`} className="hover:underline">
                          {conn.otherUser.full_name}
                        </Link>
                      </CardTitle>
                      <CardDescription>
                        {conn.role === "mentor" ? "Your Mentee" : "Your Mentor"} ·{" "}
                        {conn.otherUser.department} Year {conn.otherUser.academic_year}
                      </CardDescription>
                    </div>
                  </div>
                  <Badge>Active</Badge>
                </CardHeader>
                {conn.focus_areas.length > 0 && (
                  <CardContent className="flex flex-wrap gap-1.5">
                    {conn.focus_areas.map((area) => (
                      <Badge key={area} variant="outline">
                        {area}
                      </Badge>
                    ))}
                  </CardContent>
                )}
                <CardFooter className="flex flex-wrap justify-between gap-2">
                  <MessageUserButton targetUserId={conn.otherUser.id} />
                  <AlertDialog>
                    <AlertDialogTrigger render={<Button variant="outline" size="sm" />}>
                      End Mentorship
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>End mentorship with {conn.otherUser.full_name}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Either participant can end a mentorship connection anytime. This frees up
                          mentorship capacity.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <Input
                        placeholder="Optional closing note..."
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                      />
                      <AlertDialogFooter>
                        <AlertDialogCancel>Keep Active</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          disabled={endingId === conn.id}
                          onClick={async () => {
                            setEndingId(conn.id)
                            const res = await endMentorshipConnectionAction({
                              connection_id: conn.id,
                              end_reason: reason,
                            })
                            setEndingId(null)
                            setReason("")
                            if (res.error) toast.error(res.error)
                            else toast.success("Mentorship connection ended.")
                          }}
                        >
                          {endingId === conn.id && <Spinner data-icon="inline-start" />}
                          End Connection
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>

      {past.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-medium text-muted-foreground">
            Past Connections ({past.length})
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            {past.map((conn) => (
              <Card key={conn.id}>
                <CardHeader className="flex flex-row items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm">{conn.otherUser.full_name}</CardTitle>
                    <CardDescription>
                      {conn.role === "mentor" ? "Mentee" : "Mentor"} · {conn.otherUser.department}
                    </CardDescription>
                  </div>
                  <Badge variant="secondary">Ended</Badge>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
