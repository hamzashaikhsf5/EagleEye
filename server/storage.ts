import { users, courses, credentials, bookings, courseAliases, messages, bookingIntents, smsMessages, paymentCards, type User, type Course, type Credential, type Booking, type Message, type BookingIntent, type SmsMessage, type PaymentCard, type InsertUser, type InsertCourse, type InsertCredential, type InsertBooking, type InsertMessage, type InsertBookingIntent, type InsertSmsMessage, type InsertPaymentCard } from "@shared/schema";
import { db } from "./db";
import { eq, desc, or, like, sql, and } from "drizzle-orm";
import { hashForLookup } from "./services/encryption";

// Database storage implementation using PostgreSQL via Drizzle ORM

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByPhoneNumber(phoneNumber: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  
  // Course operations
  getCourses(): Promise<Course[]>;
  getCourse(id: number): Promise<Course | undefined>;
  createCourse(course: InsertCourse): Promise<Course>;
  updateCourse(id: number, course: Partial<InsertCourse>): Promise<Course | undefined>;
  deleteCourse(id: number): Promise<boolean>;
  searchCoursesByName(searchName: string): Promise<Course[]>;
  
  // Credential operations
  getCredentials(userId: number): Promise<Credential[]>;
  getCredential(id: number): Promise<Credential | undefined>;
  createCredential(credential: InsertCredential): Promise<Credential>;
  updateCredential(id: number, credential: Partial<InsertCredential>): Promise<Credential | undefined>;
  deleteCredential(id: number): Promise<boolean>;
  getCredentialsByCourse(courseId: number): Promise<Credential[]>;
  
  // Booking operations
  getBookings(userId: number): Promise<Booking[]>;
  getAllBookings(): Promise<Array<Booking & { user: User; course: Course }>>;
  getBooking(id: number): Promise<Booking | undefined>;
  createBooking(booking: InsertBooking): Promise<Booking>;
  updateBooking(id: number, updates: { status?: string; bookingRef?: string | null }): Promise<Booking | undefined>;
  getBookingStats(): Promise<{ weekly: number; monthly: number; allTime: number; successRate: number }>;
  
  // Message operations
  getMessages(): Promise<Message[]>;
  getMessagesByPhone(userPhone: string): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
  getConversations(): Promise<Array<{ userPhone: string; lastMessage: Message; messageCount: number }>>;
  
  // Booking Intent operations
  getBookingIntent(id: number): Promise<BookingIntent | undefined>;
  getActiveBookingIntent(userId: number): Promise<BookingIntent | undefined>;
  createBookingIntent(intent: InsertBookingIntent): Promise<BookingIntent>;
  updateBookingIntent(id: number, intent: Partial<InsertBookingIntent>): Promise<BookingIntent | undefined>;
  
  // SMS Message operations
  getSmsMessage(twilioMessageSid: string): Promise<SmsMessage | undefined>;
  createSmsMessage(message: InsertSmsMessage): Promise<SmsMessage>;
  getSmsMessagesByIntent(intentId: number): Promise<SmsMessage[]>;
  
  // Payment Card operations
  getPaymentCards(userId: number): Promise<PaymentCard[]>;
  getPaymentCard(id: number): Promise<PaymentCard | undefined>;
  createPaymentCard(card: InsertPaymentCard): Promise<PaymentCard>;
  updatePaymentCard(id: number, card: Partial<InsertPaymentCard>): Promise<PaymentCard | undefined>;
  deletePaymentCard(id: number): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByPhoneNumber(phoneNumber: string): Promise<User | undefined> {
    const hash = hashForLookup(phoneNumber);
    const [user] = await db.select().from(users).where(
      or(
        eq(users.phoneNumberHash, hash),
        eq(users.phoneNumber, phoneNumber)
      )
    );
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined> {
    const [updatedUser] = await db
      .update(users)
      .set({ ...user, updatedAt: new Date() })
      .where(eq(users.id, id))
      .returning();
    return updatedUser || undefined;
  }
  
  // Course operations
  async getCourses(): Promise<Course[]> {
    return await db.select().from(courses).orderBy(desc(courses.createdAt));
  }

  async getCourse(id: number): Promise<Course | undefined> {
    const [course] = await db.select().from(courses).where(eq(courses.id, id));
    return course || undefined;
  }

  async createCourse(course: InsertCourse): Promise<Course> {
    const [newCourse] = await db
      .insert(courses)
      .values(course)
      .returning();
    return newCourse;
  }

  async updateCourse(id: number, course: Partial<InsertCourse>): Promise<Course | undefined> {
    const [updatedCourse] = await db
      .update(courses)
      .set({ ...course, updatedAt: new Date() })
      .where(eq(courses.id, id))
      .returning();
    return updatedCourse || undefined;
  }

  async deleteCourse(id: number): Promise<boolean> {
    const result = await db.delete(courses).where(eq(courses.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async searchCoursesByName(searchName: string): Promise<Course[]> {
    // Search for courses by name or aliases (case-insensitive)
    // Use PostgreSQL's LOWER() for case-insensitive comparison
    const aliasMatches = await db
      .select({ courseId: courseAliases.courseId })
      .from(courseAliases)
      .where(sql`LOWER(${courseAliases.alias}) LIKE ${`%${searchName}%`}`);
    
    const aliasedCourseIds = aliasMatches.map(m => m.courseId);
    
    // Return courses that match by name OR have matching aliases
    const allCourses = await db.select().from(courses);
    return allCourses.filter(course => 
      course.name.toLowerCase().includes(searchName) || 
      aliasedCourseIds.includes(course.id)
    );
  }
  
  // Credential operations
  async getCredentials(userId: number): Promise<Credential[]> {
    return await db.select().from(credentials)
      .where(eq(credentials.userId, userId))
      .orderBy(desc(credentials.createdAt));
  }

  async getCredential(id: number): Promise<Credential | undefined> {
    const [credential] = await db.select().from(credentials).where(eq(credentials.id, id));
    return credential || undefined;
  }

  async createCredential(credential: InsertCredential): Promise<Credential> {
    const [newCredential] = await db
      .insert(credentials)
      .values(credential)
      .returning();
    return newCredential;
  }

  async updateCredential(id: number, credential: Partial<InsertCredential>): Promise<Credential | undefined> {
    const [updatedCredential] = await db
      .update(credentials)
      .set({ ...credential, updatedAt: new Date() })
      .where(eq(credentials.id, id))
      .returning();
    return updatedCredential || undefined;
  }

  async deleteCredential(id: number): Promise<boolean> {
    const result = await db.delete(credentials).where(eq(credentials.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }

  async getCredentialsByCourse(courseId: number): Promise<Credential[]> {
    return await db.select().from(credentials)
      .where(eq(credentials.courseId, courseId))
      .orderBy(desc(credentials.createdAt));
  }
  
  // Booking operations
  async getBookings(userId: number): Promise<Booking[]> {
    return await db.select().from(bookings)
      .where(eq(bookings.userId, userId))
      .orderBy(desc(bookings.createdAt));
  }

  async getBooking(id: number): Promise<Booking | undefined> {
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id));
    return booking || undefined;
  }

  async createBooking(booking: InsertBooking): Promise<Booking> {
    const [newBooking] = await db
      .insert(bookings)
      .values(booking)
      .returning();
    return newBooking;
  }

  async updateBooking(id: number, updates: { status?: string; bookingRef?: string | null }): Promise<Booking | undefined> {
    const [updatedBooking] = await db
      .update(bookings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(bookings.id, id))
      .returning();
    return updatedBooking || undefined;
  }

  async getAllBookings(): Promise<Array<Booking & { user: User; course: Course }>> {
    const allBookings = await db.select().from(bookings).orderBy(desc(bookings.createdAt));
    const result = await Promise.all(
      allBookings.map(async (booking) => {
        const [user] = await db.select().from(users).where(eq(users.id, booking.userId));
        const [course] = await db.select().from(courses).where(eq(courses.id, booking.courseId));
        return { ...booking, user, course };
      })
    );
    return result;
  }

  async getBookingStats(): Promise<{ weekly: number; monthly: number; allTime: number; successRate: number }> {
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const allBookings = await db.select().from(bookings);
    
    const successfulBookings = allBookings.filter(b => b.status === 'success' || b.status === 'confirmed');
    const weekly = successfulBookings.filter(b => b.createdAt && b.createdAt >= weekAgo).length;
    const monthly = successfulBookings.filter(b => b.createdAt && b.createdAt >= monthStart).length;
    const allTime = successfulBookings.length;
    const successRate = allBookings.length > 0 ? (successfulBookings.length / allBookings.length) * 100 : 0;

    return { weekly, monthly, allTime, successRate };
  }

  // Message operations
  async getMessages(): Promise<Message[]> {
    return await db.select().from(messages).orderBy(desc(messages.createdAt));
  }

  async getMessagesByPhone(userPhone: string): Promise<Message[]> {
    return await db.select().from(messages)
      .where(eq(messages.userPhone, userPhone))
      .orderBy(messages.createdAt);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const [newMessage] = await db
      .insert(messages)
      .values(message)
      .returning();
    return newMessage;
  }

  async getConversations(): Promise<Array<{ userPhone: string; lastMessage: Message; messageCount: number }>> {
    const allMessages = await db.select().from(messages).orderBy(desc(messages.createdAt));
    
    const phoneMap = new Map<string, { lastMessage: Message; messageCount: number }>();
    
    for (const message of allMessages) {
      if (!phoneMap.has(message.userPhone)) {
        phoneMap.set(message.userPhone, { lastMessage: message, messageCount: 1 });
      } else {
        const existing = phoneMap.get(message.userPhone)!;
        existing.messageCount++;
      }
    }

    return Array.from(phoneMap.entries()).map(([userPhone, data]) => ({
      userPhone,
      lastMessage: data.lastMessage,
      messageCount: data.messageCount,
    }));
  }

  // Booking Intent operations
  async getBookingIntent(id: number): Promise<BookingIntent | undefined> {
    const [intent] = await db.select().from(bookingIntents).where(eq(bookingIntents.id, id));
    return intent || undefined;
  }

  async getActiveBookingIntent(userId: number): Promise<BookingIntent | undefined> {
    const [intent] = await db
      .select()
      .from(bookingIntents)
      .where(and(
        eq(bookingIntents.userId, userId),
        eq(bookingIntents.status, 'PENDING_INFO')
      ))
      .orderBy(desc(bookingIntents.createdAt))
      .limit(1);
    return intent || undefined;
  }

  async createBookingIntent(intent: InsertBookingIntent): Promise<BookingIntent> {
    const [newIntent] = await db
      .insert(bookingIntents)
      .values(intent)
      .returning();
    return newIntent;
  }

  async updateBookingIntent(id: number, intent: Partial<InsertBookingIntent>): Promise<BookingIntent | undefined> {
    const [updatedIntent] = await db
      .update(bookingIntents)
      .set({ ...intent, updatedAt: new Date() })
      .where(eq(bookingIntents.id, id))
      .returning();
    return updatedIntent || undefined;
  }

  // SMS Message operations
  async getSmsMessage(twilioMessageSid: string): Promise<SmsMessage | undefined> {
    const [message] = await db
      .select()
      .from(smsMessages)
      .where(eq(smsMessages.twilioMessageSid, twilioMessageSid));
    return message || undefined;
  }

  async createSmsMessage(message: InsertSmsMessage): Promise<SmsMessage> {
    const [newMessage] = await db
      .insert(smsMessages)
      .values(message)
      .returning();
    return newMessage;
  }

  async getSmsMessagesByIntent(intentId: number): Promise<SmsMessage[]> {
    return await db
      .select()
      .from(smsMessages)
      .where(eq(smsMessages.bookingIntentId, intentId))
      .orderBy(smsMessages.createdAt);
  }

  async getPaymentCards(userId: number): Promise<PaymentCard[]> {
    return await db.select().from(paymentCards)
      .where(eq(paymentCards.userId, userId))
      .orderBy(desc(paymentCards.createdAt));
  }

  async getPaymentCard(id: number): Promise<PaymentCard | undefined> {
    const [card] = await db.select().from(paymentCards).where(eq(paymentCards.id, id));
    return card || undefined;
  }

  async createPaymentCard(card: InsertPaymentCard): Promise<PaymentCard> {
    const [newCard] = await db
      .insert(paymentCards)
      .values(card)
      .returning();
    return newCard;
  }

  async updatePaymentCard(id: number, card: Partial<InsertPaymentCard>): Promise<PaymentCard | undefined> {
    const [updatedCard] = await db
      .update(paymentCards)
      .set({ ...card, updatedAt: new Date() })
      .where(eq(paymentCards.id, id))
      .returning();
    return updatedCard || undefined;
  }

  async deletePaymentCard(id: number): Promise<boolean> {
    const result = await db.delete(paymentCards).where(eq(paymentCards.id, id));
    return result.rowCount !== null && result.rowCount > 0;
  }
}

export const storage = new DatabaseStorage();
