import { z } from "zod";

// User auth (MVP local only)
export type AuthUser = {
  id: string;
  email: string;
};

// Supported course
export type Course = {
  id: string;
  name: string;
  city?: string;
  state?: string;
  bookingSiteUrl?: string;
  bookingProvider?: string; // e.g., EZLinks, Lightspeed, Unknown
  notes?: string;           // e.g., "opens 7 days prior at 7:00am"
  createdAt: string;
  updatedAt: string;
};

// User credential (username/password only)
export type Credential = {
  id: string;
  userId: string;
  courseId: string;
  username: string;
  passwordEncrypted?: string; // placeholder field—MVP stores plain for mock only
  lastVerifiedAt?: string;
  status: "connected" | "invalid" | "unknown";
  notes?: string;
  createdAt: string;
  updatedAt: string;
};

// Booked tee time (read-only display)
export type Booking = {
  id: string;
  userId: string;
  courseId: string;
  date: string;     // YYYY-MM-DD
  time: string;     // HH:mm
  players: number;  // 1..4
  status: "confirmed" | "failed" | "pending" | "unknown";
  bookingRef?: string;  // optional ref/confirmation
  createdAt: string;
  updatedAt: string;
};

// Zod schemas for validation
export const authUserSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const courseSchema = z.object({
  name: z.string().min(1, "Course name is required"),
  city: z.string().optional(),
  state: z.string().optional(),
  bookingSiteUrl: z.string().url("Please enter a valid URL").optional().or(z.literal("")),
  bookingProvider: z.string().optional(),
  notes: z.string().optional(),
});

export const credentialSchema = z.object({
  courseId: z.string().min(1, "Please select a course"),
  username: z.string().min(1, "Username is required"),
  passwordEncrypted: z.string().min(1, "Password is required"),
  notes: z.string().optional(),
});

export type InsertAuthUser = z.infer<typeof authUserSchema>;
export type InsertCourse = z.infer<typeof courseSchema>;
export type InsertCredential = z.infer<typeof credentialSchema>;
