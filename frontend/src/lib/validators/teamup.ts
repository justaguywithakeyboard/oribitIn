import { z } from "zod"

export const teamCategoryEnum = z.enum([
  "hackathon",
  "competitive_programming",
  "software_project",
  "hardware_project",
  "study_group",
  "open_source",
  "other",
])

export const openRoleSchema = z.object({
  role: z.string().trim().min(2).max(60),
  slots: z.coerce.number().int().min(1).max(10).default(1),
  filled: z.coerce.number().int().min(0).default(0),
  skills: z.array(z.string().trim().min(1)).default([]),
})

export const projectLinkSchema = z.object({
  label: z.string().trim().min(1).max(50),
  url: z.string().trim().url("Enter a valid URL (https://...)"),
})

export const createTeamSchema = z.object({
  title: z.string().trim().min(4, "Team title must be at least 4 characters.").max(100),
  description: z.string().trim().min(20, "Describe your project or goal (20+ chars).").max(2000),
  category: teamCategoryEnum,
  required_skills: z.array(z.string().trim().min(1)).min(1, "Add at least one required skill.").max(15),
  preferred_experience: z.string().trim().max(400).optional().default(""),
  open_roles: z.array(openRoleSchema).min(1, "Add at least one open position."),
  max_members: z.coerce.number().int().min(2).max(20).default(4),
  cross_department_open: z.boolean().default(true),
  event_deadline: z.string().optional().default(""),
  project_links: z.array(projectLinkSchema).max(6).default([]),
})

export const applyToTeamSchema = z.object({
  team_id: z.string().uuid(),
  desired_role: z.string().trim().max(80).optional().default(""),
  message: z
    .string()
    .trim()
    .min(15, "Write a short intro explaining how you can contribute (15+ chars).")
    .max(1000),
  relevant_links: z.array(z.string().trim()).max(4).default([]),
})

export const respondTeamApplicationSchema = z.object({
  request_id: z.string().uuid(),
  decision: z.enum(["accepted", "rejected"]),
})

export const teammateListingSchema = z.object({
  headline: z.string().trim().min(8, "Add a concise headline (8+ chars).").max(140),
  bio: z.string().trim().min(15, "Describe what kind of team you're looking for.").max(1000),
  preferred_categories: z.array(teamCategoryEnum).min(1, "Pick at least one category."),
  skills: z.array(z.string().trim().min(1)).min(1, "List at least one skill.").max(15),
  preferred_roles: z.array(z.string().trim().min(1)).max(6).default([]),
  availability: z.string().trim().max(120).optional().default(""),
  is_active: z.boolean().default(true),
})
