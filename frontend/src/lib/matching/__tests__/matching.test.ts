import { describe, expect, it } from "vitest"

import { rankMentorsForStudent, scoreMentorMatch } from "@/lib/matching/mentor-matcher"
import { scorePeerMatch } from "@/lib/matching/peer-matcher"
import { rankTeamsForStudent } from "@/lib/matching/team-matcher"
import type { MatchProfile, MatchTeam } from "@/lib/matching/types"

const snehaFirstYear: MatchProfile = {
  id: "u-sneha",
  username: "sneha-rao",
  full_name: "Sneha Rao",
  avatar_url: null,
  headline: "1st Year AIML",
  degree_program: "BE",
  department: "AIML",
  academic_year: 1,
  semester: 1,
  is_mentor: false,
  mentor_capacity: 3,
  mentor_headline: null,
  availability_note: null,
  visibility: "campus",
  skills: [
    { id: "s1", slug: "react", name: "React", intent: "learn", proficiency: 1 },
    { id: "s2", slug: "git", name: "Git & GitHub", intent: "learn", proficiency: 1 },
    { id: "s3", slug: "python", name: "Python", intent: "has", proficiency: 3 },
  ],
  interests: [
    { id: "i1", slug: "hackathons", name: "Hackathons" },
    { id: "i2", slug: "full-stack-web", name: "Full-Stack Web Dev" },
  ],
}

const rohanSecondYearMentor: MatchProfile = {
  id: "u-rohan",
  username: "rohan-shetty",
  full_name: "Rohan Shetty",
  avatar_url: null,
  headline: "2nd Year CSE Web Mentor",
  degree_program: "BE",
  department: "CSE",
  academic_year: 2,
  semester: 3,
  is_mentor: true,
  mentor_capacity: 3,
  mentor_headline: "React & Git for beginners",
  availability_note: "Evenings",
  visibility: "campus",
  active_mentee_count: 1,
  project_count: 2,
  skills: [
    { id: "s1", slug: "react", name: "React", intent: "teach", proficiency: 4 },
    { id: "s2", slug: "git", name: "Git & GitHub", intent: "teach", proficiency: 4 },
  ],
  interests: [
    { id: "i1", slug: "hackathons", name: "Hackathons" },
    { id: "i2", slug: "full-stack-web", name: "Full-Stack Web Dev" },
  ],
}

const fullCapacityMentor: MatchProfile = {
  ...rohanSecondYearMentor,
  id: "u-full",
  username: "full-mentor",
  mentor_capacity: 2,
  active_mentee_count: 2,
}

describe("Rule-based matching engine", () => {
  it("matches a 2nd-year mentor with strong teach-learn overlap and emits human-readable reasons", () => {
    const result = scoreMentorMatch(snehaFirstYear, rohanSecondYearMentor)
    expect(result).not.toBeNull()
    expect(result!.score).toBeGreaterThanOrEqual(60)
    expect(result!.tier).toBe("strong")
    expect(result!.reasons.some((r) => r.label.includes("React"))).toBe(true)
    expect(result!.reasons.some((r) => r.label.includes("Hackathons"))).toBe(true)
  })

  it("excludes mentors at full capacity or blocked users", () => {
    expect(scoreMentorMatch(snehaFirstYear, fullCapacityMentor)).toBeNull()
    expect(
      rankMentorsForStudent(snehaFirstYear, [rohanSecondYearMentor], {
        blockedUserIds: new Set(["u-rohan"]),
      })
    ).toHaveLength(0)
  })

  it("scores peer discovery with complementary and interest explanations", () => {
    const peerResult = scorePeerMatch(snehaFirstYear, rohanSecondYearMentor)
    expect(peerResult).not.toBeNull()
    expect(peerResult!.reasons.length).toBeGreaterThan(0)
  })

  it("ranks open teams matching student skills and interests", () => {
    const team: MatchTeam = {
      id: "t-1",
      leader_id: "u-rohan",
      title: "Campus AI Bot",
      slug: "campus-ai-bot",
      description: "Python + React campus helper",
      category: "hackathon",
      required_skills: ["Python", "React"],
      preferred_experience: null,
      open_roles: [{ role: "ML / Python Dev", slots: 1, filled: 0, skills: ["Python"] }],
      max_members: 4,
      member_count: 1,
      recruitment_status: "open",
      target_years: [],
      cross_department_open: true,
      event_deadline: null,
    }

    const ranked = rankTeamsForStudent(snehaFirstYear, [team])
    expect(ranked).toHaveLength(1)
    expect(ranked[0].reasons.some((r) => r.code === "open_role_fit")).toBe(true)
  })
})
