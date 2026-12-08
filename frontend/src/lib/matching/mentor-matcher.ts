import {
  computeTier,
  formatListPreview,
  normalizeTag,
  type MatchProfile,
  type MatchReason,
  type MatchResult,
} from "./types"

export type MentorMatchContext = {
  blockedUserIds?: Set<string>
  existingOrPendingMentorIds?: Set<string>
}

export function scoreMentorMatch(
  viewer: MatchProfile,
  mentor: MatchProfile,
  context: MentorMatchContext = {}
): MatchResult<MatchProfile> | null {
  // Hard disqualifiers
  if (mentor.id === viewer.id) return null
  if (!mentor.is_mentor) return null
  if (mentor.visibility === "hidden") return null
  if (context.blockedUserIds?.has(mentor.id)) return null
  if (context.existingOrPendingMentorIds?.has(mentor.id)) return null

  const activeMentees = mentor.active_mentee_count ?? 0
  if (activeMentees >= mentor.mentor_capacity) return null

  const reasons: MatchReason[] = []
  let score = 0

  // 1. Teach <-> Learn skill overlap (45 pts)
  const viewerLearn = viewer.skills.filter((s) => s.intent === "learn")
  const mentorTeachMap = new Map(
    mentor.skills
      .filter((s) => s.intent === "teach")
      .map((s) => [normalizeTag(s.slug || s.name), s])
  )
  const mentorHasMap = new Map(
    mentor.skills
      .filter((s) => s.intent === "has")
      .map((s) => [normalizeTag(s.slug || s.name), s])
  )

  const directTeachMatches: string[] = []
  const partialHasMatches: string[] = []

  for (const want of viewerLearn) {
    const key = normalizeTag(want.slug || want.name)
    const teachMatch = mentorTeachMap.get(key)
    if (teachMatch) {
      directTeachMatches.push(teachMatch.name)
    } else {
      const hasMatch = mentorHasMap.get(key)
      if (hasMatch) partialHasMatches.push(hasMatch.name)
    }
  }

  if (viewerLearn.length > 0 && (directTeachMatches.length > 0 || partialHasMatches.length > 0)) {
    const coverage =
      (directTeachMatches.length + partialHasMatches.length * 0.6) /
      Math.max(1, Math.min(viewerLearn.length, 4))
    const skillPoints = Math.min(45, Math.round(coverage * 45))
    score += skillPoints

    if (directTeachMatches.length > 0) {
      reasons.push({
        code: "teach_learn_overlap",
        label: `Can guide you in ${formatListPreview(directTeachMatches)}`,
        category: "skill",
        weight: skillPoints,
      })
    } else if (partialHasMatches.length > 0) {
      reasons.push({
        code: "has_learn_overlap",
        label: `Experienced with ${formatListPreview(partialHasMatches)}`,
        category: "skill",
        weight: skillPoints,
      })
    }
  }

  // 2. Shared Interests (25 pts)
  const viewerInterestSet = new Set(viewer.interests.map((i) => normalizeTag(i.slug || i.name)))
  const sharedInterests = mentor.interests.filter((i) =>
    viewerInterestSet.has(normalizeTag(i.slug || i.name))
  )

  if (sharedInterests.length > 0) {
    const unionSize = new Set([
      ...viewer.interests.map((i) => normalizeTag(i.slug || i.name)),
      ...mentor.interests.map((i) => normalizeTag(i.slug || i.name)),
    ]).size
    const jaccard = sharedInterests.length / Math.max(1, unionSize)
    const interestPoints = Math.min(25, Math.max(10, Math.round(jaccard * 35)))
    score += interestPoints
    reasons.push({
      code: "shared_interests",
      label: `Shares interest in ${formatListPreview(sharedInterests.map((i) => i.name), 2)}`,
      category: "interest",
      weight: interestPoints,
    })
  }

  // 3. Experience / Academic Year Progression (15 pts)
  // Note: Any year can mentor; higher year or documented projects adds a soft boost.
  let expPoints = 0
  if (mentor.academic_year > viewer.academic_year) {
    expPoints += 10
    reasons.push({
      code: "senior_perspective",
      label: `Year ${mentor.academic_year} ${mentor.department} senior`,
      category: "academic",
      weight: 10,
    })
  } else if ((mentor.project_count ?? 0) >= 1 || mentor.skills.some((s) => s.intent === "teach" && s.proficiency >= 4)) {
    expPoints += 8
    reasons.push({
      code: "peer_expertise",
      label:
        (mentor.project_count ?? 0) > 0
          ? `${mentor.project_count} showcased project${mentor.project_count === 1 ? "" : "s"}`
          : `Peer mentor (${mentor.department})`,
      category: "academic",
      weight: 8,
    })
  }
  if ((mentor.project_count ?? 0) >= 2 && expPoints < 15) {
    expPoints = Math.min(15, expPoints + 5)
  }
  score += expPoints

  // 4. Availability & Open Slots (10 pts)
  const openSlots = Math.max(0, mentor.mentor_capacity - activeMentees)
  if (openSlots > 0) {
    const availPoints = mentor.availability_note ? 10 : 6
    score += availPoints
    reasons.push({
      code: "open_slots",
      label: `${openSlots} mentorship slot${openSlots === 1 ? "" : "s"} open`,
      category: "availability",
      weight: availPoints,
    })
  }

  // 5. Department Context (5 pts)
  if (mentor.department === viewer.department) {
    score += 5
    reasons.push({
      code: "same_department",
      label: `Same department (${mentor.department})`,
      category: "academic",
      weight: 5,
    })
  } else {
    score += 3
    reasons.push({
      code: "cross_department",
      label: `Cross-department perspective (${mentor.department})`,
      category: "academic",
      weight: 3,
    })
  }

  // Ensure every mentor result has at least one transparent reason
  if (reasons.length === 0 && mentor.mentor_headline) {
    reasons.push({
      code: "mentor_headline",
      label: mentor.mentor_headline,
      category: "availability",
      weight: 0,
    })
  }

  const finalScore = Math.min(100, score)
  return {
    item: mentor,
    score: finalScore,
    tier: computeTier(finalScore),
    reasons: reasons.sort((a, b) => b.weight - a.weight),
  }
}

export function rankMentorsForStudent(
  viewer: MatchProfile,
  candidates: MatchProfile[],
  context: MentorMatchContext = {},
  limit = 12
): MatchResult<MatchProfile>[] {
  const scored: MatchResult<MatchProfile>[] = []
  for (const candidate of candidates) {
    const res = scoreMentorMatch(viewer, candidate, context)
    if (res) scored.push(res)
  }

  return scored
    .sort((a, b) => b.score - a.score || a.item.full_name.localeCompare(b.item.full_name))
    .slice(0, limit)
}
