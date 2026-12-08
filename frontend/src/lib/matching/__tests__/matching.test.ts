import { describe, expect, it } from "vitest"

import { rankPostsForStudent, rankResourcesForStudent } from "@/lib/matching/feed-matcher"
import { rankMentorsForStudent, scoreMentorMatch } from "@/lib/matching/mentor-matcher"
import { scorePeerMatch } from "@/lib/matching/peer-matcher"
import { rankTeamsForStudent, scoreTeammateListingForTeam } from "@/lib/matching/team-matcher"
import type { MatchPost, MatchProfile, MatchResource, MatchTeam, MatchTeammateListing } from "@/lib/matching/types"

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

const juniorMentorToSenior: MatchProfile = {
  ...rohanSecondYearMentor,
  id: "u-junior-mentor",
  username: "junior-mentor",
  academic_year: 2,
}

const thirdYearLearner: MatchProfile = {
  ...snehaFirstYear,
  id: "u-third-year",
  academic_year: 3,
}

const fullCapacityMentor: MatchProfile = {
  ...rohanSecondYearMentor,
  id: "u-full",
  username: "full-mentor",
  mentor_capacity: 2,
  active_mentee_count: 2,
}

const hiddenMentor: MatchProfile = {
  ...rohanSecondYearMentor,
  id: "u-hidden",
  visibility: "hidden",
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

  it("allows lower-year skilled mentors to mentor upper-year students", () => {
    const result = scoreMentorMatch(thirdYearLearner, juniorMentorToSenior)
    expect(result).not.toBeNull()
    expect(result!.reasons.some((r) => r.code === "teach_learn_overlap")).toBe(true)
  })

  it("excludes mentors at full capacity, hidden profiles, self, and blocked users", () => {
    expect(scoreMentorMatch(snehaFirstYear, fullCapacityMentor)).toBeNull()
    expect(scoreMentorMatch(snehaFirstYear, hiddenMentor)).toBeNull()
    expect(scoreMentorMatch(rohanSecondYearMentor, rohanSecondYearMentor)).toBeNull()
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

  it("ranks open teams and scores teammate listings with clear role reasons", () => {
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

    const listing: MatchTeammateListing = {
      id: "tl-1",
      profile_id: "u-sneha",
      headline: "Python builder looking for hackathon team",
      bio: "Ready for SIH",
      preferred_categories: ["hackathon"],
      skills: ["Python", "Git"],
      preferred_roles: ["ML Engineer"],
      availability: "Weekends",
    }
    const listingScore = scoreTeammateListingForTeam(team, listing)
    expect(listingScore.score).toBeGreaterThan(0)
    expect(listingScore.reasons.some((r) => r.code === "listing_skills_match")).toBe(true)
  })

  it("ranks community posts and resources by tags and department relevance", () => {
    const posts: MatchPost[] = [
      {
        id: "p1",
        title: "Hackathon guide",
        category: "hackathons",
        tags: ["react", "hackathons"],
        upvotes_count: 8,
        comments_count: 2,
        created_at: new Date().toISOString(),
      },
      {
        id: "p2",
        title: "Unrelated post",
        category: "general",
        tags: ["misc"],
        upvotes_count: 0,
        comments_count: 0,
        created_at: new Date().toISOString(),
      },
    ]
    const rankedPosts = rankPostsForStudent(snehaFirstYear, posts, 2)
    expect(rankedPosts[0].item.id).toBe("p1")
    expect(rankedPosts[0].reasons.length).toBeGreaterThan(0)

    const resources: MatchResource[] = [
      {
        id: "r1",
        title: "AIML Python Roadmap",
        resource_type: "roadmap",
        category: "AI",
        tags: ["python"],
        department_relevance: ["AIML"],
        bookmarks_count: 5,
        created_at: new Date().toISOString(),
      },
    ]
    const rankedRes = rankResourcesForStudent(snehaFirstYear, resources, 2)
    expect(rankedRes[0].reasons.some((r) => r.code === "dept_relevant")).toBe(true)
  })
})
