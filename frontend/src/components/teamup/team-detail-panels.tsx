"use client"

import * as React from "react"
import Link from "next/link"
import { CheckIcon, PlusIcon, SendIcon, Trash2Icon, XIcon } from "lucide-react"
import { toast } from "sonner"

import {
  addTeamLinkAction,
  applyToTeamAction,
  removeTeamLinkAction,
  removeTeamMemberAction,
  respondTeamApplicationAction,
  updateTeamStatusAction,
} from "@/actions/teamup"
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { getInitials } from "@/lib/utils"
import type { RecruitmentStatus } from "@/types/database"

const statusItems = [
  { value: "open", label: "Open (Recruiting)" },
  { value: "paused", label: "Paused" },
  { value: "filled", label: "Filled" },
  { value: "closed", label: "Closed" },
]

export function ApplyToTeamDialog({
  teamId,
  teamTitle,
  openRoles,
  disabled,
  disabledLabel,
}: {
  teamId: string
  teamTitle: string
  openRoles: string[]
  disabled?: boolean
  disabledLabel?: string
}) {
  const [open, setOpen] = React.useState(false)
  const [desiredRole, setDesiredRole] = React.useState(openRoles[0] ?? "")
  const [message, setMessage] = React.useState("")
  const [link, setLink] = React.useState("")
  const [pending, setPending] = React.useState(false)

  const roleItems = React.useMemo(
    () => [
      ...openRoles.map((r) => ({ value: r, label: r })),
      { value: "General Contributor", label: "General Contributor" },
    ],
    [openRoles]
  )

  async function handleApply(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    const res = await applyToTeamAction({
      team_id: teamId,
      desired_role: desiredRole,
      message,
      relevant_links: link.trim() ? [link.trim()] : [],
    })
    setPending(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success(`Join request sent to ${teamTitle}!`)
    setOpen(false)
    setMessage("")
    setLink("")
  }

  if (disabled) {
    return (
      <Button type="button" size="sm" variant="secondary" disabled>
        {disabledLabel ?? "Unavailable"}
      </Button>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <SendIcon data-icon="inline-start" />
        Request to Join Team
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Join {teamTitle}</DialogTitle>
          <DialogDescription>
            Introduce yourself and share what role or skills you can bring to the squad.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleApply} className="flex flex-col gap-4">
          <FieldGroup>
            <Field>
              <FieldLabel>Desired Role</FieldLabel>
              <Select
                items={roleItems}
                value={desiredRole || "General Contributor"}
                onValueChange={(v) => v && setDesiredRole(v)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {roleItems.map((i) => (
                      <SelectItem key={i.value} value={i.value}>
                        {i.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
            <Field>
              <FieldLabel htmlFor="join-msg">Introductory Message</FieldLabel>
              <Textarea
                id="join-msg"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share your skills, relevant projects, and availability..."
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="join-link">Relevant Link (GitHub / Portfolio, optional)</FieldLabel>
              <Input
                id="join-link"
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://github.com/..."
              />
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner data-icon="inline-start" />}
              Send Request
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export type PendingJoinRequest = {
  id: string
  desired_role: string | null
  message: string
  relevant_links: string[]
  applicant: {
    id: string
    username: string
    full_name: string
    avatar_url: string | null
    department: string
    academic_year: number
  }
}

export function TeamLeaderControls({
  teamId,
  currentStatus,
  pendingRequests,
  projectLinks,
  members,
}: {
  teamId: string
  currentStatus: RecruitmentStatus
  pendingRequests: PendingJoinRequest[]
  projectLinks: Array<{ label: string; url: string }>
  members: Array<{ id: string; profile_id: string; full_name: string; role_title: string; is_leader: boolean }>
}) {
  const [status, setStatus] = React.useState<RecruitmentStatus>(currentStatus)
  const [linkLabel, setLinkLabel] = React.useState("")
  const [linkUrl, setLinkUrl] = React.useState("")
  const [busyId, setBusyId] = React.useState<string | null>(null)

  async function handleStatusChange(next: string | null) {
    if (!next) return
    const val = next as RecruitmentStatus
    setStatus(val)
    const res = await updateTeamStatusAction(teamId, val)
    if (res.error) toast.error(res.error)
    else toast.success("Recruitment status updated.")
  }

  async function handleAddLink(e: React.FormEvent) {
    e.preventDefault()
    const res = await addTeamLinkAction(teamId, { label: linkLabel, url: linkUrl })
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success("Link added.")
    setLinkLabel("")
    setLinkUrl("")
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Team Leader Management</CardTitle>
        <CardDescription>
          Manage recruitment status, review join requests, and share project links.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
          <div>
            <p className="text-sm font-medium">Recruitment Status</p>
            <p className="text-xs text-muted-foreground">Control whether students can apply to join.</p>
          </div>
          <Select items={statusItems} value={status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {statusItems.map((i) => (
                  <SelectItem key={i.value} value={i.value}>
                    {i.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">
            Pending Join Requests ({pendingRequests.length})
          </h3>
          {pendingRequests.length === 0 ? (
            <p className="text-xs text-muted-foreground">No pending applications right now.</p>
          ) : (
            <div className="flex flex-col gap-3">
              {pendingRequests.map((req) => (
                <Card key={req.id}>
                  <CardHeader className="flex flex-row items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="size-9">
                        <AvatarImage src={req.applicant.avatar_url ?? undefined} alt={req.applicant.full_name} />
                        <AvatarFallback>{getInitials(req.applicant.full_name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle className="text-sm">
                          <Link href={`/u/${req.applicant.username}`} className="hover:underline">
                            {req.applicant.full_name}
                          </Link>
                        </CardTitle>
                        <CardDescription>
                          {req.applicant.department} · Year {req.applicant.academic_year}
                        </CardDescription>
                      </div>
                    </div>
                    {req.desired_role && <Badge variant="outline">{req.desired_role}</Badge>}
                  </CardHeader>
                  <CardContent className="text-sm text-muted-foreground">{req.message}</CardContent>
                  <CardFooter className="flex gap-2">
                    <Button
                      size="xs"
                      disabled={busyId === req.id}
                      onClick={async () => {
                        setBusyId(req.id)
                        const res = await respondTeamApplicationAction({
                          request_id: req.id,
                          decision: "accepted",
                        })
                        setBusyId(null)
                        if (res.error) toast.error(res.error)
                        else toast.success(`${req.applicant.full_name} added to team & team chat!`)
                      }}
                    >
                      {busyId === req.id ? (
                        <Spinner data-icon="inline-start" />
                      ) : (
                        <CheckIcon data-icon="inline-start" />
                      )}
                      Accept
                    </Button>
                    <Button
                      size="xs"
                      variant="outline"
                      disabled={busyId === req.id}
                      onClick={async () => {
                        setBusyId(req.id)
                        const res = await respondTeamApplicationAction({
                          request_id: req.id,
                          decision: "rejected",
                        })
                        setBusyId(null)
                        if (res.error) toast.error(res.error)
                        else toast.success("Request declined.")
                      }}
                    >
                      <XIcon data-icon="inline-start" />
                      Decline
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-semibold">Project &amp; Competition Links</h3>
          {projectLinks.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {projectLinks.map((lnk, idx) => (
                <div key={`${lnk.url}-${idx}`} className="flex items-center gap-1 rounded-md border px-2 py-1 text-xs">
                  <a href={lnk.url} target="_blank" rel="noreferrer" className="underline">
                    {lnk.label}
                  </a>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    aria-label={`Remove ${lnk.label}`}
                    onClick={() => removeTeamLinkAction(teamId, idx)}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <form onSubmit={handleAddLink} className="grid gap-2 sm:grid-cols-12">
            <Input
              className="sm:col-span-4"
              placeholder="Label (e.g. GitHub)"
              value={linkLabel}
              onChange={(e) => setLinkLabel(e.target.value)}
              required
            />
            <Input
              className="sm:col-span-6"
              type="url"
              placeholder="https://..."
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              required
            />
            <Button type="submit" size="sm" variant="outline" className="sm:col-span-2">
              <PlusIcon data-icon="inline-start" />
              Add
            </Button>
          </form>
        </div>

        {members.filter((m) => !m.is_leader).length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">Manage Members</h3>
            {members
              .filter((m) => !m.is_leader)
              .map((m) => (
                <div key={m.id} className="flex items-center justify-between rounded-lg border p-2 text-sm">
                  <span>
                    {m.full_name} <span className="text-xs text-muted-foreground">({m.role_title})</span>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    onClick={async () => {
                      const res = await removeTeamMemberAction(teamId, m.profile_id)
                      if (res.error) toast.error(res.error)
                      else toast.success("Member removed.")
                    }}
                  >
                    Remove
                  </Button>
                </div>
              ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
