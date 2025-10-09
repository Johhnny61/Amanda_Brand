import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage.js";
import { 
  insertCollectionSchema, insertCatalogRequestSchema, insertContactRequestSchema,
  insertSiteContentSchema, insertTelegramSettingsSchema
} from "../shared/schema.js";
import bcrypt from "bcrypt";

// Telegram Bot functionality
async function sendToTelegram(message: string) {
  try {
    const telegramSettings = await storage.getTelegramSettings();
    if (!telegramSettings) {
      console.error("Telegram settings not configured");
      return;
    }

    const { botToken, chatId } = telegramSettings;
    const telegramUrl = `https://api.telegram.org/bot${botToken}/sendMessage`;

    const response = await fetch(telegramUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'HTML'
      })
    });

    if (!response.ok) {
      throw new Error(`Telegram API error: ${response.status}`);
    }

    const result = await response.json();
    console.log('Message sent to Telegram:', result);
  } catch (error) {
    console.error('Error sending to Telegram:', error);
  }
}

function formatCatalogRequestMessage(request: any, collectionName?: string) {
  return `🆕 <b>Новая заявка на каталог</b>

📚 <b>Коллекция:</b> ${collectionName || 'Общий каталог'}
👤 <b>Имя:</b> ${request.name}
📱 <b>Телефон:</b> ${request.phone}
📧 <b>Email:</b> ${request.email}
${request.message ? `💬 <b>Сообщение:</b> ${request.message}` : ''}

📅 <b>Дата:</b> ${new Date().toLocaleString('ru-RU')}`;
}

function formatContactMessage(request: any) {
  return `📞 <b>Новое обращение</b>

👤 <b>Имя:</b> ${request.name}
📱 <b>Телефон:</b> ${request.phone}
📧 <b>Email:</b> ${request.email}
${request.message ? `💬 <b>Сообщение:</b> ${request.message}` : ''}

📅 <b>Дата:</b> ${new Date().toLocaleString('ru-RU')}`;
}

// Auth middleware
function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Auth API
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      
      console.log('[LOGIN] Attempt for username:', username);
      
      if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
      }

      const user = await storage.getUserByUsername(username);
      
      if (!user) {
        console.log('[LOGIN] User not found:', username);
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      
      if (!isPasswordValid) {
        console.log('[LOGIN] Invalid password for user:', username);
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      req.session.userId = user.id;
      req.session.username = user.username;
      
      console.log('[LOGIN] Success! User ID:', user.id, 'Session ID:', req.sessionID);
      
      res.json({ 
        id: user.id, 
        username: user.username,
        role: user.role 
      });
    } catch (error) {
      console.error('[LOGIN] Error:', error);
      res.status(500).json({ error: 'Failed to login' });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    req.session.destroy((err) => {
      if (err) {
        console.error('Error destroying session:', err);
        return res.status(500).json({ error: 'Failed to logout' });
      }
      res.json({ success: true });
    });
  });

  app.get('/api/auth/me', async (req, res) => {
    console.log('[AUTH/ME] Session check - Session ID:', req.sessionID, 'User ID:', req.session?.userId);
    
    if (req.session && req.session.userId) {
      const user = await storage.getUser(req.session.userId);
      if (user) {
        console.log('[AUTH/ME] User found:', user.username);
        return res.json({ 
          id: user.id, 
          username: user.username,
          role: user.role 
        });
      }
      console.log('[AUTH/ME] User not found for ID:', req.session.userId);
    } else {
      console.log('[AUTH/ME] No session or userId');
    }
    res.status(401).json({ error: 'Not authenticated' });
  });

  app.put('/api/auth/change-password', requireAuth, async (req, res) => {
    try {
      const { currentPassword, newPassword, newUsername } = req.body;
      
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password required' });
      }

      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }

      const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
      if (!isPasswordValid) {
        return res.status(401).json({ error: 'Current password is incorrect' });
      }

      const updates: any = {};
      
      if (newPassword) {
        updates.password = await bcrypt.hash(newPassword, 10);
      }
      
      if (newUsername && newUsername !== user.username) {
        updates.username = newUsername;
        req.session.username = newUsername;
      }

      await storage.updateUser(user.id, updates);
      
      res.json({ success: true, username: newUsername || user.username });
    } catch (error) {
      console.error('Error changing password:', error);
      res.status(500).json({ error: 'Failed to change password' });
    }
  });

  // Collections API
  app.get('/api/collections', async (req, res) => {
    try {
      const collections = await storage.getCollections();
      res.json(collections);
    } catch (error) {
      console.error('Error getting collections:', error);
      res.status(500).json({ error: 'Failed to get collections' });
    }
  });

  app.get('/api/collections/:id', async (req, res) => {
    try {
      const collection = await storage.getCollection(req.params.id);
      if (!collection) {
        return res.status(404).json({ error: 'Collection not found' });
      }
      res.json(collection);
    } catch (error) {
      console.error('Error getting collection:', error);
      res.status(500).json({ error: 'Failed to get collection' });
    }
  });

  app.post('/api/collections', requireAuth, async (req, res) => {
    try {
      const validatedData = insertCollectionSchema.parse(req.body);
      const collection = await storage.createCollection(validatedData);
      res.status(201).json(collection);
    } catch (error) {
      console.error('Error creating collection:', error);
      res.status(400).json({ error: 'Invalid collection data' });
    }
  });

  app.put('/api/collections/:id', requireAuth, async (req, res) => {
    try {
      const validatedData = insertCollectionSchema.partial().parse(req.body);
      const collection = await storage.updateCollection(req.params.id, validatedData);
      res.json(collection);
    } catch (error) {
      console.error('Error updating collection:', error);
      res.status(400).json({ error: 'Invalid collection data' });
    }
  });

  app.delete('/api/collections/:id', requireAuth, async (req, res) => {
    try {
      await storage.deleteCollection(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error('Error deleting collection:', error);
      res.status(500).json({ error: 'Failed to delete collection' });
    }
  });

  // Catalog Requests API
  app.get('/api/catalog-requests', requireAuth, async (req, res) => {
    try {
      const requests = await storage.getCatalogRequests();
      res.json(requests);
    } catch (error) {
      console.error('Error getting catalog requests:', error);
      res.status(500).json({ error: 'Failed to get catalog requests' });
    }
  });

  app.post('/api/catalog-requests', async (req, res) => {
    try {
      const validatedData = insertCatalogRequestSchema.parse(req.body);
      const request = await storage.createCatalogRequest(validatedData);
      
      // Get collection name for Telegram message
      let collectionName = 'Общий каталог';
      if (validatedData.collectionId) {
        const collection = await storage.getCollection(validatedData.collectionId);
        if (collection) {
          collectionName = collection.name;
        }
      }

      // Send to Telegram
      const telegramMessage = formatCatalogRequestMessage(validatedData, collectionName);
      await sendToTelegram(telegramMessage);

      res.status(201).json(request);
    } catch (error) {
      console.error('Error creating catalog request:', error);
      res.status(400).json({ error: 'Invalid request data' });
    }
  });

  // Contact Requests API
  app.get('/api/contact-requests', requireAuth, async (req, res) => {
    try {
      const requests = await storage.getContactRequests();
      res.json(requests);
    } catch (error) {
      console.error('Error getting contact requests:', error);
      res.status(500).json({ error: 'Failed to get contact requests' });
    }
  });

  app.post('/api/contact-requests', async (req, res) => {
    try {
      const validatedData = insertContactRequestSchema.parse(req.body);
      const request = await storage.createContactRequest(validatedData);
      
      // Send to Telegram
      const telegramMessage = formatContactMessage(validatedData);
      await sendToTelegram(telegramMessage);

      res.status(201).json(request);
    } catch (error) {
      console.error('Error creating contact request:', error);
      res.status(400).json({ error: 'Invalid request data' });
    }
  });

  // Site Content API
  app.get('/api/site-content', async (req, res) => {
    try {
      const content = await storage.getSiteContent();
      res.json(content);
    } catch (error) {
      console.error('Error getting site content:', error);
      res.status(500).json({ error: 'Failed to get site content' });
    }
  });

  app.get('/api/site-content/:key', async (req, res) => {
    try {
      const content = await storage.getSiteContentByKey(req.params.key);
      if (!content) {
        return res.status(404).json({ error: 'Content not found' });
      }
      res.json(content);
    } catch (error) {
      console.error('Error getting site content:', error);
      res.status(500).json({ error: 'Failed to get site content' });
    }
  });

  app.post('/api/site-content', requireAuth, async (req, res) => {
    try {
      const validatedData = insertSiteContentSchema.parse(req.body);
      const content = await storage.createOrUpdateSiteContent(validatedData);
      res.json(content);
    } catch (error) {
      console.error('Error updating site content:', error);
      res.status(400).json({ error: 'Invalid content data' });
    }
  });

  // Telegram Settings API
  app.get('/api/telegram-settings', async (req, res) => {
    try {
      const settings = await storage.getTelegramSettings();
      // Don't expose bot token in response
      if (settings) {
        const { botToken, ...safeSettings } = settings;
        res.json({ ...safeSettings, hasBotToken: !!botToken });
      } else {
        res.json(null);
      }
    } catch (error) {
      console.error('Error getting telegram settings:', error);
      res.status(500).json({ error: 'Failed to get telegram settings' });
    }
  });

  app.post('/api/telegram-settings', requireAuth, async (req, res) => {
    try {
      const validatedData = insertTelegramSettingsSchema.parse(req.body);
      const settings = await storage.updateTelegramSettings(validatedData);
      const { botToken, ...safeSettings } = settings;
      res.json({ ...safeSettings, hasBotToken: !!botToken });
    } catch (error) {
      console.error('Error updating telegram settings:', error);
      res.status(400).json({ error: 'Invalid telegram settings data' });
    }
  });

  // SEO Sitemap
  app.get('/sitemap.xml', async (req, res) => {
    try {
      const collections = await storage.getCollections();
      const baseUrl = process.env.BASE_URL || 'https://amandabrand.com';
      
      let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>${baseUrl}/#collections</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${baseUrl}/#why-us</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.7</priority>
  </url>
  <url>
    <loc>${baseUrl}/#contacts</loc>
    <lastmod>${new Date().toISOString()}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`;

      collections.forEach(collection => {
        sitemap += `
  <url>
    <loc>${baseUrl}/#collection-${collection.id}</loc>
    <lastmod>${collection.updatedAt.toISOString()}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.6</priority>
  </url>`;
      });

      sitemap += `
</urlset>`;

      res.set('Content-Type', 'application/xml');
      res.send(sitemap);
    } catch (error) {
      console.error('Error generating sitemap:', error);
      res.status(500).json({ error: 'Failed to generate sitemap' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
