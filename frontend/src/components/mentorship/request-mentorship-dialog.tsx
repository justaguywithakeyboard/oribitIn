"use client"

import * as React from "react"
import { CheckIcon, SendIcon } from "lucide-react"
import { toast } from "sonner"

import { sendMentorshipRequestAction } from "@/actions/mentorship"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import type { MatchProfile } from "@/lib/matching/types"

export function RequestMentorshipDialog({
  mentor,
  defaultOpen = false,
  disabled = false,
  disabledLabel,
}: {
  mentor: MatchProfile
  defaultOpen?: boolean
  disabled?: boolean
  disabledLabel?: string
}) {
  const [open, setOpen] = React.useState(defaultOpen)
  const [message, setMessage] = React.useState("")
  const [selectedTopics, setSelectedTopics] = React.useState<string[]>([])
  const [pending, setPending] = React.useState(false)

  const teachOptions = mentor.skills
    .filter((s) => s.intent === "teach" || s.intent === "has")
    .map((s) => s.name)
    .slice(0, 8)

  function toggleTopic(topic: string) {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setPending(true)
    const res = await sendMentorshipRequestAction({
      mentor_id: mentor.id,
      message,
      topics: selectedTopics,
    })
    setPending(false)
    if (res.error) {
      toast.error(res.error)
      return
    }
    toast.success(`Mentorship request sent to ${mentor.full_name}!`)
    setOpen(false)
    setMessage("")
    setSelectedTopics([])
  }

  if (disabled) {
    return (
      <Button type="button" size="sm" variant="secondary" disabled>
        {disabledLabel ?? "Requested"}
      </Button>
    )
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <SendIcon data-icon="inline-start" />
        Request Mentorship
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Request Mentorship from {mentor.full_name}</DialogTitle>
          <DialogDescription>
            {mentor.mentor_headline ||
              `${mentor.department} · Year ${mentor.academic_year}. Share what you want guidance on.`}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FieldGroup>
            {teachOptions.length > 0 && (
              <Field>
                <FieldLabel>Topics you&apos;d like help with (optional)</FieldLabel>
                <div className="flex flex-wrap gap-1.5">
                  {teachOptions.map((topic) => {
                    const active = selectedTopics.includes(topic)
                    return (
                      <Button
                        key={topic}
                        type="button"
                        size="xs"
                        variant={active ? "default" : "outline"}
                        onClick={() => toggleTopic(topic)}
                      >
                        {active && <CheckIcon data-icon="inline-start" />}
                        {topic}
                      </Button>
                    )
                  })}
                </div>
              </Field>
            )}

            <Field>
              <FieldLabel htmlFor={`mr-msg-${mentor.id}`}>Your message</FieldLabel>
              <Textarea
                id={`mr-msg-${mentor.id}`}
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Introduce yourself, mention your current level, and what guidance you're hoping for..."
                required
              />
              <FieldDescription>At least 15 characters.</FieldDescription>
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
