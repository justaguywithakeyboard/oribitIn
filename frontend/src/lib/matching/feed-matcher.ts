import {
  computeTier,
  formatListPreview,
  normalizeTag,
  type MatchPost,
  type MatchProfile,
  type MatchReason,
  type MatchResource,
  type MatchResult,
} from "./types"

function collectViewerKeywords(viewer: MatchProfile): Set<string> {
  const keys = new Set<string>()
  for (const s of viewer.skills) {
    keys.add(normalizeTag(s.slug))
    keys.add(normalizeTag(s.name))
  }
  for (const i of viewer.interests) {
    keys.add(normalizeTag(i.slug))
    keys.add(normalizeTag(i.name))
  }
  keys.add(normalizeTag(viewer.department))
  return keys
}

export function rankPostsForStudent(
  viewer: MatchProfile,
  posts: MatchPost[],
  limit = 5
): MatchResult<MatchPost>[] {
  const keywords = collectViewerKeywords(viewer)

  return posts
    .map((post) => {
      const reasons: MatchReason[] = []
      let score = 0

      const matchedTags = post.tags.filter((t) => keywords.has(normalizeTag(t)))
      if (matchedTags.length > 0) {
        const pts = Math.min(60, matchedTags.length * 25)
        score += pts
        reasons.push({
          code: "tag_match",
          label: `Matches your topics: ${formatListPreview(matchedTags, 2)}`,
          category: "interest",
          weight: pts,
        })
      }

      if (keywords.has(normalizeTag(post.category.replace(/_/g, "-"))) || keywords.has(normalizeTag(post.category))) {
        score += 20
        reasons.push({
          code: "category_match",
          label: `Relevant to ${post.category.replace(/_/g, " ")}`,
          category: "interest",
          weight: 20,
        })
      }

      if (post.upvotes_count >= 5) {
        const pts = Math.min(20, post.upvotes_count)
        score += pts
        reasons.push({
          code: "community_upvoted",
          label: `${post.upvotes_count} helpful upvotes`,
          category: "availability",
          weight: pts,
        })
      }

      const finalScore = Math.min(100, score)
      return {
        item: post,
        score: finalScore,
        tier: computeTier(finalScore),
        reasons,
      }
    })
    .sort((a, b) => b.score - a.score || b.item.upvotes_count - a.item.upvotes_count)
    .slice(0, limit)
}

export function rankResourcesForStudent(
  viewer: MatchProfile,
  resources: MatchResource[],
  limit = 5
): MatchResult<MatchResource>[] {
  const keywords = collectViewerKeywords(viewer)

  return resources
    .map((resource) => {
      const reasons: MatchReason[] = []
      let score = 0

      const matchedTags = resource.tags.filter((t) => keywords.has(normalizeTag(t)))
      if (matchedTags.length > 0) {
        const pts = Math.min(50, matchedTags.length * 22)
        score += pts
        reasons.push({
          code: "resource_tag_match",
          label: `Covers ${formatListPreview(matchedTags, 2)}`,
          category: "skill",
          weight: pts,
        })
      }

      if (resource.department_relevance.includes(viewer.department)) {
        score += 30
        reasons.push({
          code: "dept_relevant",
          label: `Curated for ${viewer.department} students`,
          category: "academic",
          weight: 30,
        })
      }

      if (resource.bookmarks_count >= 3) {
        const pts = Math.min(20, resource.bookmarks_count)
        score += pts
        reasons.push({
          code: "popular_resource",
          label: `Bookmarked by ${resource.bookmarks_count} peers`,
          category: "availability",
          weight: pts,
        })
      }

      const finalScore = Math.min(100, score)
      return {
        item: resource,
        score: finalScore,
        tier: computeTier(finalScore),
        reasons,
      }
    })
    .sort((a, b) => b.score - a.score || b.item.bookmarks_count - a.item.bookmarks_count)
    .slice(0, limit)
}
