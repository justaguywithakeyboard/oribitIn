import { z } from "zod"

export const profileInfoSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required.").max(80),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(32)
    .regex(/^[a-z0-9-]+$/, "Use only lowercase letters, numbers, and hyphens."),
  headline: z.string().trim().max(120).optional().default(""),
  bio: z.string().trim().max(1000).optional().default(""),
  degree_program: z.enum(["BE", "BTech", "MTech", "MCA", "MBA", "MSc", "PhD"]),
  department: z.string().trim().min(2),
  academic_year: z.coerce.number().int().min(1).max(4),
  semester: z.coerce.number().int().min(1).max(8),
  is_mentor: z.boolean(),
  mentor_capacity: z.coerce.number().int().min(1).max(10),
  mentor_headline: z.string().trim().max(160).optional().default(""),
  availability_note: z.string().trim().max(120).optional().default(""),
  github_url: z.string().trim().max(200).optional().default(""),
  linkedin_url: z.string().trim().max(200).optional().default(""),
  portfolio_url: z.string().trim().max(200).optional().default(""),
})

export const projectSchema = z.object({
  title: z.string().trim().min(2, "Project title is required.").max(100),
  description: z.string().trim().min(8, "Describe what you built.").max(600),
  tech_stack: z.array(z.string().trim().min(1)).max(12).default([]),
  repo_url: z.string().trim().max(250).optional().default(""),
  demo_url: z.string().trim().max(250).optional().default(""),
})

export const achievementOrExpSchema = z.object({
  kind: z.enum(["achievement", "experience"]),
  title: z.string().trim().min(2, "Title is required.").max(100),
  subtitle: z.string().trim().max(100).optional().default(""),
  year: z.string().trim().max(30).optional().default(""),
})

export const reportSchema = z.object({
  target_type: z.enum([
    "profile",
    "post",
    "comment",
    "team",
    "teammate_listing",
    "resource",
    "message",
  ]),
  target_id: z.string().uuid(),
  reported_user_id: z.string().uuid().nullable().optional(),
  reason: z.string().trim().min(3, "Select a reason."),
  details: z.string().trim().max(800).optional().default(""),
})
