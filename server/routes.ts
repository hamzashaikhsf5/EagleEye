import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertCourseSchema, insertCredentialSchema, insertBookingSchema, paymentCardSchema } from "@shared/schema";
import { encrypt, decrypt, detectCardBrand, hashForLookup } from "./services/encryption";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import twilio from "twilio";
import { getTwilioAuthToken } from "./twilio";
import { openBookingPage } from "./services/browserless/teeTimeBrowser";
import { bookTeeTime, courseRegistry, parseRecorderScript, validateNoSensitiveData, getRegisteredCourses } from "./services/automation";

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
      
      const phoneNumber = data.phoneNumber || null;
      let phoneData: any = { phoneNumber: phoneNumber ? "[encrypted]" : null };
      if (phoneNumber) {
        const phoneEnc = encrypt(phoneNumber);
        phoneData.phoneNumberCiphertext = phoneEnc.ciphertext;
        phoneData.phoneNumberIv = phoneEnc.iv;
        phoneData.phoneNumberTag = phoneEnc.tag;
        phoneData.phoneNumberHash = hashForLookup(phoneNumber);
      }
      
      const user = await storage.createUser({
        email: data.email,
        password: hashedPassword,
        ...phoneData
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
      res.json(credentials.map(cred => {
        let decryptedUsername = cred.username;
        if (cred.usernameCiphertext && cred.usernameIv && cred.usernameTag) {
          try {
            decryptedUsername = decrypt(cred.usernameCiphertext, cred.usernameIv, cred.usernameTag);
          } catch { decryptedUsername = "[unable to decrypt]"; }
        }
        return { 
          id: cred.id.toString(), 
          userId: cred.userId.toString(), 
          courseId: cred.courseId.toString(),
          username: decryptedUsername,
          lastVerifiedAt: cred.lastVerifiedAt,
          status: cred.status,
          notes: cred.notes,
          createdAt: cred.createdAt,
          updatedAt: cred.updatedAt
        };
      }));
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
      
      const courseId = parseInt(data.courseId);
      if (isNaN(courseId)) {
        return res.status(400).json({ message: "Invalid course ID" });
      }
      
      const usernameEncrypted = encrypt(data.username);
      const passwordEncrypted = encrypt(data.passwordEncrypted);
      
      const credential = await storage.createCredential({
        username: "[encrypted]",
        usernameCiphertext: usernameEncrypted.ciphertext,
        usernameIv: usernameEncrypted.iv,
        usernameTag: usernameEncrypted.tag,
        passwordEncrypted: "[encrypted]",
        passwordCiphertext: passwordEncrypted.ciphertext,
        passwordIv: passwordEncrypted.iv,
        passwordTag: passwordEncrypted.tag,
        notes: data.notes || null,
        status: "unknown",
        userId,
        courseId
      });
      
      res.json({ 
        id: credential.id.toString(), 
        userId: credential.userId.toString(), 
        courseId: credential.courseId.toString(),
        username: data.username,
        lastVerifiedAt: credential.lastVerifiedAt,
        status: credential.status,
        notes: credential.notes,
        createdAt: credential.createdAt,
        updatedAt: credential.updatedAt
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
      
      const updateData: any = {};
      if (data.username !== undefined) {
        const usernameEnc = encrypt(data.username);
        updateData.username = "[encrypted]";
        updateData.usernameCiphertext = usernameEnc.ciphertext;
        updateData.usernameIv = usernameEnc.iv;
        updateData.usernameTag = usernameEnc.tag;
      }
      if (data.passwordEncrypted !== undefined) {
        const passwordEnc = encrypt(data.passwordEncrypted);
        updateData.passwordEncrypted = "[encrypted]";
        updateData.passwordCiphertext = passwordEnc.ciphertext;
        updateData.passwordIv = passwordEnc.iv;
        updateData.passwordTag = passwordEnc.tag;
      }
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
      
      let decryptedUsername = data.username || updatedCredential.username;
      if (!data.username && updatedCredential.usernameCiphertext && updatedCredential.usernameIv && updatedCredential.usernameTag) {
        try { decryptedUsername = decrypt(updatedCredential.usernameCiphertext, updatedCredential.usernameIv, updatedCredential.usernameTag); } catch { decryptedUsername = "[unable to decrypt]"; }
      }
      
      res.json({ 
        id: updatedCredential.id.toString(), 
        userId: updatedCredential.userId.toString(), 
        courseId: updatedCredential.courseId.toString(),
        username: decryptedUsername,
        lastVerifiedAt: updatedCredential.lastVerifiedAt,
        status: updatedCredential.status,
        notes: updatedCredential.notes,
        createdAt: updatedCredential.createdAt,
        updatedAt: updatedCredential.updatedAt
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
      
      let decryptedUsername: string;
      if (credential.usernameCiphertext && credential.usernameIv && credential.usernameTag) {
        try { decryptedUsername = decrypt(credential.usernameCiphertext, credential.usernameIv, credential.usernameTag); } catch { return res.status(500).json({ message: "Failed to decrypt credential" }); }
      } else {
        decryptedUsername = credential.username !== "[encrypted]" ? credential.username : "";
      }
      let decryptedPassword: string;
      if (credential.passwordCiphertext && credential.passwordIv && credential.passwordTag) {
        try { decryptedPassword = decrypt(credential.passwordCiphertext, credential.passwordIv, credential.passwordTag); } catch { return res.status(500).json({ message: "Failed to decrypt credential" }); }
      } else {
        decryptedPassword = credential.passwordEncrypted && credential.passwordEncrypted !== "[encrypted]" ? credential.passwordEncrypted : "";
      }
      
      res.json({
        username: decryptedUsername,
        password_encrypted: decryptedPassword
      });
    } catch (error) {
      console.error('Get full credential error:', error);
      res.status(500).json({ message: "Failed to fetch credential details" });
    }
  });
  
  // Payment Card routes (protected)
  app.get("/api/payment-cards", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const cards = await storage.getPaymentCards(userId);
      res.json(cards.map(card => {
        let cardholderName = card.cardholderName;
        if (card.cardholderNameCiphertext && card.cardholderNameIv && card.cardholderNameTag) {
          try { cardholderName = decrypt(card.cardholderNameCiphertext, card.cardholderNameIv, card.cardholderNameTag); } catch { cardholderName = "[unable to decrypt]"; }
        }
        let billingZip = card.billingZip;
        if (card.billingZipCiphertext && card.billingZipIv && card.billingZipTag) {
          try { billingZip = decrypt(card.billingZipCiphertext, card.billingZipIv, card.billingZipTag); } catch { billingZip = "[unable to decrypt]"; }
        }
        return {
          id: card.id.toString(),
          userId: card.userId.toString(),
          label: card.label,
          cardholderName,
          lastFour: card.lastFour,
          expiryMonth: card.expiryMonth,
          expiryYear: card.expiryYear,
          brand: card.brand,
          billingZip,
          isDefault: card.isDefault === 1,
          createdAt: card.createdAt,
          updatedAt: card.updatedAt,
        };
      }));
    } catch (error) {
      console.error('Get payment cards error:', error);
      res.status(500).json({ message: "Failed to fetch payment cards" });
    }
  });

  app.post("/api/payment-cards", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const data = paymentCardSchema.parse(req.body);
      
      const cardNumberClean = data.cardNumber.replace(/\s/g, "");
      const brand = detectCardBrand(cardNumberClean);
      const lastFour = cardNumberClean.slice(-4);
      
      const cardEncrypted = encrypt(cardNumberClean);
      const cvvEncrypted = encrypt(data.cvv);
      const cardholderNameEnc = encrypt(data.cardholderName);
      const billingZipEnc = data.billingZip ? encrypt(data.billingZip) : null;
      
      if (data.isDefault) {
        const existingCards = await storage.getPaymentCards(userId);
        for (const c of existingCards) {
          if (c.isDefault === 1) {
            await storage.updatePaymentCard(c.id, { isDefault: 0 });
          }
        }
      }
      
      const card = await storage.createPaymentCard({
        userId,
        label: data.label,
        cardholderName: "[encrypted]",
        cardholderNameCiphertext: cardholderNameEnc.ciphertext,
        cardholderNameIv: cardholderNameEnc.iv,
        cardholderNameTag: cardholderNameEnc.tag,
        lastFour,
        expiryMonth: data.expiryMonth,
        expiryYear: data.expiryYear,
        brand,
        billingZip: billingZipEnc ? "[encrypted]" : null,
        billingZipCiphertext: billingZipEnc?.ciphertext || null,
        billingZipIv: billingZipEnc?.iv || null,
        billingZipTag: billingZipEnc?.tag || null,
        cardNumberCiphertext: cardEncrypted.ciphertext,
        cardNumberIv: cardEncrypted.iv,
        cardNumberTag: cardEncrypted.tag,
        cvvCiphertext: cvvEncrypted.ciphertext,
        cvvIv: cvvEncrypted.iv,
        cvvTag: cvvEncrypted.tag,
        isDefault: data.isDefault ? 1 : 0,
      });
      
      res.json({
        id: card.id.toString(),
        userId: card.userId.toString(),
        label: card.label,
        cardholderName: data.cardholderName,
        lastFour: card.lastFour,
        expiryMonth: card.expiryMonth,
        expiryYear: card.expiryYear,
        brand: card.brand,
        billingZip: data.billingZip || null,
        isDefault: card.isDefault === 1,
        createdAt: card.createdAt,
        updatedAt: card.updatedAt,
      });
    } catch (error) {
      console.error('Create payment card error:', error);
      res.status(400).json({ message: "Invalid payment card data" });
    }
  });

  app.put("/api/payment-cards/:id", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid card ID" });
      }
      
      const card = await storage.getPaymentCard(id);
      if (!card || card.userId !== userId) {
        return res.status(404).json({ message: "Payment card not found" });
      }
      
      const data = paymentCardSchema.parse(req.body);
      
      const cardNumberClean = data.cardNumber.replace(/\s/g, "");
      const brand = detectCardBrand(cardNumberClean);
      const lastFour = cardNumberClean.slice(-4);
      
      const cardEncrypted = encrypt(cardNumberClean);
      const cvvEncrypted = encrypt(data.cvv);
      
      if (data.isDefault) {
        const existingCards = await storage.getPaymentCards(userId);
        for (const c of existingCards) {
          if (c.isDefault === 1 && c.id !== id) {
            await storage.updatePaymentCard(c.id, { isDefault: 0 });
          }
        }
      }
      
      const cardholderNameEnc = encrypt(data.cardholderName);
      const billingZipEnc = data.billingZip ? encrypt(data.billingZip) : null;
      
      const updatedCard = await storage.updatePaymentCard(id, {
        label: data.label,
        cardholderName: "[encrypted]",
        cardholderNameCiphertext: cardholderNameEnc.ciphertext,
        cardholderNameIv: cardholderNameEnc.iv,
        cardholderNameTag: cardholderNameEnc.tag,
        lastFour,
        expiryMonth: data.expiryMonth,
        expiryYear: data.expiryYear,
        brand,
        billingZip: billingZipEnc ? "[encrypted]" : null,
        billingZipCiphertext: billingZipEnc?.ciphertext || null,
        billingZipIv: billingZipEnc?.iv || null,
        billingZipTag: billingZipEnc?.tag || null,
        cardNumberCiphertext: cardEncrypted.ciphertext,
        cardNumberIv: cardEncrypted.iv,
        cardNumberTag: cardEncrypted.tag,
        cvvCiphertext: cvvEncrypted.ciphertext,
        cvvIv: cvvEncrypted.iv,
        cvvTag: cvvEncrypted.tag,
        isDefault: data.isDefault ? 1 : 0,
      });
      
      if (!updatedCard) {
        return res.status(404).json({ message: "Payment card not found" });
      }
      
      res.json({
        id: updatedCard.id.toString(),
        userId: updatedCard.userId.toString(),
        label: updatedCard.label,
        cardholderName: data.cardholderName,
        lastFour: updatedCard.lastFour,
        expiryMonth: updatedCard.expiryMonth,
        expiryYear: updatedCard.expiryYear,
        brand: updatedCard.brand,
        billingZip: data.billingZip || null,
        isDefault: updatedCard.isDefault === 1,
        createdAt: updatedCard.createdAt,
        updatedAt: updatedCard.updatedAt,
      });
    } catch (error) {
      console.error('Update payment card error:', error);
      res.status(400).json({ message: "Invalid payment card data" });
    }
  });

  app.delete("/api/payment-cards/:id", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid card ID" });
      }
      
      const card = await storage.getPaymentCard(id);
      if (!card || card.userId !== userId) {
        return res.status(404).json({ message: "Payment card not found" });
      }
      
      const success = await storage.deletePaymentCard(id);
      if (!success) {
        return res.status(404).json({ message: "Payment card not found" });
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error('Delete payment card error:', error);
      res.status(500).json({ message: "Failed to delete payment card" });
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

  // ===== AUTOMATION FRAMEWORK ROUTES =====

  // List all registered course adapters
  app.get("/api/automation/adapters", requireApiKey, (req, res) => {
    const adapters = getRegisteredCourses();
    res.json({
      success: true,
      count: adapters.length,
      adapters
    });
  });

  // Get specific adapter details
  app.get("/api/automation/adapters/:courseId", requireApiKey, (req, res) => {
    const { courseId } = req.params;
    const rules = courseRegistry.get(courseId);
    
    if (!rules) {
      return res.status(404).json({
        success: false,
        error: `No adapter found for course: ${courseId}`
      });
    }
    
    res.json({
      success: true,
      rules
    });
  });

  // Execute booking via the automation engine
  app.post("/api/automation/book", requireApiKey, async (req, res) => {
    try {
      const { courseId, date, time, players, userCredentials, paymentDetails } = req.body;

      if (!courseId || !date || !time || !players) {
        return res.status(400).json({
          success: false,
          error: "Missing required fields: courseId, date, time, players"
        });
      }

      console.log(`[${Date.now()}] [API] Booking request: ${courseId} on ${date} at ${time} for ${players} players`);

      const result = await bookTeeTime({
        courseId,
        bookingDetails: { date, time, players },
        userCredentials,
        paymentDetails
      });

      if (result.success) {
        res.json({
          success: true,
          message: "Booking completed successfully",
          result
        });
      } else {
        res.status(400).json({
          success: false,
          error: result.error || result.failureReason,
          result
        });
      }
    } catch (error) {
      console.error(`[${Date.now()}] [API] Booking error:`, error);
      res.status(500).json({
        success: false,
        error: (error as Error).message
      });
    }
  });

  // Parse and register a new Puppeteer Recorder script
  app.post("/api/automation/adapters/parse", requireApiKey, async (req, res) => {
    try {
      const { script, courseId, courseName, bookingUrl, provider } = req.body;

      if (!script || !courseId || !courseName || !bookingUrl) {
        return res.status(400).json({
          success: false,
          error: "Missing required fields: script, courseId, courseName, bookingUrl"
        });
      }

      console.log(`[${Date.now()}] [API] Parsing recorder script for: ${courseName}`);

      const { rules, warnings } = parseRecorderScript(
        script,
        courseId,
        courseName,
        bookingUrl,
        provider || 'unknown'
      );

      const validation = validateNoSensitiveData(rules);
      if (!validation.clean) {
        return res.status(400).json({
          success: false,
          error: "Script contains sensitive data",
          issues: validation.issues
        });
      }

      const registryValidation = courseRegistry.validate(rules);
      if (!registryValidation.valid) {
        return res.status(400).json({
          success: false,
          error: "Invalid rule schema",
          issues: registryValidation.errors
        });
      }

      courseRegistry.register(rules);

      res.json({
        success: true,
        message: `Adapter registered for ${courseName}`,
        courseId: rules.courseId,
        stepsCount: rules.steps.length,
        requiredVariables: rules.requiredVariables,
        warnings,
        capabilities: rules.capabilities
      });
    } catch (error) {
      console.error(`[${Date.now()}] [API] Parse error:`, error);
      res.status(500).json({
        success: false,
        error: (error as Error).message
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
