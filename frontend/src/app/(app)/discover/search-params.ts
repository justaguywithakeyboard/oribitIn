import {
  createSearchParamsCache,
  parseAsBoolean,
  parseAsString,
} from "nuqs/server"
import { z } from "zod"

export const discoverParsers = {
  q: parseAsString.withDefault(""),
  dept: parseAsString.withDefault("all"),
  year: parseAsString.withDefault("all"),
  skill: parseAsString.withDefault("all"),
  mentorsOnly: parseAsBoolean.withDefault(false),
}

export const discoverSearchParamsCache = createSearchParamsCache(discoverParsers)

export const discoverFilterSchema = z.object({
  q: z.string().trim().max(80).default(""),
  dept: z.string().default("all"),
  year: z.string().default("all"),
  skill: z.string().default("all"),
  mentorsOnly: z.boolean().default(false),
})
