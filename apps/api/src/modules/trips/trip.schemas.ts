import { z } from "zod";

export const tripNameSchema = z.string().trim().min(2).max(120);
export const tripDestinationSchema = z.string().trim().min(2).max(120);
export const tripSummarySchema = z.string().trim().max(500).optional().or(z.literal(""));
export const dateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format");
export const tripStatusValues = ["DRAFT", "PLANNED", "ACTIVE", "COMPLETED", "ARCHIVED"] as const;

const optionalUrlOrEmpty = z.string().trim().url().max(500).optional().or(z.literal(""));
const optionalBudgetAmount = z.coerce.number().min(0).max(99999999.99).optional();

function parseDateOnly(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function hasChronologicalDates(input: { startDate?: string; endDate?: string }) {
  if (!input.startDate || !input.endDate) return true;
  return parseDateOnly(input.endDate).getTime() >= parseDateOnly(input.startDate).getTime();
}

export const createTripSchema = z
  .object({
    name: tripNameSchema,
    destinationName: tripDestinationSchema,
    startDate: dateStringSchema,
    endDate: dateStringSchema,
    summary: tripSummarySchema,
    budgetAmount: optionalBudgetAmount,
    coverImage: optionalUrlOrEmpty
  })
  .refine(hasChronologicalDates, {
    message: "End date must be on or after start date.",
    path: ["endDate"]
  });

export const updateTripSchema = z
  .object({
    name: tripNameSchema.optional(),
    destinationName: tripDestinationSchema.optional(),
    startDate: dateStringSchema.optional(),
    endDate: dateStringSchema.optional(),
    summary: tripSummarySchema,
    status: z.enum(tripStatusValues).optional(),
    budgetAmount: optionalBudgetAmount,
    coverImage: optionalUrlOrEmpty
  })
  .refine((input) => Object.keys(input).length > 0, {
    message: "At least one trip field is required."
  })
  .refine(hasChronologicalDates, {
    message: "End date must be on or after start date.",
    path: ["endDate"]
  });

export const listTripsQuerySchema = z.object({
  status: z.enum(tripStatusValues).optional(),
  q: z.string().trim().max(120).optional(),
  sort: z.enum(["updatedAt", "startDate", "name"]).optional()
});

export const dashboardQuerySchema = z.object({});

export type CreateTripInput = z.infer<typeof createTripSchema>;
export type UpdateTripInput = z.infer<typeof updateTripSchema>;
export type ListTripsQuery = z.infer<typeof listTripsQuerySchema>;
