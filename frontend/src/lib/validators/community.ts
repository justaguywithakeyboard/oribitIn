import { z } from "zod"

export const postCategoryEnum = z.enum([
  "programming",
  "academics",
  "placements",
  "internships",
  "hackathons",
  "career_guidance",
  "open_source",
  "general",
])

export const createPostSchema = z.object({
  title: z.string().trim().min(6, "Title must be at least 6 characters.").max(160),
  body: z.string().trim().min(15, "Provide enough detail (at least 15 characters).").max(5000),
  category: postCategoryEnum,
  tags: z.array(z.string().trim().min(1).max(32)).max(6).default([]),
  is_anonymous: z.boolean().default(false),
})

export const createCommentSchema = z.object({
  post_id: z.string().uuid(),
  parent_comment_id: z.string().uuid().nullable().optional(),
  body: z.string().trim().min(2, "Reply cannot be empty.").max(3000),
  is_anonymous: z.boolean().default(false),
})
