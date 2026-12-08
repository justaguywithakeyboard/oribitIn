import {
  createSearchParamsCache,
  parseAsBoolean,
  parseAsString,
} from "nuqs/server"

export const resourceParsers = {
  q: parseAsString.withDefault(""),
  type: parseAsString.withDefault("all"),
  difficulty: parseAsString.withDefault("all"),
  bookmarked: parseAsBoolean.withDefault(false),
  new: parseAsBoolean.withDefault(false),
}

export const resourceSearchParamsCache = createSearchParamsCache(resourceParsers)
