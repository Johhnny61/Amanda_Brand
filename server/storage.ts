import { 
  collections, catalogRequests, contactRequests, siteContent, telegramSettings, users,
  type Collection, type InsertCollection, type CatalogRequest, type InsertCatalogRequest,
  type ContactRequest, type InsertContactRequest, type SiteContent, type InsertSiteContent,
  type TelegramSettings, type InsertTelegramSettings, type User, type InsertUser
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  // Collections
  getCollections(): Promise<Collection[]>;
  getCollection(id: string): Promise<Collection | undefined>;
  createCollection(collection: InsertCollection): Promise<Collection>;
  updateCollection(id: string, collection: Partial<InsertCollection>): Promise<Collection>;
  deleteCollection(id: string): Promise<void>;
  
  // Catalog Requests
  getCatalogRequests(): Promise<CatalogRequest[]>;
  createCatalogRequest(request: InsertCatalogRequest): Promise<CatalogRequest>;
  
  // Contact Requests
  getContactRequests(): Promise<ContactRequest[]>;
  createContactRequest(request: InsertContactRequest): Promise<ContactRequest>;
  
  // Site Content
  getSiteContent(): Promise<SiteContent[]>;
  getSiteContentByKey(key: string): Promise<SiteContent | undefined>;
  createOrUpdateSiteContent(content: InsertSiteContent): Promise<SiteContent>;
  
  // Telegram Settings
  getTelegramSettings(): Promise<TelegramSettings | undefined>;
  updateTelegramSettings(settings: InsertTelegramSettings): Promise<TelegramSettings>;
  
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<InsertUser>): Promise<User>;
}

export class DatabaseStorage implements IStorage {
  async getCollections(): Promise<Collection[]> {
    return await db.select().from(collections).where(eq(collections.isActive, true));
  }

  async getCollection(id: string): Promise<Collection | undefined> {
    const [collection] = await db.select().from(collections).where(eq(collections.id, id));
    return collection || undefined;
  }

  async createCollection(collection: InsertCollection): Promise<Collection> {
    const [newCollection] = await db.insert(collections).values(collection as any).returning();
    return newCollection;
  }

  async updateCollection(id: string, collection: Partial<InsertCollection>): Promise<Collection> {
    const updateData: any = { ...collection, updatedAt: new Date() };
    const [updatedCollection] = await db
      .update(collections)
      .set(updateData)
      .where(eq(collections.id, id))
      .returning();
    return updatedCollection;
  }

  async deleteCollection(id: string): Promise<void> {
    await db.update(collections).set({ isActive: false }).where(eq(collections.id, id));
  }

  async getCatalogRequests(): Promise<CatalogRequest[]> {
    return await db.select().from(catalogRequests);
  }

  async createCatalogRequest(request: InsertCatalogRequest): Promise<CatalogRequest> {
    const [newRequest] = await db.insert(catalogRequests).values(request).returning();
    return newRequest;
  }

  async getContactRequests(): Promise<ContactRequest[]> {
    return await db.select().from(contactRequests);
  }

  async createContactRequest(request: InsertContactRequest): Promise<ContactRequest> {
    const [newRequest] = await db.insert(contactRequests).values(request).returning();
    return newRequest;
  }

  async getSiteContent(): Promise<SiteContent[]> {
    return await db.select().from(siteContent);
  }

  async getSiteContentByKey(key: string): Promise<SiteContent | undefined> {
    const [content] = await db.select().from(siteContent).where(eq(siteContent.key, key));
    return content || undefined;
  }

  async createOrUpdateSiteContent(content: InsertSiteContent): Promise<SiteContent> {
    const existing = await this.getSiteContentByKey(content.key);
    
    if (existing) {
      const [updated] = await db
        .update(siteContent)
        .set({ ...content, updatedAt: new Date() })
        .where(eq(siteContent.key, content.key))
        .returning();
      return updated;
    } else {
      const [newContent] = await db.insert(siteContent).values(content).returning();
      return newContent;
    }
  }

  async getTelegramSettings(): Promise<TelegramSettings | undefined> {
    const [settings] = await db.select().from(telegramSettings).where(eq(telegramSettings.isActive, true));
    return settings || undefined;
  }

  async updateTelegramSettings(settings: InsertTelegramSettings): Promise<TelegramSettings> {
    // Deactivate existing settings
    await db.update(telegramSettings).set({ isActive: false });
    
    // Insert new settings
    const [newSettings] = await db.insert(telegramSettings).values(settings).returning();
    return newSettings;
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async updateUser(id: string, updates: Partial<InsertUser>): Promise<User> {
    const [updatedUser] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return updatedUser;
  }
}

export const storage = new DatabaseStorage();
