// Shop-Flow/server/storage.ts
import { users, type User, type InsertUser } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID(); // Manually generate ID for SQLite
    const [user] = await db.insert(users).values({ ...insertUser, id }).returning();
    return user;
  }
}

// Switch the export to use the Database version instead of MemStorage
export const storage = new DatabaseStorage();