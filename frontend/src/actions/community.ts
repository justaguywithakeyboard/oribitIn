"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"
import { createCommentSchema, createPostSchema } from "@/lib/validators/community"

export async function createPostAction(input: z.infer<typeof createPostSchema>) {
  const parsed = createPostSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid post data." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const normalizedTags = Array.from(
    new Set(
      parsed.data.tags
        .map((t) => t.trim().toLowerCase().replace(/\s+/g, "-"))
        .filter(Boolean)
    )
  )

  const { data: created, error } = await supabase
    .from("community_posts")
    .insert({
      author_id: user.id,
      title: parsed.data.title,
      body: parsed.data.body,
      category: parsed.data.category,
      tags: normalizedTags,
      is_anonymous: parsed.data.is_anonymous,
    })
    .select("id")
    .single()

  if (error || !created) {
    return { error: error?.message ?? "Could not publish post." }
  }

  revalidatePath("/community")
  revalidatePath("/dashboard")
  redirect(`/community/${created.id}`)
}

export async function deletePostAction(postId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("community_posts")
    .delete()
    .eq("id", postId)
    .eq("author_id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/community")
  redirect("/community")
}

export async function createCommentAction(input: z.infer<typeof createCommentSchema>) {
  const parsed = createCommentSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid reply." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase.from("community_comments").insert({
    post_id: parsed.data.post_id,
    author_id: user.id,
    parent_comment_id: parsed.data.parent_comment_id ?? null,
    body: parsed.data.body,
    is_anonymous: parsed.data.is_anonymous,
  })

  if (error) return { error: error.message }

  revalidatePath(`/community/${parsed.data.post_id}`)
  revalidatePath("/community")
  return { success: true }
}

export async function deleteCommentAction(commentId: string, postId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { error } = await supabase
    .from("community_comments")
    .delete()
    .eq("id", commentId)
    .eq("author_id", user.id)

  if (error) return { error: error.message }
  revalidatePath(`/community/${postId}`)
  return { success: true }
}

export async function toggleVoteAction(
  targetType: "post" | "comment",
  targetId: string,
  postIdForRevalidate: string
) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data: existing } = await supabase
    .from("community_votes")
    .select("target_id")
    .eq("profile_id", user.id)
    .eq("target_type", targetType)
    .eq("target_id", targetId)
    .maybeSingle()

  if (existing) {
    const { error } = await supabase
      .from("community_votes")
      .delete()
      .eq("profile_id", user.id)
      .eq("target_type", targetType)
      .eq("target_id", targetId)
    if (error) return { error: error.message }
  } else {
    const { error } = await supabase.from("community_votes").insert({
      profile_id: user.id,
      target_type: targetType,
      target_id: targetId,
      value: 1,
    })
    if (error) return { error: error.message }
  }

  revalidatePath(`/community/${postIdForRevalidate}`)
  revalidatePath("/community")
  return { success: true }
}
