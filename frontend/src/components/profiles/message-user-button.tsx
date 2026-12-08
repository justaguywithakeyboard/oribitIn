"use client"

import * as React from "react"
import { MessageSquareIcon } from "lucide-react"
import { toast } from "sonner"

import { startDirectChatAction } from "@/actions/profile"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function MessageUserButton({
  targetUserId,
  variant = "default",
  size = "sm",
  label = "Message",
}: {
  targetUserId: string
  variant?: "default" | "outline" | "secondary" | "ghost"
  size?: "default" | "sm" | "xs"
  label?: string
}) {
  const [pending, setPending] = React.useState(false)

  async function handleClick() {
    setPending(true)
    const res = await startDirectChatAction(targetUserId)
    if (res?.error) {
      toast.error(res.error)
      setPending(false)
    }
  }

  return (
    <Button type="button" variant={variant} size={size} disabled={pending} onClick={handleClick}>
      {pending ? <Spinner data-icon="inline-start" /> : <MessageSquareIcon data-icon="inline-start" />}
      {label}
    </Button>
  )
}
