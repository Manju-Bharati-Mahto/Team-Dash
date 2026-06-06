import { ActivityCategory, type Prisma } from "@prisma/client";
import { prisma } from "../../db/prisma.js";

export type ActivitySearchFilters = {
  cityId?: string;
  q?: string;
  category?: string;
  minCost?: number;
  maxCost?: number;
  minDuration?: number;
  maxDuration?: number;
  limit?: number;
};

export const activitySelect = {
  id: true,
  cityId: true,
  name: true,
  category: true,
  estimatedCost: true,
  durationMinutes: true,
  description: true,
  imageUrl: true,
  city: {
    select: {
      id: true,
      name: true,
      country: true
    }
  }
} satisfies Prisma.ActivitySelect;

const DEFAULT_ACTIVITY_LIMIT = 12;
const MAX_ACTIVITY_LIMIT = 24;

function normalized(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function boundedLimit(limit?: number) {
  if (!limit || Number.isNaN(limit)) return DEFAULT_ACTIVITY_LIMIT;
  return Math.min(Math.max(limit, 1), MAX_ACTIVITY_LIMIT);
}

function normalizedCategory(value?: string) {
  const candidate = normalized(value)?.toUpperCase();
  if (!candidate) return undefined;
  return Object.values(ActivityCategory).includes(candidate as ActivityCategory)
    ? (candidate as ActivityCategory)
    : undefined;
}

function activityWhere(filters: ActivitySearchFilters): Prisma.ActivityWhereInput {
  const q = normalized(filters.q);
  const cityId = normalized(filters.cityId);
  const category = normalizedCategory(filters.category);
  const queryCategory = normalizedCategory(filters.q);

  return {
    ...(cityId ? { cityId } : {}),
    ...(category ? { category } : {}),
    ...(filters.minCost !== undefined || filters.maxCost !== undefined
      ? {
          estimatedCost: {
            ...(filters.minCost !== undefined ? { gte: filters.minCost } : {}),
            ...(filters.maxCost !== undefined ? { lte: filters.maxCost } : {})
          }
        }
      : {}),
    ...(filters.minDuration !== undefined || filters.maxDuration !== undefined
      ? {
          durationMinutes: {
            ...(filters.minDuration !== undefined ? { gte: filters.minDuration } : {}),
            ...(filters.maxDuration !== undefined ? { lte: filters.maxDuration } : {})
          }
        }
      : {}),
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { city: { name: { contains: q, mode: "insensitive" } } },
            ...(queryCategory ? [{ category: queryCategory }] : [])
          ]
        }
      : {})
  };
}

export async function searchActivities(filters: ActivitySearchFilters = {}) {
  return prisma.activity.findMany({
    where: activityWhere(filters),
    orderBy: [{ city: { popularityScore: "desc" } }, { name: "asc" }],
    take: boundedLimit(filters.limit),
    select: activitySelect
  });
}
