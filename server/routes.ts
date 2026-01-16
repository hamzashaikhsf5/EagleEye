import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertCourseSchema, insertCredentialSchema, insertBookingSchema } from "@shared/schema";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import twilio from "twilio";
import { getTwilioAuthToken } from "./twilio";
import { openBookingPage } from "./services/browserless/teeTimeBrowser";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Helper function to extract user ID from JWT token
  function getUserIdFromRequest(req: any): number | null {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
      }
      
      const token = authHeader.substring(7);
      if (!process.env.SESSION_SECRET) {
        return null;
      }
      const decoded = jwt.verify(token, process.env.SESSION_SECRET) as any;
      return decoded.userId;
    } catch {
      return null;
    }
  }

  // Helper function to check if user has admin role
  async function isUserAdmin(userId: number): Promise<boolean> {
    try {
      const user = await storage.getUser(userId);
      return user?.role === 'admin';
    } catch (error) {
      return false;
    }
  }

  // Helper middleware for API key authentication
  function requireApiKey(req: any, res: any, next: any) {
    const apiKey = process.env.API_KEY;
    const key = req.headers["x-api-key"];
    
    // Always reject if API key is missing or invalid
    if (!apiKey || !key || key !== apiKey) {
      if (!apiKey) {
        console.error('API_KEY environment variable is not set - authentication unavailable');
      }
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }
    next();
  }
  
  // Auth routes
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(data.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists" });
      }
      
      // Hash password
      const hashedPassword = await bcrypt.hash(data.password, 10);
      
      // Create user with phone number
      const user = await storage.createUser({
        email: data.email,
        password: hashedPassword,
        phoneNumber: data.phoneNumber || null
      });
      
      // Generate JWT
      if (!process.env.SESSION_SECRET) {
        throw new Error('SESSION_SECRET environment variable is required');
      }
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.SESSION_SECRET,
        { expiresIn: '7d' }
      );
      
      res.json({ user: { id: user.id.toString(), email: user.email }, token });
    } catch (error) {
      console.error('Signup error:', error);
      res.status(400).json({ message: "Invalid signup data" });
    }
  });
  
  app.post("/api/auth/signin", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      // Validate input types
      if (typeof email !== 'string' || typeof password !== 'string') {
        return res.status(400).json({ message: "Invalid credentials" });
      }
      
      // Normalize inputs
      const normalizedEmail = email.trim();
      const normalizedPassword = password.trim();
      
      // Check if credentials match admin credentials (server-side only)
      const adminEmail = process.env.ADMIN_EMAIL;
      const adminPassword = process.env.ADMIN_PASSWORD;
      
      if (adminEmail && adminPassword && 
          normalizedEmail.toLowerCase() === adminEmail.trim().toLowerCase() && 
          normalizedPassword === adminPassword.trim()) {
        // Admin login - set admin session
        const adminReq = req as any;
        if (adminReq.session) {
          adminReq.session.authenticated = true;
          adminReq.session.adminEmail = normalizedEmail;
        }
        
        // Generate JWT for admin (optional, for API compatibility)
        if (!process.env.SESSION_SECRET) {
          throw new Error('SESSION_SECRET environment variable is required');
        }
        const token = jwt.sign(
          { userId: 0, email: normalizedEmail, role: 'admin' },
          process.env.SESSION_SECRET,
          { expiresIn: '7d' }
        );
        
        console.log(`Admin logged in via unified auth: ${normalizedEmail}`);
        return res.json({ 
          user: { id: '0', email: normalizedEmail }, 
          token,
          isAdmin: true 
        });
      }
      
      // Regular user login
      const user = await storage.getUserByEmail(normalizedEmail);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Generate JWT
      if (!process.env.SESSION_SECRET) {
        throw new Error('SESSION_SECRET environment variable is required');
      }
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.SESSION_SECRET,
        { expiresIn: '7d' }
      );
      
      res.json({ user: { id: user.id.toString(), email: user.email }, token, isAdmin: false });
    } catch (error) {
      console.error('Signin error:', error);
      res.status(500).json({ message: "Internal server error" });
    }
  });
  
  // Course routes
  app.get("/api/courses", async (req, res) => {
    try {
      const courses = await storage.getCourses();
      res.json(courses.map(course => ({ ...course, id: course.id.toString() })));
    } catch (error) {
      console.error('Get courses error:', error);
      res.status(500).json({ message: "Failed to fetch courses" });
    }
  });
  
  app.post("/api/courses", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Check if user has admin role
      const isAdmin = await isUserAdmin(userId);
      if (!isAdmin) {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const data = insertCourseSchema.parse(req.body);
      const course = await storage.createCourse(data);
      res.json({ ...course, id: course.id.toString() });
    } catch (error) {
      console.error('Create course error:', error);
      res.status(400).json({ message: "Invalid course data" });
    }
  });
  
  app.put("/api/courses/:id", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Check if user has admin role
      const isAdmin = await isUserAdmin(userId);
      if (!isAdmin) {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid course ID" });
      }
      
      const data = insertCourseSchema.partial().parse(req.body);
      const course = await storage.updateCourse(id, data);
      
      if (!course) {
        return res.status(404).json({ message: "Course not found" });
      }
      
      res.json({ ...course, id: course.id.toString() });
    } catch (error) {
      console.error('Update course error:', error);
      res.status(400).json({ message: "Invalid course data" });
    }
  });
  
  app.delete("/api/courses/:id", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }

      // Check if user has admin role
      const isAdmin = await isUserAdmin(userId);
      if (!isAdmin) {
        return res.status(403).json({ message: "Forbidden: Admin access required" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid course ID" });
      }
      
      const success = await storage.deleteCourse(id);
      
      if (!success) {
        return res.status(404).json({ message: "Course not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete course error:', error);
      res.status(500).json({ message: "Failed to delete course" });
    }
  });
  
  // Course details endpoint (protected)
  app.get("/api/courses/:id/details", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid course ID" });
      }
      
      const course = await storage.getCourse(id);
      if (!course) {
        return res.status(404).json({ message: "Course not found" });
      }
      
      // Return only the specific fields requested
      res.json({
        name: course.name,
        booking_site_url: course.bookingSiteUrl,
        notes: course.notes
      });
    } catch (error) {
      console.error('Get course details error:', error);
      res.status(500).json({ message: "Failed to fetch course details" });
    }
  });
  
  // Credential routes (protected)
  app.get("/api/credentials", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const credentials = await storage.getCredentials(userId);
      res.json(credentials.map(cred => ({ 
        id: cred.id.toString(), 
        userId: cred.userId.toString(), 
        courseId: cred.courseId.toString(),
        username: cred.username,
        lastVerifiedAt: cred.lastVerifiedAt,
        status: cred.status,
        notes: cred.notes,
        createdAt: cred.createdAt,
        updatedAt: cred.updatedAt
        // passwordEncrypted is intentionally omitted for security
      })));
    } catch (error) {
      console.error('Get credentials error:', error);
      res.status(500).json({ message: "Failed to fetch credentials" });
    }
  });
  
  app.post("/api/credentials", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      // Use the legacy credentialSchema for validation (frontend format)
      const { credentialSchema } = await import("@shared/schema");
      const data = credentialSchema.parse(req.body);
      
      // Convert to database format
      const courseId = parseInt(data.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({ message: "Invalid course ID" });
      }
      
      const credential = await storage.createCredential({
        username: data.username,
        passwordEncrypted: data.passwordEncrypted,
        notes: data.notes || null,
        status: "unknown",
        userId,
        courseId
      });
      
      res.json({ 
        id: credential.id.toString(), 
        userId: credential.userId.toString(), 
        courseId: credential.courseId.toString(),
        username: credential.username,
        lastVerifiedAt: credential.lastVerifiedAt,
        status: credential.status,
        notes: credential.notes,
        createdAt: credential.createdAt,
        updatedAt: credential.updatedAt
        // passwordEncrypted is intentionally omitted for security
      });
    } catch (error) {
      console.error('Create credential error:', error);
      res.status(400).json({ message: "Invalid credential data" });
    }
  });
  
  app.put("/api/credentials/:id", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid credential ID" });
      }
      
      // Use the legacy credentialSchema for validation (frontend format)
      const { credentialSchema } = await import("@shared/schema");
      const data = credentialSchema.partial().parse(req.body);
      
      // Verify ownership
      const credential = await storage.getCredential(id);
      if (!credential || credential.userId !== userId) {
        return res.status(404).json({ message: "Credential not found" });
      }
      
      // Convert to database format
      const updateData: any = {};
      if (data.username !== undefined) updateData.username = data.username;
      if (data.passwordEncrypted !== undefined) updateData.passwordEncrypted = data.passwordEncrypted;
      if (data.notes !== undefined) updateData.notes = data.notes || null;
      if (data.courseId !== undefined) {
        const courseId = parseInt(data.courseId);
        if (isNaN(courseId)) {
          return res.status(400).json({ message: "Invalid course ID" });
        }
        updateData.courseId = courseId;
      }
      
      const updatedCredential = await storage.updateCredential(id, updateData);
      if (!updatedCredential) {
        return res.status(404).json({ message: "Credential not found" });
      }
      
      res.json({ 
        id: updatedCredential.id.toString(), 
        userId: updatedCredential.userId.toString(), 
        courseId: updatedCredential.courseId.toString(),
        username: updatedCredential.username,
        lastVerifiedAt: updatedCredential.lastVerifiedAt,
        status: updatedCredential.status,
        notes: updatedCredential.notes,
        createdAt: updatedCredential.createdAt,
        updatedAt: updatedCredential.updatedAt
        // passwordEncrypted is intentionally omitted for security
      });
    } catch (error) {
      console.error('Update credential error:', error);
      res.status(400).json({ message: "Invalid credential data" });
    }
  });
  
  app.delete("/api/credentials/:id", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid credential ID" });
      }
      
      // Verify ownership
      const credential = await storage.getCredential(id);
      if (!credential || credential.userId !== userId) {
        return res.status(404).json({ message: "Credential not found" });
      }
      
      const success = await storage.deleteCredential(id);
      if (!success) {
        return res.status(404).json({ message: "Credential not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete credential error:', error);
      res.status(500).json({ message: "Failed to delete credential" });
    }
  });
  
  // Test credential endpoint
  app.post("/api/credentials/:id/test", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid credential ID" });
      }
      
      // Verify ownership
      const credential = await storage.getCredential(id);
      if (!credential || credential.userId !== userId) {
        return res.status(404).json({ message: "Credential not found" });
      }
      
      // Mock test - in real implementation, this would test the actual login
      const success = Math.random() > 0.3; // 70% success rate for demo
      const status = success ? "connected" : "invalid";
      
      // Update credential status  
      const updateData: any = { status };
      await storage.updateCredential(id, updateData);
      
      res.json({ success, status });
    } catch (error) {
      console.error('Test credential error:', error);
      res.status(500).json({ message: "Failed to test credential" });
    }
  });
  
  // Full credentials endpoint (protected) - for automated booking
  app.get("/api/credentials/:id/full", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid credential ID" });
      }
      
      // Verify ownership (users can only access their own credentials, admins can access any)
      const credential = await storage.getCredential(id);
      if (!credential) {
        return res.status(404).json({ message: "Credential not found" });
      }
      
      // Check if user owns this credential or is admin
      const isAdmin = await isUserAdmin(userId);
      if (credential.userId !== userId && !isAdmin) {
        // Return 404 instead of 403 to prevent resource enumeration
        return res.status(404).json({ message: "Credential not found" });
      }
      
      // Return only username and password_encrypted for automated booking
      res.json({
        username: credential.username,
        password_encrypted: credential.passwordEncrypted
      });
    } catch (error) {
      console.error('Get full credential error:', error);
      res.status(500).json({ message: "Failed to fetch credential details" });
    }
  });
  
  // Booking routes (protected)
  app.get("/api/bookings", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const bookings = await storage.getBookings(userId);
      res.json(bookings.map(booking => ({ ...booking, id: booking.id.toString(), userId: booking.userId.toString(), courseId: booking.courseId.toString() })));
    } catch (error) {
      console.error('Get bookings error:', error);
      res.status(500).json({ message: "Failed to fetch bookings" });
    }
  });

  // Golf API routes (API key protected) - for automation
  app.get("/api/golf/courses", requireApiKey, async (req, res) => {
    try {
      const courses = await storage.getCourses();
      res.json({ 
        ok: true, 
        courses: courses.map(c => ({
          id: c.id.toString(),
          name: c.name,
          city: c.city,
          state: c.state,
          booking_site_url: c.bookingSiteUrl,
          booking_provider: c.bookingProvider,
          notes: c.notes || null,
          site_url: c.siteUrl || null,
          timezone: c.timezone || null,
          booking_window_days: c.bookingWindowDays || null,
          open_time_local: c.openTimeLocal || null
        }))
      });
    } catch (error) {
      console.error('Golf API get courses error:', error);
      res.status(500).json({ ok: false, error: "Failed to fetch courses" });
    }
  });

  app.get("/api/golf/courses/search/:name", requireApiKey, async (req, res) => {
    try {
      const searchName = req.params.name.toLowerCase();
      const courses = await storage.searchCoursesByName(searchName);
      res.json({ 
        ok: true, 
        courses: courses.map(c => ({
          id: c.id.toString(),
          name: c.name,
          city: c.city,
          state: c.state,
          booking_site_url: c.bookingSiteUrl,
          booking_provider: c.bookingProvider,
          notes: c.notes || null,
          site_url: c.siteUrl || null,
          timezone: c.timezone || null,
          booking_window_days: c.bookingWindowDays || null,
          open_time_local: c.openTimeLocal || null
        }))
      });
    } catch (error) {
      console.error('Golf API search courses error:', error);
      res.status(500).json({ ok: false, error: "Failed to search courses" });
    }
  });

  app.get("/api/golf/courses/:id/credentials", requireApiKey, async (req, res) => {
    try {
      const courseId = parseInt(req.params.id);
      if (isNaN(courseId)) {
        return res.status(400).json({ ok: false, error: "Invalid course ID" });
      }
      
      const credentials = await storage.getCredentialsByCourse(courseId);
      res.json({ 
        ok: true, 
        credentials: credentials.map(c => ({
          id: c.id.toString(),
          user_id: c.userId.toString(),
          course_id: c.courseId.toString(),
          username: c.username,
          password_ciphertext: c.passwordCiphertext || null,
          password_iv: c.passwordIv || null,
          password_tag: c.passwordTag || null,
          password_encrypted: c.passwordEncrypted || null,
          notes: c.notes || null
        }))
      });
    } catch (error) {
      console.error('Golf API get course credentials error:', error);
      res.status(500).json({ ok: false, error: "Failed to fetch credentials" });
    }
  });

  // Test endpoint for Lake Park Golf Course via Browserless
  app.post("/api/automation/test-lakepark", requireApiKey, async (req, res) => {
    try {
      const LAKEPARK_URL = "https://lakeparkpp.ezlinksgolf.com/index.html#/preSearch";
      const LAKEPARK_COURSE_ID = "lakepark-test";

      console.log(`[${Date.now()}] [API] Testing Browserless with Lake Park GC`);
      console.log(`[${Date.now()}] Target URL: ${LAKEPARK_URL}`);
      
      const result = await openBookingPage({
        courseId: LAKEPARK_COURSE_ID,
        targetUrl: LAKEPARK_URL,
      });

      if (!result.success) {
        console.error(`[${Date.now()}] Lake Park test failed: ${result.error}`);
        return res.status(400).json({
          success: false,
          error: result.error,
          courseName: "Lake Park Golf Course"
        });
      }

      // Log detailed results
      console.log(`[${Date.now()}] Lake Park test SUCCESS`);
      console.log(`[${Date.now()}] Page title: ${result.pageTitle}`);
      console.log(`[${Date.now()}] CAPTCHA detected: ${result.captchaDetected}`);
      console.log(`[${Date.now()}] CAPTCHA solved: ${result.captchaSolved}`);
      console.log(`[${Date.now()}] Screenshots:`, result.screenshots);

      res.json({
        success: true,
        courseName: "Lake Park Golf Course",
        pageTitle: result.pageTitle,
        currentUrl: LAKEPARK_URL,
        captchaDetected: result.captchaDetected,
        captchaSolved: result.captchaSolved,
        screenshots: result.screenshots,
        message: "Lake Park booking page loaded successfully. CAPTCHA handled. Booking UI should be visible."
      });
    } catch (error) {
      console.error(`[${Date.now()}] Lake Park test error:`, error);
      res.status(500).json({ 
        success: false,
        error: (error as Error).message 
      });
    }
  });

  // Browserless automation - open golf course booking page with CAPTCHA handling
  app.post("/api/automation/open-booking", requireApiKey, async (req, res) => {
    try {
      const { courseId, targetUrl } = req.body;

      if (!courseId || !targetUrl) {
        return res.status(400).json({
          error: "Missing required fields: courseId, targetUrl"
        });
      }

      console.log(`[${Date.now()}] [API] Opening booking for course: ${courseId}`);
      
      const result = await openBookingPage({
        courseId,
        targetUrl,
      });

      if (!result.success) {
        return res.status(400).json({
          error: result.error,
          courseName: courseId
        });
      }

      res.json({
        success: true,
        courseId,
        pageTitle: result.pageTitle,
        captchaDetected: result.captchaDetected,
        captchaSolved: result.captchaSolved,
        screenshots: result.screenshots,
        message: "Booking page loaded and CAPTCHA handled. Ready for date/time selection."
      });
    } catch (error) {
      console.error("Booking open error:", error);
      res.status(500).json({ error: (error as Error).message });
    }
  });

  // Twilio webhook for incoming SMS
  app.post("/twilio/sms", async (req, res) => {
    try {
      // Validate Twilio signature to prevent spoofed requests
      const twilioAuthToken = await getTwilioAuthToken();
      if (!twilioAuthToken) {
        console.warn('Twilio webhook called but TWILIO_AUTH_TOKEN not configured - returning 503');
        console.warn('Configure TWILIO_AUTH_TOKEN secret to enable webhook signature validation');
        return res.status(503).send('Webhook not configured - TWILIO_AUTH_TOKEN required');
      }

      const twilioSignature = req.headers['x-twilio-signature'] as string;
      
      // Construct full URL for signature validation (accounting for proxies)
      const protocol = req.headers['x-forwarded-proto'] || req.protocol;
      const host = req.headers['x-forwarded-host'] || req.get('host');
      const url = `${protocol}://${host}${req.originalUrl}`;
      
      if (!twilio.validateRequest(twilioAuthToken, twilioSignature, url, req.body)) {
        console.error('Invalid Twilio signature - possible spoofed request');
        return res.status(403).send('Forbidden');
      }

      const { From, Body, MessageSid } = req.body;
      
      if (!From || !Body) {
        console.error('Invalid Twilio webhook payload');
        // Return 200 to Twilio even on error to prevent retries
        res.type('text/xml');
        return res.send('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
      }

      // Log incoming message to database
      await storage.createMessage({
        userPhone: From,
        direction: 'inbound',
        body: Body,
        twilioSid: MessageSid || null,
      });

      console.log(`Received SMS from ${From}: ${Body}`);
      
      // Respond with TwiML (empty response)
      res.type('text/xml');
      res.send('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
    } catch (error) {
      console.error('Twilio webhook error:', error);
      // Return 200 to Twilio even on error to prevent retries
      res.type('text/xml');
      res.send('<?xml version="1.0" encoding="UTF-8"?><Response></Response>');
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
