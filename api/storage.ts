import { 
  collections, catalogRequests, contactRequests, siteContent, telegramSettings, users,
  type Collection, type InsertCollection, type CatalogRequest, type InsertCatalogRequest,
  type ContactRequest, type InsertContactRequest, type SiteContent, type InsertSiteContent,
  type TelegramSettings, type InsertTelegramSettings, type User, type InsertUser
} from "../shared/schema.js";
import { db } from "./db.js";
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
  initializeDefaultContent(): Promise<void>;
  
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

  async initializeDefaultContent(): Promise<void> {
    const defaultContent: InsertSiteContent[] = [
      // Hero section
      {
        key: 'hero.title',
        contentRu: 'ШВЕЙНАЯ ФАБРИКА AMANDA BRAND',
        contentEn: 'SEWING FACTORY AMANDA BRAND',
        fontFamily: 'inherit',
        textColor: '#ffffff',
        backgroundType: 'none',
        backgroundColor: '#ffffff',
        backgroundImage: '',
        backgroundOpacity: '100',
        backgroundBlur: '0'
      },
      {
        key: 'hero.subtitle',
        contentRu: 'Первое интеллектуальное швейное предприятие в Кыргызстане и Центральной Азии, предлагающее полный цикл производства одежды под ключ.',
        contentEn: 'The first intelligent sewing enterprise in Kyrgyzstan and Central Asia, offering a complete cycle of clothing production turnkey.',
        fontFamily: 'inherit',
        textColor: '#ffffff'
      },
      {
        key: 'hero.description',
        contentRu: 'Занимаемся оптовым пошивом одежды (рубашки, блузки и платья) под ключ под бренд для селлеров маркетплейсов, для брендов одежды, а также для магазинов одежды и школ.',
        contentEn: 'We engage in wholesale clothing manufacturing (shirts, blouses, and dresses) turnkey under brand for marketplace sellers, clothing brands, as well as for clothing stores and schools.',
        fontFamily: 'inherit',
        textColor: '#ffffff'
      },
      {
        key: 'hero.details',
        contentRu: '',
        contentEn: '',
        fontFamily: 'inherit',
        textColor: '#000000'
      },
      // Collections section
      {
        key: 'collections.title',
        contentRu: 'Наши коллекции',
        contentEn: 'Our Collections',
        fontFamily: 'inherit',
        textColor: '#000000',
        backgroundType: 'none',
        backgroundColor: '#ffffff',
        backgroundImage: '',
        backgroundOpacity: '100',
        backgroundBlur: '0'
      },
      {
        key: 'collections.description',
        contentRu: 'Оставьте свои контактные данные и получите доступ к нашим эксклюзивным коллекциям',
        contentEn: 'Leave your contact details and get access to our exclusive collections',
        fontFamily: 'inherit',
        textColor: '#000000'
      },
      // Why Us section
      {
        key: 'why_us.title',
        contentRu: 'Почему клиенты выбирают нас?',
        contentEn: 'Why do clients choose us?',
        fontFamily: 'inherit',
        textColor: '#000000',
        backgroundType: 'none',
        backgroundColor: '#ffffff',
        backgroundImage: '',
        backgroundOpacity: '100',
        backgroundBlur: '0'
      },
      {
        key: 'why_us.description',
        contentRu: '',
        contentEn: '',
        fontFamily: 'inherit',
        textColor: '#000000'
      },
      // Production section
      {
        key: 'production.title',
        contentRu: 'Производство №1 в Кыргызстане и ЦА',
        contentEn: 'Production #1 in Kyrgyzstan and CA',
        fontFamily: 'inherit',
        textColor: '#ffffff',
        backgroundType: 'none',
        backgroundColor: '#ffffff',
        backgroundImage: '',
        backgroundOpacity: '100',
        backgroundBlur: '0'
      },
      {
        key: 'production.description',
        contentRu: 'Мы используем новейшее оборудование от ведущих мировых производителей для создания высококачественных изделий',
        contentEn: 'We use the latest equipment from leading world manufacturers to create high-quality products',
        fontFamily: 'inherit',
        textColor: '#ffffff'
      },
      // Contact section
      {
        key: 'contact.title',
        contentRu: 'Как с нами связаться?',
        contentEn: 'How to contact us?',
        fontFamily: 'inherit',
        textColor: '#000000'
      },
      {
        key: 'contact.description',
        contentRu: '',
        contentEn: '',
        fontFamily: 'inherit',
        textColor: '#000000'
      },
      // Footer section
      {
        key: 'footer.description',
        contentRu: '',
        contentEn: '',
        fontFamily: 'inherit',
        textColor: '#ffffff'
      }
    ];

    // Only initialize if content doesn't exist
    for (const content of defaultContent) {
      const existing = await this.getSiteContentByKey(content.key);
      if (!existing) {
        await this.createOrUpdateSiteContent(content);
      }
    }
  }
}

export const storage = new DatabaseStorage();
