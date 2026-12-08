import { z } from "zod"

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters."),
})

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(80),
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
})

export const onboardingSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required.").max(80),
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters.")
    .max(32)
    .regex(/^[a-z0-9-]+$/, "Use only lowercase letters, numbers, and hyphens."),
  headline: z.string().trim().min(4, "Add a short headline.").max(120),
  degree_program: z.enum(["BE", "BTech", "MTech", "MCA", "MBA", "MSc", "PhD"]),
  department: z.string().trim().min(2, "Select your department."),
  academic_year: z.coerce.number().int().min(1).max(4),
  semester: z.coerce.number().int().min(1).max(8),
  has_skill_ids: z.array(z.string().uuid()).default([]),
  teach_skill_ids: z.array(z.string().uuid()).default([]),
  learn_skill_ids: z.array(z.string().uuid()).default([]),
  interest_ids: z.array(z.string().uuid()).min(1, "Pick at least one interest."),
  is_mentor: z.boolean().default(false),
  mentor_capacity: z.coerce.number().int().min(1).max(10).default(3),
  mentor_headline: z.string().trim().max(160).optional().default(""),
  availability_note: z.string().trim().max(120).optional().default(""),
  github_url: z.string().trim().optional().default(""),
  linkedin_url: z.string().trim().optional().default(""),
})

export type OnboardingInput = z.infer<typeof onboardingSchema>
