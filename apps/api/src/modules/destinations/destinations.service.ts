import type { Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma.js";

export type CitySearchFilters = {
  q?: string;
  country?: string;
  region?: string;
  limit?: number;
};

export const citySelect = {
  id: true,
  name: true,
  country: true,
  region: true,
  costIndex: true,
  popularityScore: true,
  imageUrl: true,
  imageAlt: true
} satisfies Prisma.CitySelect;

const DEFAULT_CITY_LIMIT = 12;
const MAX_CITY_LIMIT = 24;

function normalized(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function boundedLimit(limit?: number) {
  if (!limit || Number.isNaN(limit)) return DEFAULT_CITY_LIMIT;
  return Math.min(Math.max(limit, 1), MAX_CITY_LIMIT);
}

function cityWhere(filters: CitySearchFilters): Prisma.CityWhereInput {
  const q = normalized(filters.q);
  const country = normalized(filters.country);
  const region = normalized(filters.region);

  return {
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { country: { contains: q, mode: "insensitive" } }
          ]
        }
      : {}),
    ...(country ? { country: { equals: country, mode: "insensitive" } } : {}),
    ...(region ? { region: { equals: region, mode: "insensitive" } } : {})
  };
}

export async function searchCities(filters: CitySearchFilters = {}) {
  return prisma.city.findMany({
    where: cityWhere(filters),
    orderBy: [{ popularityScore: "desc" }, { name: "asc" }],
    take: boundedLimit(filters.limit),
    select: citySelect
  });
}
