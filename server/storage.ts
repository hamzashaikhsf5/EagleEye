import { users, courses, credentials, bookings, courseAliases, type User, type Course, type Credential, type Booking, type InsertUser, type InsertCourse, type InsertCredential, type InsertBooking } from "@shared/schema";
import { db } from "./db";
import { eq, desc, or, like, sql } from "drizzle-orm";

// Database storage implementation using PostgreSQL via Drizzle ORM

export interface IStorage {
  // User operations
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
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
  getBooking(id: number): Promise<Booking | undefined>;
  createBooking(booking: InsertBooking): Promise<Booking>;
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

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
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
}

export const storage = new DatabaseStorage();
