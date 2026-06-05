import { z } from "zod";

export const dateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format");

const optionalDateStringSchema = dateStringSchema.optional();
const descriptionSchema = z.string().trim().max(700).optional().or(z.literal(""));

function parseDateOnly(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function hasChronologicalDates(input: { arrivalDate?: string; departureDate?: string }) {
  if (!input.arrivalDate || !input.departureDate) return true;
  return parseDateOnly(input.departureDate).getTime() >= parseDateOnly(input.arrivalDate).getTime();
}

export const createStopSchema = z
  .object({
    cityId: z.string().trim().min(1).max(120),
    arrivalDate: optionalDateStringSchema,
    departureDate: optionalDateStringSchema,
    position: z.coerce.number().int().positive().optional(),
    description: descriptionSchema
  })
  .refine(hasChronologicalDates, {
    message: "Departure date must be on or after arrival date.",
    path: ["departureDate"]
  });

export const updateStopSchema = z
  .object({
    cityId: z.string().trim().min(1).max(120).optional(),
    arrivalDate: optionalDateStringSchema,
    departureDate: optionalDateStringSchema,
    description: descriptionSchema
  })
  .refine((input) => Object.keys(input).length > 0, {
    message: "At least one stop field is required."
  })
  .refine(hasChronologicalDates, {
    message: "Departure date must be on or after arrival date.",
    path: ["departureDate"]
  });

export const reorderStopSchema = z.object({
  direction: z.enum(["up", "down"])
});

export const assignStopActivitySchema = z.object({
  activityId: z.string().trim().min(1).max(120),
  plannedDate: optionalDateStringSchema,
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Start time must use HH:mm format").optional().or(z.literal(""))
});

export type CreateStopInput = z.infer<typeof createStopSchema>;
export type UpdateStopInput = z.infer<typeof updateStopSchema>;
export type ReorderStopInput = z.infer<typeof reorderStopSchema>;
export type AssignStopActivityInput = z.infer<typeof assignStopActivitySchema>;
