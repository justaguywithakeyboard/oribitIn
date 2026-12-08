import {
  computeTier,
  formatListPreview,
  normalizeTag,
  type MatchProfile,
  type MatchReason,
  type MatchResult,
  type MatchTeam,
  type MatchTeammateListing,
} from "./types"

const CATEGORY_INTEREST_MAP: Record<string, string[]> = {
  hackathon: ["hackathons", "full-stack-web", "startup-building"],
  competitive_programming: ["competitive-programming", "placements-prep"],
  software_project: ["full-stack-web", "mobile-apps", "cloud-devops"],
  hardware_project: ["robotics-iot", "vlsi-embedded", "core-engineering"],
  study_group: ["study-groups", "placements-prep", "gate-higher-studies"],
  open_source: ["open-source", "full-stack-web"],
  other: [],
}

export type TeamMatchContext = {
  joinedTeamIds?: Set<string>
  blockedUserIds?: Set<string>
}

export function scoreTeamMatch(
  viewer: MatchProfile,
  team: MatchTeam,
  context: TeamMatchContext = {}
): MatchResult<MatchTeam> | null {
  if (team.recruitment_status !== "open") return null
  if (team.member_count >= team.max_members) return null
  if (context.joinedTeamIds?.has(team.id)) return null
  if (context.blockedUserIds?.has(team.leader_id)) return null

  const reasons: MatchReason[] = []
  let score = 0

  const viewerStrong = new Set(
    viewer.skills
      .filter((s) => s.intent === "has" || s.intent === "teach")
      .flatMap((s) => [normalizeTag(s.name), normalizeTag(s.slug)])
  )
  const viewerLearn = new Set(
    viewer.skills
      .filter((s) => s.intent === "learn")
      .flatMap((s) => [normalizeTag(s.name), normalizeTag(s.slug)])
  )

  // 1. Skill & Open-Role Coverage (50 pts)
  const coveredSkills = team.required_skills.filter((req) => viewerStrong.has(normalizeTag(req)))
  const matchingRoles = team.open_roles.filter((role) => {
    const remaining = (role.slots ?? 1) - (role.filled ?? 0)
    if (remaining <= 0) return false
    return (role.skills ?? []).some((s) => viewerStrong.has(normalizeTag(s)))
  })

  if (coveredSkills.length > 0 || matchingRoles.length > 0) {
    const ratio =
      team.required_skills.length > 0
        ? coveredSkills.length / Math.min(team.required_skills.length, 3)
        : 0.5
    const roleBonus = matchingRoles.length > 0 ? 15 : 0
    const pts = Math.min(50, Math.round(ratio * 35) + roleBonus)
    score += pts

    if (matchingRoles.length > 0) {
      reasons.push({
        code: "open_role_fit",
        label: `Fits open role: ${matchingRoles.map((r) => r.role).slice(0, 2).join(", ")}`,
        category: "role",
        weight: pts,
      })
    } else {
      reasons.push({
        code: "skill_coverage",
        label: `Matches needed skills: ${formatListPreview(coveredSkills)}`,
        category: "skill",
        weight: pts,
      })
    }
  }

  // 2. Category & Interest Alignment (25 pts)
  const viewerInterests = new Set(viewer.interests.map((i) => normalizeTag(i.slug)))
  const mappedSlugs = CATEGORY_INTEREST_MAP[team.category] ?? []
  if (mappedSlugs.some((slug) => viewerInterests.has(slug))) {
    score += 25
    reasons.push({
      code: "category_interest_fit",
      label: `Matches your interest in ${team.category.replace(/_/g, " ")}`,
      category: "interest",
      weight: 25,
    })
  }

  // 3. Learning Growth Opportunity (15 pts)
  const learnOverlap = team.required_skills.filter((req) => viewerLearn.has(normalizeTag(req)))
  if (learnOverlap.length > 0) {
    const pts = Math.min(15, learnOverlap.length * 8)
    score += pts
    reasons.push({
      code: "learn_by_building",
      label: `Lets you practice ${formatListPreview(learnOverlap, 2)}`,
      category: "skill",
      weight: pts,
    })
  }

  // 4. Cross-Department & Year Eligibility (10 pts)
  const yearEligible =
    team.target_years.length === 0 || team.target_years.includes(viewer.academic_year)
  if (yearEligible && team.cross_department_open) {
    score += 10
    reasons.push({
      code: "open_cross_dept",
      label: "Open to all PESCE departments",
      category: "academic",
      weight: 10,
    })
  } else if (yearEligible) {
    score += 6
    reasons.push({
      code: "year_eligible",
      label: `Open to Year ${viewer.academic_year} students`,
      category: "academic",
      weight: 6,
    })
  }

  const finalScore = Math.min(100, score)
  return {
    item: team,
    score: finalScore,
    tier: computeTier(finalScore),
    reasons: reasons.sort((a, b) => b.weight - a.weight),
  }
}

export function rankTeamsForStudent(
  viewer: MatchProfile,
  teams: MatchTeam[],
  context: TeamMatchContext = {},
  limit = 10
): MatchResult<MatchTeam>[] {
  const scored: MatchResult<MatchTeam>[] = []
  for (const team of teams) {
    const res = scoreTeamMatch(viewer, team, context)
    if (res) scored.push(res)
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit)
}

export function scoreTeammateListingForTeam(
  team: MatchTeam,
  listing: MatchTeammateListing
): MatchResult<MatchTeammateListing> {
  const reasons: MatchReason[] = []
  let score = 0

  const listingSkills = new Set(listing.skills.map(normalizeTag))
  const matchedSkills = team.required_skills.filter((s) => listingSkills.has(normalizeTag(s)))
  if (matchedSkills.length > 0) {
    const pts = Math.min(60, matchedSkills.length * 22)
    score += pts
    reasons.push({
      code: "listing_skills_match",
      label: `Brings ${formatListPreview(matchedSkills)}`,
      category: "skill",
      weight: pts,
    })
  }

  if (listing.preferred_categories.includes(team.category)) {
    score += 25
    reasons.push({
      code: "listing_category_match",
      label: `Looking for ${team.category.replace(/_/g, " ")} teams`,
      category: "interest",
      weight: 25,
    })
  }

  if (listing.availability) {
    score += 15
    reasons.push({
      code: "listing_available",
      label: `Available: ${listing.availability}`,
      category: "availability",
      weight: 15,
    })
  }

  const finalScore = Math.min(100, score)
  return {
    item: listing,
    score: finalScore,
    tier: computeTier(finalScore),
    reasons: reasons.sort((a, b) => b.weight - a.weight),
  }
}
