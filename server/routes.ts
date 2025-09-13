import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertCourseSchema, insertCredentialSchema, insertBookingSchema } from "@shared/schema";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Helper function to extract user ID from JWT token
  function getUserIdFromRequest(req: any): number | null {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
      }
      
      const token = authHeader.substring(7);
      const decoded = jwt.verify(token, process.env.SESSION_SECRET || 'fallback-secret') as any;
      return decoded.userId;
    } catch {
      return null;
    }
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
      
      // Create user
      const user = await storage.createUser({
        email: data.email,
        password: hashedPassword
      });
      
      // Generate JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.SESSION_SECRET || 'fallback-secret',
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
      
      // Find user
      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid credentials" });
      }
      
      // Generate JWT
      const token = jwt.sign(
        { userId: user.id, email: user.email },
        process.env.SESSION_SECRET || 'fallback-secret',
        { expiresIn: '7d' }
      );
      
      res.json({ user: { id: user.id.toString(), email: user.email }, token });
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
      const id = parseInt(req.params.id);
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
      const id = parseInt(req.params.id);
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
  
  // Credential routes (protected)
  app.get("/api/credentials", async (req, res) => {
    try {
      const userId = getUserIdFromRequest(req);
      if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
      }
      
      const credentials = await storage.getCredentials(userId);
      res.json(credentials.map(cred => ({ ...cred, id: cred.id.toString(), userId: cred.userId.toString(), courseId: cred.courseId.toString() })));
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
      const credential = await storage.createCredential({
        username: data.username,
        passwordEncrypted: data.passwordEncrypted,
        notes: data.notes || null,
        status: "unknown",
        userId,
        courseId: parseInt(data.courseId)
      });
      
      res.json({ ...credential, id: credential.id.toString(), userId: credential.userId.toString(), courseId: credential.courseId.toString() });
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
      const data = insertCredentialSchema.partial().parse(req.body);
      
      // Verify ownership
      const credential = await storage.getCredential(id);
      if (!credential || credential.userId !== userId) {
        return res.status(404).json({ message: "Credential not found" });
      }
      
      const updatedCredential = await storage.updateCredential(id, data);
      if (!updatedCredential) {
        return res.status(404).json({ message: "Credential not found" });
      }
      
      res.json({ ...updatedCredential, id: updatedCredential.id.toString(), userId: updatedCredential.userId.toString(), courseId: updatedCredential.courseId.toString() });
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

  const httpServer = createServer(app);

  return httpServer;
}
