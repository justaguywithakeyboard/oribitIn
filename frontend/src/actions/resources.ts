"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"
import { createResourceSchema } from "@/lib/validators/resources"

export async function createResourceAction(input: z.infer<typeof createResourceSchema>) {
  const parsed = createResourceSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid resource details." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const d = parsed.data
  if (!d.external_url && !d.attachment_path && !d.content_markdown) {
    return { error: "Provide an external link, study notes/roadmap content, or a file attachment." }
  }

  const normalizedTags = Array.from(
    new Set(d.tags.map((t) => t.trim().toLowerCase().replace(/\s+/g, "-")).filter(Boolean))
  )

  const { data: created, error } = await supabase
    .from("learning_resources")
    .insert({
      author_id: user.id,
      title: d.title,
      description: d.description,
      resource_type: d.resource_type,
      category: d.category,
      tags: normalizedTags,
      external_url: d.external_url || null,
      attachment_path: d.attachment_path || null,
      content_markdown: d.content_markdown || null,
      difficulty: d.difficulty,
      department_relevance: d.department_relevance,
    })
    .select("id")
    .single()

  if (error || !created) {
    return { error: error?.message ?? "Could not publish resource." }
  }

  revalidatePath("/resources")
  revalidatePath("/dashboard")
  redirect(`/resources/${created.id}`)
}

export async function deleteResourceAction(resourceId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("learning_resources")
    .delete()
    .eq("id", resourceId)
    .eq("author_id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/resources")
  redirect("/resources")
}

export async function toggleResourceBookmarkAction(resourceId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data: existing } = await supabase
    .from("resource_bookmarks")
    .select("resource_id")
    .eq("profile_id", user.id)
    .eq("resource_id", resourceId)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from("resource_bookmarks")
      .delete()
      .eq("profile_id", user.id)
      .eq("resource_id", resourceId)
    if (error) return { error: error.message }
  } else {
    const { error } = await supabase.from("resource_bookmarks").insert({
      profile_id: user.id,
      resource_id: resourceId,
    })
    if (error) return { error: error.message }
  }

  revalidatePath(`/resources/${resourceId}`)
  revalidatePath("/resources")
  return { success: true }
}

export async function getSignedResourceUrlAction(attachmentPath: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data, error } = await supabase.storage
    .from("resource-files")
    .createSignedUrl(attachmentPath, 120)

  if (error || !data?.signedUrl) {
    return { error: error?.message ?? "Could not generate download link." }
  }

  return { signedUrl: data.signedUrl }
}
