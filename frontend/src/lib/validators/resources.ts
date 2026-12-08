import { z } from "zod"

export const resourceTypeEnum = z.enum([
  "tutorial",
  "course",
  "documentation",
  "notes",
  "roadmap",
  "interview_experience",
  "project_idea",
  "reference",
])

export const createResourceSchema = z.object({
  title: z.string().trim().min(5, "Title must be at least 5 characters.").max(140),
  description: z.string().trim().min(15, "Provide a concise description (15+ chars).").max(800),
  resource_type: resourceTypeEnum,
  category: z.string().trim().min(2, "Specify a topic category.").max(60),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).default([]),
  external_url: z.string().trim().optional().default(""),
  attachment_path: z.string().trim().optional().default(""),
  content_markdown: z.string().trim().max(12000).optional().default(""),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("beginner"),
  department_relevance: z.array(z.string().trim()).default([]),
})
