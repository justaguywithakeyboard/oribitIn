import { describe, expect, it } from "vitest"

import { createCommentSchema, createPostSchema } from "@/lib/validators/community"
import { sendMentorshipRequestSchema } from "@/lib/validators/mentorship"
import { createTeamSchema } from "@/lib/validators/teamup"

describe("Domain Zod validators", () => {
  it("supports anonymous posting and anonymous answering in community schemas", () => {
    const post = createPostSchema.safeParse({
      title: "How do I start preparing for GATE & placements together?",
      body: "Looking for advice from 4th year PESCE seniors on balancing both.",
      category: "career_guidance",
      tags: ["gate", "placements"],
      is_anonymous: true,
    })
    expect(post.success).toBe(true)

    const comment = createCommentSchema.safeParse({
      post_id: "10000000-0000-4000-8000-000000000001",
      body: "Focus on core OS/DBMS/CN subjects—they help both!",
      is_anonymous: true,
    })
    expect(comment.success).toBe(true)
  })

  it("enforces meaningful mentorship intro messages", () => {
    const shortMsg = sendMentorshipRequestSchema.safeParse({
      mentor_id: "10000000-0000-4000-8000-000000000001",
      message: "hi",
      topics: ["DSA"],
    })
    expect(shortMsg.success).toBe(false)
  })

  it("validates TeamUp creation payload", () => {
    const team = createTeamSchema.safeParse({
      title: "PESCE Robotics Squad",
      description: "Building an autonomous campus delivery bot with ROS 2 and ESP32.",
      category: "hardware_project",
      required_skills: ["Python", "ROS 2 & Robotics"],
      open_roles: [{ role: "Embedded Dev", slots: 1, filled: 0, skills: ["ESP32"] }],
      max_members: 4,
      cross_department_open: true,
    })
    expect(team.success).toBe(true)
  })
})
