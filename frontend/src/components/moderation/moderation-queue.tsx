"use client"

import * as React from "react"
import { ShieldCheckIcon } from "lucide-react"
import { toast } from "sonner"

import { moderateReportAction } from "@/actions/moderation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Spinner } from "@/components/ui/spinner"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import type { Database } from "@/types/database"

type ReportRow = Database["public"]["Tables"]["content_reports"]["Row"]

export type EnrichedReport = ReportRow & {
  reporter_name: string
  reported_user_name: string | null
}

export function ModerationQueue({ reports }: { reports: EnrichedReport[] }) {
  const [selected, setSelected] = React.useState<EnrichedReport | null>(null)
  const [note, setNote] = React.useState("")
  const [hideContent, setHideContent] = React.useState(false)
  const [suspendUser, setSuspendUser] = React.useState(false)
  const [pending, setPending] = React.useState(false)

  function openReport(report: EnrichedReport) {
    setSelected(report)
    setNote(report.resolution_note ?? "")
    setHideContent(false)
    setSuspendUser(false)
  }

  async function handleAction(status: "reviewing" | "resolved" | "dismissed") {
    if (!selected) return
    setPending(true)
    const res = await moderateReportAction({
      report_id: selected.id,
      status,
      resolution_note: note,
      hide_target_content: hideContent,
      suspend_reported_user: suspendUser,
    })
    setPending(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success(`Report marked as ${status}.`)
    setSelected(null)
  }

  if (reports.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldCheckIcon />
          </EmptyMedia>
          <EmptyTitle>Moderation queue is clear</EmptyTitle>
          <EmptyDescription>
            No reported content or user safety issues to review right now.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <>
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Target</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Reporter</TableHead>
              <TableHead>Reported User</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports.map((rep) => (
              <TableRow key={rep.id}>
                <TableCell className="font-medium">
                  {rep.target_type.replace(/_/g, " ")}
                </TableCell>
                <TableCell>{rep.reason}</TableCell>
                <TableCell>{rep.reporter_name}</TableCell>
                <TableCell>{rep.reported_user_name ?? "—"}</TableCell>
                <TableCell>
                  <Badge variant={rep.status === "open" ? "destructive" : "secondary"}>
                    {rep.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button size="xs" variant="outline" onClick={() => openReport(rep)}>
                    Review
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <Sheet open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Review Report</SheetTitle>
            <SheetDescription>
              {selected?.target_type.replace(/_/g, " ")} · Reported for {selected?.reason}
            </SheetDescription>
          </SheetHeader>

          {selected && (
            <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-4">
              <div className="flex flex-col gap-1.5 rounded-lg border bg-muted/40 p-3 text-sm">
                <p>
                  <strong>Reporter:</strong> {selected.reporter_name}
                </p>
                {selected.reported_user_name && (
                  <p>
                    <strong>Reported User:</strong> {selected.reported_user_name}
                  </p>
                )}
                {selected.details && (
                  <p className="pt-1 text-muted-foreground">{selected.details}</p>
                )}
              </div>

              <FieldGroup>
                <Field orientation="horizontal" className="justify-between rounded-lg border p-3">
                  <FieldLabel htmlFor="mod-hide">Hide reported content</FieldLabel>
                  <Switch id="mod-hide" checked={hideContent} onCheckedChange={setHideContent} />
                </Field>

                {selected.reported_user_id && (
                  <Field orientation="horizontal" className="justify-between rounded-lg border p-3">
                    <FieldLabel htmlFor="mod-suspend">Suspend reported user</FieldLabel>
                    <Switch
                      id="mod-suspend"
                      checked={suspendUser}
                      onCheckedChange={setSuspendUser}
                    />
                  </Field>
                )}

                <Field>
                  <FieldLabel htmlFor="mod-note">Resolution Note</FieldLabel>
                  <Textarea
                    id="mod-note"
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Document decision for audit trail..."
                  />
                </Field>
              </FieldGroup>
            </div>
          )}

          <SheetFooter className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={() => handleAction("dismissed")}
            >
              Dismiss
            </Button>
            <Button type="button" disabled={pending} onClick={() => handleAction("resolved")}>
              {pending && <Spinner data-icon="inline-start" />}
              Resolve Report
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  )
}
