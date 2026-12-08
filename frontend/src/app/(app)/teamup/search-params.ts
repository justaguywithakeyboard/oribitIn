import {
  createSearchParamsCache,
  parseAsBoolean,
  parseAsString,
} from "nuqs/server"

export const teamupParsers = {
  tab: parseAsString.withDefault("teams"),
  q: parseAsString.withDefault(""),
  category: parseAsString.withDefault("all"),
  skill: parseAsString.withDefault("all"),
  openOnly: parseAsBoolean.withDefault(true),
}

export const teamupSearchParamsCache = createSearchParamsCache(teamupParsers)
