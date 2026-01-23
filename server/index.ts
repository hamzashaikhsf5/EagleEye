import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import MemoryStore from "memorystore";
import { registerRoutes } from "./routes";
import { registerAdminRoutes } from "./admin";
import { registerSmsRoutes } from "./sms";
import { setupVite, serveStatic, log } from "./vite";
import { seedDatabase } from "./seed";
import { initializeAdapters } from "./services/automation";

const app = express();

// Trust proxy for production deployments behind HTTPS-terminating proxies
if (process.env.NODE_ENV === 'production') {
  app.set('trust proxy', 1);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Verify SESSION_SECRET is configured (fail closed for security)
if (!process.env.SESSION_SECRET) {
  console.error('FATAL: SESSION_SECRET environment variable is required for admin authentication');
  process.exit(1);
}

const MemoryStoreSession = MemoryStore(session);

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: new MemoryStoreSession({
      checkPeriod: 86400000,
    }),
    cookie: {
      maxAge: 24 * 60 * 60 * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
    },
  })
);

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
      
      // Redact sensitive data from logs
      if (capturedJsonResponse) {
        const sensitiveFields = ["token", "passwordEncrypted", "password_encrypted", "password"];
        const safeTruncate = (obj: any): any => {
          if (typeof obj !== "object" || obj === null) return obj;
          if (Array.isArray(obj)) return obj.map(safeTruncate);
          
          const redacted = { ...obj };
          for (const field of sensitiveFields) {
            if (field in redacted) {
              redacted[field] = "[REDACTED]";
            }
          }
          return redacted;
        };
        
        const redactedResponse = safeTruncate(capturedJsonResponse);
        logLine += ` :: ${JSON.stringify(redactedResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

(async () => {
  // Register admin routes first (before API routes)
  registerAdminRoutes(app);
  
  // Register SMS webhook routes
  registerSmsRoutes(app);
  
  const server = await registerRoutes(app);

  // Seed the database with default data
  await seedDatabase();

  // Initialize automation adapters
  initializeAdapters();

  // Verify Twilio configuration at startup (warn if auth token missing)
  try {
    const { getTwilioAuthToken } = await import('./twilio');
    const authToken = await getTwilioAuthToken();
    if (!authToken) {
      console.warn('⚠️  WARNING: TWILIO_AUTH_TOKEN is not configured');
      console.warn('⚠️  Twilio webhook signature validation is DISABLED');
      console.warn('⚠️  SMS webhooks will return 503 until auth token is configured');
      console.warn('');
      console.warn('The Twilio connector uses API key authentication for sending SMS,');
      console.warn('but webhook signature validation requires the primary Auth Token.');
      console.warn('');
      console.warn('To enable webhook validation, add TWILIO_AUTH_TOKEN to your secrets:');
      console.warn('1. Find your Auth Token in Twilio Console > Account > API Keys & Tokens');
      console.warn('2. Add it as a secret: TWILIO_AUTH_TOKEN=your_auth_token_here');
      console.warn('3. Restart the deployment');
    } else {
      console.log('✓ Twilio webhook validation configured successfully');
    }
  } catch (error) {
    console.warn('⚠️  WARNING: Twilio configuration check failed');
    console.warn('Error:', error instanceof Error ? error.message : String(error));
    console.warn('Application will continue but webhook validation may not work');
  }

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
  const port = parseInt(process.env.PORT || '5000', 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true,
  }, () => {
    log(`serving on port ${port}`);
  });
})();
