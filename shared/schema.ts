import { z } from "zod";
import { serial, varchar, text, timestamp, integer, pgTable } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";

// Drizzle table definitions
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(),
  phoneNumber: varchar("phone_number", { length: 20 }),
  phoneNumberHash: varchar("phone_number_hash", { length: 64 }),
  phoneNumberCiphertext: text("phone_number_ciphertext"),
  phoneNumberIv: varchar("phone_number_iv", { length: 255 }),
  phoneNumberTag: varchar("phone_number_tag", { length: 255 }),
  role: varchar("role", { length: 20 }).notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  city: varchar("city", { length: 100 }),
  state: varchar("state", { length: 50 }),
  bookingSiteUrl: text("booking_site_url"),
  siteUrl: text("site_url"), // Alternative field name for API compatibility
  bookingProvider: varchar("booking_provider", { length: 100 }),
  timezone: varchar("timezone", { length: 100 }), // e.g., "America/Los_Angeles"
  bookingWindowDays: integer("booking_window_days"), // How many days in advance you can book
  openTimeLocal: varchar("open_time_local", { length: 10 }), // e.g., "06:00"
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const credentials = pgTable("credentials", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  courseId: integer("course_id").references(() => courses.id).notNull(),
  username: varchar("username", { length: 255 }).notNull(),
  usernameCiphertext: text("username_ciphertext"),
  usernameIv: varchar("username_iv", { length: 255 }),
  usernameTag: varchar("username_tag", { length: 255 }),
  passwordEncrypted: varchar("password_encrypted", { length: 255 }),
  passwordCiphertext: text("password_ciphertext"),
  passwordIv: varchar("password_iv", { length: 255 }),
  passwordTag: varchar("password_tag", { length: 255 }),
  lastVerifiedAt: timestamp("last_verified_at"),
  status: varchar("status", { length: 20 }).notNull().default("unknown"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const paymentCards = pgTable("payment_cards", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  label: varchar("label", { length: 100 }).notNull(),
  cardholderName: varchar("cardholder_name", { length: 255 }).notNull(),
  cardholderNameCiphertext: text("cardholder_name_ciphertext"),
  cardholderNameIv: varchar("cardholder_name_iv", { length: 255 }),
  cardholderNameTag: varchar("cardholder_name_tag", { length: 255 }),
  lastFour: varchar("last_four", { length: 4 }).notNull(),
  expiryMonth: varchar("expiry_month", { length: 2 }).notNull(),
  expiryYear: varchar("expiry_year", { length: 4 }).notNull(),
  brand: varchar("brand", { length: 50 }),
  billingZip: varchar("billing_zip", { length: 20 }),
  billingZipCiphertext: text("billing_zip_ciphertext"),
  billingZipIv: varchar("billing_zip_iv", { length: 255 }),
  billingZipTag: varchar("billing_zip_tag", { length: 255 }),
  cardNumberCiphertext: text("card_number_ciphertext").notNull(),
  cardNumberIv: varchar("card_number_iv", { length: 255 }).notNull(),
  cardNumberTag: varchar("card_number_tag", { length: 255 }).notNull(),
  cvvCiphertext: text("cvv_ciphertext").notNull(),
  cvvIv: varchar("cvv_iv", { length: 255 }).notNull(),
  cvvTag: varchar("cvv_tag", { length: 255 }).notNull(),
  isDefault: integer("is_default").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const bookings = pgTable("bookings", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  courseId: integer("course_id").references(() => courses.id).notNull(),
  date: varchar("date", { length: 10 }).notNull(), // YYYY-MM-DD
  time: varchar("time", { length: 5 }).notNull(),  // HH:mm
  players: integer("players").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("unknown"),
  bookingRef: varchar("booking_ref", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const courseAliases = pgTable("course_aliases", {
  id: serial("id").primaryKey(),
  courseId: integer("course_id").references(() => courses.id).notNull(),
  alias: varchar("alias", { length: 255 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  userPhone: varchar("user_phone", { length: 20 }).notNull(),
  direction: varchar("direction", { length: 10 }).notNull(), // 'inbound' | 'outbound'
  body: text("body").notNull(),
  twilioSid: varchar("twilio_sid", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bookingIntents = pgTable("booking_intents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  courseName: varchar("course_name", { length: 255 }),
  date: varchar("date", { length: 10 }), // YYYY-MM-DD format
  time: varchar("time", { length: 5 }), // HH:mm format
  players: integer("players"),
  status: varchar("status", { length: 30 }).notNull().default("PENDING_INFO"), // PENDING_INFO, READY_FOR_BOOKING_QUEUE, FAILED_INCOMPLETE_INFO
  source: varchar("source", { length: 20 }).notNull().default("sms"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const smsMessages = pgTable("sms_messages", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id),
  bookingIntentId: integer("booking_intent_id").references(() => bookingIntents.id),
  fromNumber: varchar("from_number", { length: 20 }).notNull(),
  body: text("body").notNull(),
  twilioMessageSid: varchar("twilio_message_sid", { length: 100 }).notNull().unique(),
  direction: varchar("direction", { length: 10 }).notNull(), // 'inbound' | 'outbound'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  credentials: many(credentials),
  bookings: many(bookings),
  bookingIntents: many(bookingIntents),
  smsMessages: many(smsMessages),
  paymentCards: many(paymentCards),
}));

export const bookingIntentsRelations = relations(bookingIntents, ({ one, many }) => ({
  user: one(users, {
    fields: [bookingIntents.userId],
    references: [users.id],
  }),
  smsMessages: many(smsMessages),
}));

export const smsMessagesRelations = relations(smsMessages, ({ one }) => ({
  user: one(users, {
    fields: [smsMessages.userId],
    references: [users.id],
  }),
  bookingIntent: one(bookingIntents, {
    fields: [smsMessages.bookingIntentId],
    references: [bookingIntents.id],
  }),
}));

export const coursesRelations = relations(courses, ({ many }) => ({
  credentials: many(credentials),
  bookings: many(bookings),
  aliases: many(courseAliases),
}));

export const credentialsRelations = relations(credentials, ({ one }) => ({
  user: one(users, {
    fields: [credentials.userId],
    references: [users.id],
  }),
  course: one(courses, {
    fields: [credentials.courseId],
    references: [courses.id],
  }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  user: one(users, {
    fields: [bookings.userId],
    references: [users.id],
  }),
  course: one(courses, {
    fields: [bookings.courseId],
    references: [courses.id],
  }),
}));

export const paymentCardsRelations = relations(paymentCards, ({ one }) => ({
  user: one(users, {
    fields: [paymentCards.userId],
    references: [users.id],
  }),
}));

export const courseAliasesRelations = relations(courseAliases, ({ one }) => ({
  course: one(courses, {
    fields: [courseAliases.courseId],
    references: [courses.id],
  }),
}));

// Type definitions for compatibility with existing frontend
export type AuthUser = {
  id: string;
  email: string;
};


// Insert schemas using drizzle-zod
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCourseSchema = createInsertSchema(courses).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCredentialSchema = createInsertSchema(credentials).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  lastVerifiedAt: true,
});

export const insertPaymentCardSchema = createInsertSchema(paymentCards).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertCourseAliasSchema = createInsertSchema(courseAliases).omit({
  id: true,
  createdAt: true,
});

export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
});

export const insertBookingIntentSchema = createInsertSchema(bookingIntents).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertSmsMessageSchema = createInsertSchema(smsMessages).omit({
  id: true,
  createdAt: true,
});

// Inferred types
export type User = typeof users.$inferSelect;
export type Course = typeof courses.$inferSelect;
export type Credential = typeof credentials.$inferSelect;
export type PaymentCard = typeof paymentCards.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type CourseAlias = typeof courseAliases.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type BookingIntent = typeof bookingIntents.$inferSelect;
export type SmsMessage = typeof smsMessages.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type InsertCredential = z.infer<typeof insertCredentialSchema>;
export type InsertPaymentCard = z.infer<typeof insertPaymentCardSchema>;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type InsertCourseAlias = z.infer<typeof insertCourseAliasSchema>;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type InsertBookingIntent = z.infer<typeof insertBookingIntentSchema>;
export type InsertSmsMessage = z.infer<typeof insertSmsMessageSchema>;

// Legacy Zod schemas for validation (keeping for frontend compatibility)
export const authUserSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phoneNumber: z.string().min(10, "Phone number must be at least 10 digits"),
});

export const signInSchema = z.object({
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

export const paymentCardSchema = z.object({
  label: z.string().min(1, "Label is required"),
  cardholderName: z.string().min(1, "Cardholder name is required"),
  cardNumber: z.string().min(13, "Card number must be at least 13 digits").max(19, "Card number must be at most 19 digits").regex(/^\d+$/, "Card number must contain only digits"),
  expiryMonth: z.string().regex(/^(0[1-9]|1[0-2])$/, "Invalid month (01-12)"),
  expiryYear: z.string().regex(/^\d{4}$/, "Invalid year (YYYY)"),
  cvv: z.string().min(3, "CVV must be 3-4 digits").max(4, "CVV must be 3-4 digits").regex(/^\d+$/, "CVV must contain only digits"),
  billingZip: z.string().optional(),
  isDefault: z.boolean().optional(),
});

export type PaymentCardFormData = z.infer<typeof paymentCardSchema>;

export type InsertAuthUser = z.infer<typeof authUserSchema>;
