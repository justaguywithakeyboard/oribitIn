"use client"

import * as React from "react"
import { DownloadIcon } from "lucide-react"
import { toast } from "sonner"

import { getSignedResourceUrlAction } from "@/actions/resources"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function DownloadAttachmentButton({ attachmentPath }: { attachmentPath: string }) {
  const [pending, setPending] = React.useState(false)

  async function handleDownload() {
    setPending(true)
    const res = await getSignedResourceUrlAction(attachmentPath)
    setPending(false)
    if (res.error || !res.signedUrl) {
      toast.error(res.error ?? "Could not open attachment.")
      return
    }
    window.open(res.signedUrl, "_blank", "noopener,noreferrer")
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={handleDownload} disabled={pending}>
      {pending ? <Spinner data-icon="inline-start" /> : <DownloadIcon data-icon="inline-start" />}
      Download Attached Study Material
    </Button>
  )
}
