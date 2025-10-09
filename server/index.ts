import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import ConnectPgSimple from "connect-pg-simple";
import { Pool } from "@neondatabase/serverless";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";

const app = express();

// Health check endpoints FIRST - before any middleware
// This ensures deployment health checks work correctly
// Using /__health path to avoid conflicts with frontend routes
app.get("/__health", (_req, res) => {
  res.status(200).json({ status: "OK" });
});

app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "OK" });
});

// Also respond to root path for deployment health checks
app.get("/", (req, res, next) => {
  // Only respond to health checks, not regular browser requests
  const userAgent = req.get('user-agent') || '';
  const isHealthCheck = userAgent.includes('health') || 
                        userAgent.includes('probe') ||
                        userAgent.includes('check') ||
                        req.get('x-health-check') ||
                        !userAgent.includes('Mozilla'); // Not a browser
  
  if (isHealthCheck) {
    return res.status(200).json({ status: "OK" });
  }
  
  // Pass through to Vite/static middleware for regular requests
  next();
});

// PostgreSQL session store
const PgStore = ConnectPgSimple(session);
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

// Session configuration
app.use(
  session({
    store: new PgStore({
      pool,
      tableName: "session",
      createTableIfMissing: true,
    }),
    secret:
      process.env.SESSION_SECRET ||
      "amanda-brand-secret-key-change-in-production",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
      sameSite: "lax",
    },
  }),
);

declare module "http" {
  interface IncomingMessage {
    rawBody: unknown;
  }
}
app.use(
  express.json({
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  }),
);
app.use(express.urlencoded({ extended: false }));

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

async function startServer() {
  // Initialize default admin user if not exists
  const { initializeDefaultAdmin } = await import("./init-admin");
  await initializeDefaultAdmin();

  // Initialize default site content if not exists
  const { storage } = await import("./storage");
  await storage.initializeDefaultContent();

  const server = await registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";

    res.status(status).json({ message });
    throw err;
  });

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // ALWAYS serve the app on the port specified in the environment variable PORT
  // Other ports are firewalled. Default to 5000 if not specified.
  // this serves both the API and the client.
  // It is the only port that is not firewalled.
  const port = parseInt(process.env.PORT || "5000", 10);
  
  return new Promise<typeof server>((resolve) => {
    server.listen({
      port,
      host: "0.0.0.0",
      reusePort: true,
    }, () => {
      log(`serving on port ${port}`);
      resolve(server);
    });
  });
}

// Start server and keep process alive
let httpServer: any;

startServer().then((server) => {
  httpServer = server;
  console.log('Server started successfully');
}).catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});

// Handle graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  if (httpServer) {
    httpServer.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  if (httpServer) {
    httpServer.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
});
