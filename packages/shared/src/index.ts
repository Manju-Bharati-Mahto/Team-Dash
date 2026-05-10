import { z } from "zod";

export const tripNameSchema = z.string().min(2).max(120);
export const tripDestinationSchema = z.string().min(2).max(120);
export const tripSummarySchema = z.string().max(500).optional().or(z.literal(""));
export const dateStringSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format");
export const tripStatusValues = ["DRAFT", "PLANNED", "ACTIVE", "COMPLETED", "ARCHIVED"] as const;

export type ApiSuccess<T> = {
  data: T;
};
