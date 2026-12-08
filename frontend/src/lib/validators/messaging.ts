import { z } from "zod"

export const chatAttachmentSchema = z.object({
  path: z.string().min(1),
  name: z.string().min(1).max(160),
  size: z.number().int().nonnegative(),
  mimeType: z.string().min(1).max(120),
})

export const sendMessageSchema = z.object({
  conversation_id: z.string().uuid(),
  body: z.string().trim().max(4000),
  attachments: z.array(chatAttachmentSchema).max(4).default([]),
}).refine((val) => val.body.length > 0 || val.attachments.length > 0, {
  message: "Message cannot be empty.",
})
