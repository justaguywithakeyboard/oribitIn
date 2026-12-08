import {
  computeTier,
  formatListPreview,
  normalizeTag,
  type MatchProfile,
  type MatchReason,
  type MatchResult,
} from "./types"

export function scorePeerMatch(
  viewer: MatchProfile,
  peer: MatchProfile,
  blockedUserIds?: Set<string>
): MatchResult<MatchProfile> | null {
  if (peer.id === viewer.id) return null
  if (peer.visibility === "hidden") return null
  if (blockedUserIds?.has(peer.id)) return null

  const reasons: MatchReason[] = []
  let score = 0

  // 1. Shared Interests (35 pts)
  const viewerInterests = new Set(viewer.interests.map((i) => normalizeTag(i.slug || i.name)))
  const sharedInterests = peer.interests.filter((i) =>
    viewerInterests.has(normalizeTag(i.slug || i.name))
  )

  if (sharedInterests.length > 0) {
    const pts = Math.min(35, sharedInterests.length * 14)
    score += pts
    reasons.push({
      code: "shared_interests",
      label: `Shared interests: ${formatListPreview(sharedInterests.map((i) => i.name), 2)}`,
      category: "interest",
      weight: pts,
    })
  }

  // 2. Shared Technical Skills for Collaboration / Study Groups (30 pts)
  const viewerStrongSkills = new Set(
    viewer.skills
      .filter((s) => s.intent === "has" || s.intent === "teach")
      .map((s) => normalizeTag(s.slug || s.name))
  )
  const peerStrongSkills = peer.skills.filter((s) => s.intent === "has" || s.intent === "teach")
  const commonStrong = peerStrongSkills.filter((s) =>
    viewerStrongSkills.has(normalizeTag(s.slug || s.name))
  )

  if (commonStrong.length > 0) {
    const pts = Math.min(30, commonStrong.length * 12)
    score += pts
    reasons.push({
      code: "common_skills",
      label: `Both work with ${formatListPreview(commonStrong.map((s) => s.name), 3)}`,
      category: "skill",
      weight: pts,
    })
  }

  // 3. Mutual Teach <-> Learn Complementarity (25 pts)
  const viewerLearn = new Set(
    viewer.skills.filter((s) => s.intent === "learn").map((s) => normalizeTag(s.slug || s.name))
  )
  const peerCanHelp = peer.skills.filter(
    (s) => s.intent === "teach" && viewerLearn.has(normalizeTag(s.slug || s.name))
  )
  if (peerCanHelp.length > 0) {
    const pts = Math.min(25, peerCanHelp.length * 12)
    score += pts
    reasons.push({
      code: "can_help_you",
      label: `Can help you learn ${formatListPreview(peerCanHelp.map((s) => s.name), 2)}`,
      category: "skill",
      weight: pts,
    })
  }

  // 4. Cross-Department / Academic Context (10 pts)
  if (peer.department !== viewer.department) {
    score += 10
    reasons.push({
      code: "cross_dept_connect",
      label: `Connect across departments (${peer.department} · Yr ${peer.academic_year})`,
      category: "academic",
      weight: 10,
    })
  } else {
    score += 6
    reasons.push({
      code: "same_dept_peer",
      label: `Same branch (${peer.department} · Yr ${peer.academic_year})`,
      category: "academic",
      weight: 6,
    })
  }

  const finalScore = Math.min(100, score)
  return {
    item: peer,
    score: finalScore,
    tier: computeTier(finalScore),
    reasons: reasons.sort((a, b) => b.weight - a.weight),
  }
}

export function rankPeersForStudent(
  viewer: MatchProfile,
  candidates: MatchProfile[],
  blockedUserIds?: Set<string>,
  limit = 12
): MatchResult<MatchProfile>[] {
  const scored: MatchResult<MatchProfile>[] = []
  for (const candidate of candidates) {
    const res = scorePeerMatch(viewer, candidate, blockedUserIds)
    if (res) scored.push(res)
  }
  return scored
    .sort((a, b) => b.score - a.score || a.item.full_name.localeCompare(b.item.full_name))
    .slice(0, limit)
}
