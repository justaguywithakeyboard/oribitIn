import { createSearchParamsCache, parseAsString } from "nuqs/server"

export const mentorshipParsers = {
  tab: parseAsString.withDefault("find"),
  q: parseAsString.withDefault(""),
  dept: parseAsString.withDefault("all"),
  year: parseAsString.withDefault("all"),
  skill: parseAsString.withDefault("all"),
  mentor: parseAsString.withDefault(""),
}

export const mentorshipSearchParamsCache = createSearchParamsCache(mentorshipParsers)
