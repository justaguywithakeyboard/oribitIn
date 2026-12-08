"use client"

import * as React from "react"
import { CameraIcon } from "lucide-react"
import { toast } from "sonner"

import { updateAvatarUrlAction } from "@/actions/profile"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { createClient } from "@/lib/supabase/client"
import { getInitials } from "@/lib/utils"

export function AvatarUpload({
  userId,
  fullName,
  avatarUrl,
}: {
  userId: string
  fullName: string
  avatarUrl: string | null
}) {
  const [currentUrl, setCurrentUrl] = React.useState(avatarUrl)
  const [uploading, setUploading] = React.useState(false)
  const inputRef = React.useRef<HTMLInputElement>(null)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file (PNG, JPG, WebP).")
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Avatar image must be under 2 MB.")
      return
    }

    setUploading(true)
    try {
      const supabase = createClient()
      const ext = file.name.split(".").pop()?.toLowerCase() || "png"
      const safeExt = ext.replace(/[^a-z0-9]/g, "") || "png"
      const path = `${userId}/avatar-${Date.now()}.${safeExt}`

      const { error: uploadErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, { upsert: true })

      if (uploadErr) {
        toast.error(uploadErr.message)
        return
      }

      const { data: pub } = supabase.storage.from("avatars").getPublicUrl(path)
      const res = await updateAvatarUrlAction(pub.publicUrl)
      if (res.error) {
        toast.error(res.error)
        return
      }

      setCurrentUrl(pub.publicUrl)
      toast.success("Profile photo updated!")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.")
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="flex items-center gap-4">
      <Avatar className="size-16">
        <AvatarImage src={currentUrl ?? undefined} alt={fullName} />
        <AvatarFallback>{getInitials(fullName)}</AvatarFallback>
      </Avatar>

      <div className="flex flex-col gap-1.5">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={handleFileChange}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
        >
          {uploading ? <Spinner data-icon="inline-start" /> : <CameraIcon data-icon="inline-start" />}
          {uploading ? "Uploading..." : "Change Photo"}
        </Button>
        <p className="text-xs text-muted-foreground">PNG, JPG, or WebP up to 2 MB.</p>
      </div>
    </div>
  )
}
