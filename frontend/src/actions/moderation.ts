"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"

import { createClient } from "@/lib/supabase/server"

const moderateSchema = z.object({
  report_id: z.string().uuid(),
  status: z.enum(["reviewing", "resolved", "dismissed"]),
  resolution_note: z.string().trim().max(500).optional().default(""),
  hide_target_content: z.boolean().default(false),
  suspend_reported_user: z.boolean().default(false),
})

export async function moderateReportAction(input: z.infer<typeof moderateSchema>) {
  const parsed = moderateSchema.safeParse(input)
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid moderation action." }
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { error: "Not authenticated." }

  const { data: modProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()

  if (!modProfile || !["moderator", "admin"].includes(modProfile.role)) {
    return { error: "Moderator access required." }
  }

  const { data: report } = await supabase
    .from("content_reports")
    .select("*")
    .eq("id", parsed.data.report_id)
    .maybeSingle()

  if (!report) return { error: "Report not found." }

  if (parsed.data.hide_target_content) {
    if (report.target_type === "post") {
      await supabase
        .from("community_posts")
        .update({ is_hidden: true })
        .eq("id", report.target_id)
    } else if (report.target_type === "comment") {
      await supabase
        .from("community_comments")
        .update({ is_hidden: true })
        .eq("id", report.target_id)
    } else if (report.target_type === "resource") {
      await supabase
        .from("learning_resources")
        .update({ is_hidden: true })
        .eq("id", report.target_id)
    } else if (report.target_type === "teammate_listing") {
      await supabase
        .from("teammate_listings")
        .update({ is_active: false })
        .eq("id", report.target_id)
    }
  }

  if (parsed.data.suspend_reported_user && report.reported_user_id) {
    await supabase
      .from("profiles")
      .update({ is_suspended: true, visibility: "hidden" })
      .eq("id", report.reported_user_id)
  }

  const { error } = await supabase
    .from("content_reports")
    .update({
      status: parsed.data.status,
      reviewed_by: user.id,
      resolution_note: parsed.data.resolution_note || null,
      resolved_at:
        parsed.data.status === "resolved" || parsed.data.status === "dismissed"
          ? new Date().toISOString()
          : null,
    })
    .eq("id", report.id)

  if (error) return { error: error.message }

  revalidatePath("/moderation")
  revalidatePath("/community")
  revalidatePath("/resources")
  return { success: true }
}
