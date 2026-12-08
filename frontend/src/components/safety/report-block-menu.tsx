"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { BanIcon, FlagIcon, MoreVerticalIcon } from "lucide-react"
import { toast } from "sonner"

import { blockUserAction, submitReportAction } from "@/actions/profile"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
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
import type { ReportTargetType } from "@/types/database"

const REPORT_REASONS = [
  { value: "Spam or scam", label: "Spam or scam" },
  { value: "Harassment or disrespect", label: "Harassment or disrespect" },
  { value: "Inappropriate content", label: "Inappropriate content" },
  { value: "Fake or misleading profile", label: "Fake or misleading info" },
  { value: "Other", label: "Other" },
]

export function ReportBlockMenu({
  targetType,
  targetId,
  targetUserId,
  targetLabel,
  allowBlock = true,
}: {
  targetType: ReportTargetType
  targetId: string
  targetUserId?: string | null
  targetLabel: string
  allowBlock?: boolean
}) {
  const router = useRouter()
  const [reportOpen, setReportOpen] = React.useState(false)
  const [blockOpen, setBlockOpen] = React.useState(false)
  const [reason, setReason] = React.useState(REPORT_REASONS[0].value)
  const [details, setDetails] = React.useState("")
  const [pending, setPending] = React.useState(false)

  async function handleSubmitReport(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    const res = await submitReportAction({
      target_type: targetType,
      target_id: targetId,
      reported_user_id: targetUserId ?? null,
      reason,
      details,
    })
    setPending(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success("Report submitted for moderator review.")
    setReportOpen(false)
    setDetails("")
  }

  async function handleBlock() {
    if (!targetUserId) return
    setPending(true)
    const res = await blockUserAction(targetUserId)
    setPending(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success(`Blocked ${targetLabel}.`)
    setBlockOpen(false)
    router.push("/discover")
    router.refresh()
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" aria-label="Safety options" />}
        >
          <MoreVerticalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={() => setReportOpen(true)}>
              <FlagIcon />
              Report {targetType.replace(/_/g, " ")}
            </DropdownMenuItem>
            {allowBlock && targetUserId && (
              <DropdownMenuItem variant="destructive" onClick={() => setBlockOpen(true)}>
                <BanIcon />
                Block {targetLabel}
              </DropdownMenuItem>
            )}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Report {targetLabel}</DialogTitle>
            <DialogDescription>
              Help keep Orbitin respectful for PESCE students. Moderators review all reports.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitReport} className="flex flex-col gap-4">
            <FieldGroup>
              <Field>
                <FieldLabel>Reason</FieldLabel>
                <Select
                  items={REPORT_REASONS}
                  value={reason}
                  onValueChange={(v) => v && setReason(v)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {REPORT_REASONS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>
                          {r.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="report-details">Additional context (optional)</FieldLabel>
                <Textarea
                  id="report-details"
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Share any context that helps moderators review this..."
                />
              </Field>
            </FieldGroup>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setReportOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={pending}>
                {pending && <Spinner data-icon="inline-start" />}
                Submit Report
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={blockOpen} onOpenChange={setBlockOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Block {targetLabel}?</AlertDialogTitle>
            <AlertDialogDescription>
              Blocking hides you from each other in discovery and recommendations, and prevents new
              direct messages, mentorship requests, or team join requests.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={handleBlock} disabled={pending}>
              {pending && <Spinner data-icon="inline-start" />}
              Block User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
