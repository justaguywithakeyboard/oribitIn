import { z } from "zod"

export const sendMentorshipRequestSchema = z.object({
  mentor_id: z.string().uuid("Invalid mentor selection."),
  message: z
    .string()
    .trim()
    .min(15, "Please explain what guidance you are looking for (at least 15 characters).")
    .max(1000),
  topics: z.array(z.string().trim().min(1)).max(6).default([]),
})

export const respondMentorshipRequestSchema = z.object({
  request_id: z.string().uuid(),
  decision: z.enum(["accepted", "rejected"]),
  response_note: z.string().trim().max(500).optional().default(""),
})

export const endMentorshipSchema = z.object({
  connection_id: z.string().uuid(),
  end_reason: z.string().trim().max(400).optional().default(""),
})
