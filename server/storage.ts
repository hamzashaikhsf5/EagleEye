import { type AuthUser, type InsertAuthUser } from "@shared/schema";
import { randomUUID } from "crypto";

// Note: This server storage is not used in the static app MVP
// All data is handled via localStorage in the frontend mock API

export interface IStorage {
  getUser(id: string): Promise<AuthUser | undefined>;
  getUserByEmail(email: string): Promise<AuthUser | undefined>;
  createUser(user: InsertAuthUser): Promise<AuthUser>;
}

export class MemStorage implements IStorage {
  private users: Map<string, AuthUser>;

  constructor() {
    this.users = new Map();
  }

  async getUser(id: string): Promise<AuthUser | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<AuthUser | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email,
    );
  }

  async createUser(insertUser: InsertAuthUser): Promise<AuthUser> {
    const id = randomUUID();
    const user: AuthUser = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }
}

export const storage = new MemStorage();
