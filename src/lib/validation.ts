import { z } from "zod";
import { METHODS, SERVICES } from "@/config/site";
import { isValidDateString } from "./time";

// eslint-disable-next-line no-control-regex
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const clean = (s: string) => s.replace(CONTROL, "").trim();

const dateStr = z.string().refine(isValidDateString, "invalid_date");
const timeStr = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "invalid_time");

export const phoneSchema = z
  .string()
  .transform((s) => s.replace(/[\s\-().]/g, ""))
  .refine((s) => /^\+?\d{7,15}$/.test(s), "invalid_phone");

export const emailSchema = z
  .string()
  .transform(clean)
  .pipe(z.string().max(254).email("invalid_email"))
  .transform((s) => s.toLowerCase());

export const bookingSchema = z.object({
  name: z.string().transform(clean).pipe(z.string().min(2, "required").max(100)),
  email: emailSchema,
  phone: phoneSchema,
  service: z.enum(SERVICES),
  method: z.enum(METHODS),
  date: dateStr,
  time: timeStr,
  description: z.string().max(1000, "too_long").transform(clean).optional().default(""),
  website: z.string().max(0).optional(), // honeypot: must stay empty
});
export type BookingInput = z.infer<typeof bookingSchema>;

export const refSchema = z.string().regex(/^DC-[A-HJ-NP-Z2-9]{10}$/, "invalid_reference");

export const lookupSchema = z.object({
  ref: refSchema,
  token: z.string().min(20).max(100).optional(),
  email: emailSchema.optional(),
}).refine((v) => v.token || v.email, "credentials_required");

export const cancelRequestSchema = lookupSchema.and(
  z.object({ note: z.string().max(500).transform(clean).optional().default("") }),
);
export const rescheduleRequestSchema = lookupSchema.and(
  z.object({ date: dateStr, time: timeStr, note: z.string().max(500).transform(clean).optional().default("") }),
);

export const adminActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("approve"), confirm: z.literal(true) }),
  z.object({ action: z.literal("reject"), confirm: z.literal(true) }),
  z.object({ action: z.literal("cancel"), confirm: z.literal(true) }),
  z.object({ action: z.literal("complete"), confirm: z.literal(true) }),
  z.object({ action: z.literal("reschedule"), confirm: z.literal(true), date: dateStr, time: timeStr }),
]);

export const scheduleUpdateSchema = z.object({
  settings: z.object({
    slotMinutes: z.number().int().min(15).max(240),
    bufferMinutes: z.number().int().min(0).max(120),
    minNoticeHours: z.number().int().min(0).max(720),
    maxAdvanceDays: z.number().int().min(1).max(365),
  }).optional(),
  hours: z.array(z.object({
    weekday: z.number().int().min(0).max(6),
    isOpen: z.boolean(),
    opening: timeStr,
    closing: timeStr,
  }).refine((h) => h.closing > h.opening, "closing_before_opening")).max(7).optional(),
});

export const blockedSlotSchema = z.union([
  z.object({ type: z.literal("date"), date: dateStr, reason: z.string().max(200).transform(clean).optional() }),
  z.object({
    type: z.literal("range"), date: dateStr, startTime: timeStr, endTime: timeStr,
    reason: z.string().max(200).transform(clean).optional(),
  }).refine((v) => v.endTime > v.startTime, "end_before_start"),
  z.object({
    type: z.literal("period"), startDate: dateStr, endDate: dateStr,
    reason: z.string().max(200).transform(clean).optional(),
  }).refine((v) => v.endDate >= v.startDate, "end_before_start"),
]);

export const loginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(200),
});
