import {
  createSearchParamsCache,
  parseAsBoolean,
  parseAsString,
} from "nuqs/server"

export const communityParsers = {
  q: parseAsString.withDefault(""),
  category: parseAsString.withDefault("all"),
  tag: parseAsString.withDefault(""),
  sort: parseAsString.withDefault("latest"),
  new: parseAsBoolean.withDefault(false),
}

export const communitySearchParamsCache = createSearchParamsCache(communityParsers)
