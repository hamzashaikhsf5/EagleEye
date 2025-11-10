import type { Express, Response, NextFunction } from "express";
import type { Request } from "express";
import { storage } from "./storage";
import { getTwilioClient, getTwilioFromPhoneNumber } from "./twilio";
import { insertCourseSchema, insertMessageSchema } from "@shared/schema";
import session from "express-session";

interface AdminRequest extends Request {
  session: session.Session & Partial<session.SessionData> & {
    authenticated?: boolean;
    adminEmail?: string;
  };
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const adminReq = req as AdminRequest;
  if (adminReq.session && adminReq.session.authenticated) {
    return next();
  }
  res.redirect('/admin/login');
}

export function registerAdminRoutes(app: Express) {
  
  app.get("/admin/login", (req: Request, res: Response) => {
    const error = req.query.error as string | undefined;
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Admin Login - EagleEye</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
          }
          .login-container {
            background: white;
            border-radius: 12px;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            padding: 40px;
            width: 100%;
            max-width: 400px;
          }
          h1 {
            color: #333;
            margin-bottom: 8px;
            font-size: 28px;
          }
          .subtitle {
            color: #666;
            margin-bottom: 32px;
            font-size: 14px;
          }
          .form-group {
            margin-bottom: 20px;
          }
          label {
            display: block;
            margin-bottom: 8px;
            color: #333;
            font-weight: 500;
            font-size: 14px;
          }
          input {
            width: 100%;
            padding: 12px 16px;
            border: 2px solid #e1e8ed;
            border-radius: 8px;
            font-size: 14px;
            transition: border-color 0.3s;
          }
          input:focus {
            outline: none;
            border-color: #667eea;
          }
          button {
            width: 100%;
            padding: 14px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            border: none;
            border-radius: 8px;
            font-size: 16px;
            font-weight: 600;
            cursor: pointer;
            transition: transform 0.2s, box-shadow 0.2s;
          }
          button:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
          }
          button:active {
            transform: translateY(0);
          }
          .error {
            background: #fee;
            border: 1px solid #fcc;
            color: #c33;
            padding: 12px;
            border-radius: 8px;
            margin-bottom: 20px;
            font-size: 14px;
          }
          .logo {
            text-align: center;
            margin-bottom: 24px;
            font-size: 48px;
          }
        </style>
      </head>
      <body>
        <div class="login-container">
          <div class="logo">🦅</div>
          <h1>Admin Login</h1>
          <p class="subtitle">EagleEye Tee Time Management</p>
          ${error ? `<div class="error">${error}</div>` : ''}
          <form method="POST" action="/admin/login">
            <div class="form-group">
              <label for="email">Email</label>
              <input type="email" id="email" name="email" required autofocus>
            </div>
            <div class="form-group">
              <label for="password">Password</label>
              <input type="password" id="password" name="password" required>
            </div>
            <button type="submit">Sign In</button>
          </form>
        </div>
      </body>
      </html>
    `);
  });

  app.post("/admin/login", (req: Request, res: Response) => {
    const adminReq = req as AdminRequest;
    const { email, password } = req.body;
    
    // Validate input types
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.redirect('/admin/login?error=Invalid%20credentials');
    }
    
    // Normalize inputs
    const normalizedEmail = email.trim();
    const normalizedPassword = password.trim();
    
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      console.error('ADMIN_EMAIL or ADMIN_PASSWORD environment variables not set');
      return res.redirect('/admin/login?error=Configuration%20error');
    }

    // Case-insensitive email comparison
    if (normalizedEmail.toLowerCase() === adminEmail.trim().toLowerCase() && 
        normalizedPassword === adminPassword.trim()) {
      adminReq.session.authenticated = true;
      adminReq.session.adminEmail = normalizedEmail;
      console.log(`Admin login successful: ${normalizedEmail}`);
      return res.redirect('/admin');
    }

    console.log(`Admin login failed for: ${normalizedEmail}`);
    res.redirect('/admin/login?error=Invalid%20credentials');
  });

  app.get("/admin/logout", (req: Request, res: Response) => {
    const adminReq = req as AdminRequest;
    adminReq.session.destroy((err: any) => {
      if (err) {
        console.error('Session destroy error:', err);
      }
      res.redirect('/admin/login');
    });
  });

  app.get("/admin", requireAdmin, (req: Request, res: Response) => {
    res.send(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Admin Dashboard - EagleEye</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
            background: #f5f7fa;
            padding: 0;
          }
          .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 24px 40px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.1);
          }
          .header-content {
            max-width: 1200px;
            margin: 0 auto;
            display: flex;
            justify-content: space-between;
            align-items: center;
          }
          .logo {
            font-size: 32px;
            display: flex;
            align-items: center;
            gap: 12px;
          }
          .logo-text {
            font-size: 24px;
            font-weight: 700;
          }
          .logout-btn {
            background: rgba(255,255,255,0.2);
            color: white;
            padding: 8px 20px;
            border-radius: 6px;
            text-decoration: none;
            font-size: 14px;
            transition: background 0.3s;
          }
          .logout-btn:hover {
            background: rgba(255,255,255,0.3);
          }
          .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 40px 20px;
          }
          h1 {
            color: #333;
            margin-bottom: 32px;
            font-size: 32px;
          }
          .grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 24px;
          }
          .card {
            background: white;
            border-radius: 12px;
            padding: 32px;
            box-shadow: 0 2px 8px rgba(0,0,0,0.08);
            transition: transform 0.2s, box-shadow 0.2s;
            text-decoration: none;
            color: inherit;
            display: block;
          }
          .card:hover {
            transform: translateY(-4px);
            box-shadow: 0 8px 24px rgba(0,0,0,0.12);
          }
          .card-icon {
            font-size: 48px;
            margin-bottom: 16px;
          }
          .card-title {
            font-size: 20px;
            font-weight: 600;
            color: #333;
            margin-bottom: 8px;
          }
          .card-description {
            color: #666;
            font-size: 14px;
            line-height: 1.6;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="header-content">
            <div class="logo">
              <span>🦅</span>
              <span class="logo-text">EagleEye Admin</span>
            </div>
            <a href="/admin/logout" class="logout-btn">Logout</a>
          </div>
        </div>
        <div class="container">
          <h1>Admin Dashboard</h1>
          <div class="grid">
            <a href="/admin/messages" class="card">
              <div class="card-icon">💬</div>
              <div class="card-title">Messages</div>
              <div class="card-description">View and manage SMS conversations with users</div>
            </a>
            <a href="/admin/queue" class="card">
              <div class="card-icon">📋</div>
              <div class="card-title">Booking Queue</div>
              <div class="card-description">Monitor pending and active booking requests</div>
            </a>
            <a href="/admin/kpi" class="card">
              <div class="card-icon">📊</div>
              <div class="card-title">KPI Dashboard</div>
              <div class="card-description">View performance metrics and success rates</div>
            </a>
            <a href="/admin/courses" class="card">
              <div class="card-icon">⛳</div>
              <div class="card-title">Golf Courses</div>
              <div class="card-description">Manage golf courses and booking information</div>
            </a>
          </div>
        </div>
      </body>
      </html>
    `);
  });

  app.get("/admin/messages", requireAdmin, async (req: Request, res: Response) => {
    try {
      const conversations = await storage.getConversations();
      
      const conversationsHtml = conversations.length > 0
        ? conversations.map(conv => `
            <div class="conversation-card">
              <div class="conversation-header">
                <div class="phone-number">${conv.userPhone}</div>
                <div class="message-count">${conv.messageCount} message${conv.messageCount !== 1 ? 's' : ''}</div>
              </div>
              <div class="last-message">
                <span class="direction ${conv.lastMessage.direction}">${conv.lastMessage.direction === 'inbound' ? '📨' : '📤'}</span>
                ${conv.lastMessage.body}
              </div>
              <div class="timestamp">${new Date(conv.lastMessage.createdAt).toLocaleString()}</div>
              <a href="/admin/messages/${encodeURIComponent(conv.userPhone)}" class="view-btn">View Conversation</a>
            </div>
          `).join('')
        : '<div class="empty-state">No messages yet</div>';

      res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Messages - EagleEye Admin</title>
          <style>
            ${getCommonStyles()}
            .conversations {
              display: grid;
              gap: 16px;
            }
            .conversation-card {
              background: white;
              border-radius: 8px;
              padding: 20px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.08);
            }
            .conversation-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              margin-bottom: 12px;
            }
            .phone-number {
              font-weight: 600;
              color: #333;
              font-size: 16px;
            }
            .message-count {
              background: #e8eaed;
              padding: 4px 12px;
              border-radius: 12px;
              font-size: 12px;
              color: #666;
            }
            .last-message {
              color: #666;
              margin-bottom: 8px;
              display: flex;
              align-items: flex-start;
              gap: 8px;
            }
            .direction {
              font-size: 14px;
            }
            .timestamp {
              font-size: 12px;
              color: #999;
              margin-bottom: 12px;
            }
            .view-btn {
              display: inline-block;
              background: #667eea;
              color: white;
              padding: 8px 16px;
              border-radius: 6px;
              text-decoration: none;
              font-size: 14px;
              transition: background 0.3s;
            }
            .view-btn:hover {
              background: #5568d3;
            }
            .empty-state {
              text-align: center;
              padding: 60px 20px;
              color: #999;
              font-size: 16px;
            }
          </style>
        </head>
        <body>
          ${getHeader()}
          <div class="container">
            <h1>Messages</h1>
            <div class="conversations">
              ${conversationsHtml}
            </div>
          </div>
        </body>
        </html>
      `);
    } catch (error) {
      console.error('Messages page error:', error);
      res.status(500).send('Error loading messages');
    }
  });

  app.get("/admin/messages/:phone", requireAdmin, async (req: Request, res: Response) => {
    try {
      const phone = decodeURIComponent(req.params.phone);
      const messages = await storage.getMessagesByPhone(phone);
      
      const success = req.query.success as string | undefined;
      
      const messagesHtml = messages.length > 0
        ? messages.map(msg => `
            <div class="message ${msg.direction}">
              <div class="message-header">
                <span class="direction-badge">${msg.direction === 'inbound' ? 'Received' : 'Sent'}</span>
                <span class="timestamp">${new Date(msg.createdAt).toLocaleString()}</span>
              </div>
              <div class="message-body">${msg.body}</div>
            </div>
          `).join('')
        : '<div class="empty-state">No messages in this conversation</div>';

      res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Conversation with ${phone} - EagleEye Admin</title>
          <style>
            ${getCommonStyles()}
            .back-link {
              display: inline-block;
              margin-bottom: 20px;
              color: #667eea;
              text-decoration: none;
              font-size: 14px;
            }
            .back-link:hover {
              text-decoration: underline;
            }
            .conversation-header {
              background: white;
              padding: 20px;
              border-radius: 8px;
              margin-bottom: 20px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.08);
            }
            .phone-title {
              font-size: 24px;
              font-weight: 600;
              color: #333;
            }
            .messages-container {
              background: white;
              padding: 20px;
              border-radius: 8px;
              margin-bottom: 20px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.08);
              max-height: 500px;
              overflow-y: auto;
            }
            .message {
              margin-bottom: 16px;
              padding: 12px;
              border-radius: 8px;
            }
            .message.inbound {
              background: #f0f4ff;
              margin-right: 60px;
            }
            .message.outbound {
              background: #e8fce8;
              margin-left: 60px;
            }
            .message-header {
              display: flex;
              justify-content: space-between;
              margin-bottom: 8px;
              font-size: 12px;
            }
            .direction-badge {
              font-weight: 600;
              color: #667eea;
            }
            .message.outbound .direction-badge {
              color: #10b981;
            }
            .timestamp {
              color: #999;
            }
            .message-body {
              color: #333;
              line-height: 1.6;
            }
            .send-form {
              background: white;
              padding: 20px;
              border-radius: 8px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.08);
            }
            .form-title {
              font-size: 18px;
              font-weight: 600;
              margin-bottom: 16px;
              color: #333;
            }
            .form-group {
              margin-bottom: 16px;
            }
            label {
              display: block;
              margin-bottom: 8px;
              font-weight: 500;
              color: #333;
              font-size: 14px;
            }
            textarea {
              width: 100%;
              padding: 12px;
              border: 2px solid #e1e8ed;
              border-radius: 6px;
              font-size: 14px;
              font-family: inherit;
              resize: vertical;
            }
            textarea:focus {
              outline: none;
              border-color: #667eea;
            }
            button {
              background: #667eea;
              color: white;
              padding: 12px 24px;
              border: none;
              border-radius: 6px;
              font-size: 14px;
              font-weight: 600;
              cursor: pointer;
              transition: background 0.3s;
            }
            button:hover {
              background: #5568d3;
            }
            .success-message {
              background: #d1fae5;
              color: #065f46;
              padding: 12px;
              border-radius: 6px;
              margin-bottom: 20px;
            }
            .empty-state {
              text-align: center;
              padding: 40px 20px;
              color: #999;
            }
          </style>
        </head>
        <body>
          ${getHeader()}
          <div class="container">
            <a href="/admin/messages" class="back-link">← Back to all messages</a>
            ${success ? '<div class="success-message">Message sent successfully!</div>' : ''}
            <div class="conversation-header">
              <div class="phone-title">${phone}</div>
            </div>
            <div class="messages-container">
              ${messagesHtml}
            </div>
            <div class="send-form">
              <div class="form-title">Send Message</div>
              <form method="POST" action="/admin/messages/${encodeURIComponent(phone)}/send">
                <div class="form-group">
                  <label for="body">Message</label>
                  <textarea id="body" name="body" rows="4" required placeholder="Type your message here..."></textarea>
                </div>
                <button type="submit">Send Message</button>
              </form>
            </div>
          </div>
        </body>
        </html>
      `);
    } catch (error) {
      console.error('Conversation page error:', error);
      res.status(500).send('Error loading conversation');
    }
  });

  app.post("/admin/messages/:phone/send", requireAdmin, async (req: Request, res: Response) => {
    try {
      const phone = decodeURIComponent(req.params.phone);
      const { body } = req.body;

      if (!body || !body.trim()) {
        return res.redirect(`/admin/messages/${encodeURIComponent(phone)}?error=Message%20cannot%20be%20empty`);
      }

      const twilioClient = await getTwilioClient();
      const fromNumber = await getTwilioFromPhoneNumber();

      const message = await twilioClient.messages.create({
        body: body.trim(),
        from: fromNumber,
        to: phone,
      });

      await storage.createMessage({
        userPhone: phone,
        direction: 'outbound',
        body: body.trim(),
        twilioSid: message.sid,
      });

      console.log(`Admin sent SMS to ${phone}: ${message.sid}`);
      res.redirect(`/admin/messages/${encodeURIComponent(phone)}?success=1`);
    } catch (error) {
      console.error('Send message error:', error);
      res.redirect(`/admin/messages/${encodeURIComponent(req.params.phone)}?error=Failed%20to%20send%20message`);
    }
  });

  app.get("/admin/queue", requireAdmin, async (req: Request, res: Response) => {
    try {
      const bookings = await storage.getAllBookings();
      
      const queuedBookings = bookings.filter(b => 
        b.status === 'queued' || b.status === 'pending' || b.status === 'processing'
      );

      const queueHtml = queuedBookings.length > 0
        ? `
          <table>
            <thead>
              <tr>
                <th>Course</th>
                <th>User</th>
                <th>Date</th>
                <th>Time</th>
                <th>Players</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              ${queuedBookings.map(booking => `
                <tr>
                  <td>${booking.course?.name || 'Unknown'}</td>
                  <td>${booking.user?.email || 'Unknown'}</td>
                  <td>${booking.date}</td>
                  <td>${booking.time}</td>
                  <td>${booking.players}</td>
                  <td><span class="status-badge ${booking.status}">${booking.status}</span></td>
                  <td>${new Date(booking.createdAt).toLocaleString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `
        : '<div class="empty-state">No pending bookings in queue</div>';

      res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Booking Queue - EagleEye Admin</title>
          <style>
            ${getCommonStyles()}
            table {
              width: 100%;
              background: white;
              border-radius: 8px;
              overflow: hidden;
              box-shadow: 0 2px 4px rgba(0,0,0,0.08);
            }
            thead {
              background: #f8f9fa;
            }
            th {
              padding: 16px;
              text-align: left;
              font-weight: 600;
              color: #333;
              font-size: 14px;
              border-bottom: 2px solid #e1e8ed;
            }
            td {
              padding: 16px;
              border-bottom: 1px solid #f0f0f0;
              color: #666;
              font-size: 14px;
            }
            tr:last-child td {
              border-bottom: none;
            }
            .status-badge {
              padding: 4px 12px;
              border-radius: 12px;
              font-size: 12px;
              font-weight: 600;
            }
            .status-badge.queued,
            .status-badge.pending {
              background: #fef3c7;
              color: #92400e;
            }
            .status-badge.processing {
              background: #dbeafe;
              color: #1e40af;
            }
            .empty-state {
              text-align: center;
              padding: 60px 20px;
              color: #999;
              font-size: 16px;
              background: white;
              border-radius: 8px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.08);
            }
          </style>
        </head>
        <body>
          ${getHeader()}
          <div class="container">
            <h1>Booking Queue</h1>
            ${queueHtml}
          </div>
        </body>
        </html>
      `);
    } catch (error) {
      console.error('Queue page error:', error);
      res.status(500).send('Error loading booking queue');
    }
  });

  app.get("/admin/kpi", requireAdmin, async (req: Request, res: Response) => {
    try {
      const stats = await storage.getBookingStats();

      res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>KPI Dashboard - EagleEye Admin</title>
          <style>
            ${getCommonStyles()}
            .kpi-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
              gap: 24px;
              margin-bottom: 40px;
            }
            .kpi-card {
              background: white;
              padding: 32px;
              border-radius: 12px;
              box-shadow: 0 2px 8px rgba(0,0,0,0.08);
              text-align: center;
            }
            .kpi-value {
              font-size: 48px;
              font-weight: 700;
              color: #667eea;
              margin-bottom: 8px;
            }
            .kpi-label {
              font-size: 14px;
              color: #666;
              font-weight: 500;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            .kpi-card.success-rate .kpi-value {
              color: #10b981;
            }
          </style>
        </head>
        <body>
          ${getHeader()}
          <div class="container">
            <h1>KPI Dashboard</h1>
            <div class="kpi-grid">
              <div class="kpi-card">
                <div class="kpi-value">${stats.weekly}</div>
                <div class="kpi-label">Weekly Bookings</div>
              </div>
              <div class="kpi-card">
                <div class="kpi-value">${stats.monthly}</div>
                <div class="kpi-label">Monthly Bookings</div>
              </div>
              <div class="kpi-card">
                <div class="kpi-value">${stats.allTime}</div>
                <div class="kpi-label">All-Time Bookings</div>
              </div>
              <div class="kpi-card success-rate">
                <div class="kpi-value">${stats.successRate.toFixed(1)}%</div>
                <div class="kpi-label">Success Rate</div>
              </div>
            </div>
          </div>
        </body>
        </html>
      `);
    } catch (error) {
      console.error('KPI page error:', error);
      res.status(500).send('Error loading KPI dashboard');
    }
  });

  app.get("/admin/courses", requireAdmin, async (req: Request, res: Response) => {
    try {
      const courses = await storage.getCourses();
      const success = req.query.success as string | undefined;
      const error = req.query.error as string | undefined;

      const coursesHtml = courses.length > 0
        ? `
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>City</th>
                <th>State</th>
                <th>Booking Provider</th>
                <th>Timezone</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              ${courses.map(course => `
                <tr>
                  <td>${course.id}</td>
                  <td>${course.name}</td>
                  <td>${course.city || '-'}</td>
                  <td>${course.state || '-'}</td>
                  <td>${course.bookingProvider || '-'}</td>
                  <td>${course.timezone || '-'}</td>
                  <td>${new Date(course.createdAt).toLocaleDateString()}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `
        : '<div class="empty-state">No courses yet. Add one below!</div>';

      res.send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Golf Courses - EagleEye Admin</title>
          <style>
            ${getCommonStyles()}
            table {
              width: 100%;
              background: white;
              border-radius: 8px;
              overflow: hidden;
              box-shadow: 0 2px 4px rgba(0,0,0,0.08);
              margin-bottom: 40px;
            }
            thead {
              background: #f8f9fa;
            }
            th {
              padding: 16px;
              text-align: left;
              font-weight: 600;
              color: #333;
              font-size: 14px;
              border-bottom: 2px solid #e1e8ed;
            }
            td {
              padding: 16px;
              border-bottom: 1px solid #f0f0f0;
              color: #666;
              font-size: 14px;
            }
            tr:last-child td {
              border-bottom: none;
            }
            .add-course-form {
              background: white;
              padding: 32px;
              border-radius: 12px;
              box-shadow: 0 2px 8px rgba(0,0,0,0.08);
            }
            .form-title {
              font-size: 24px;
              font-weight: 600;
              margin-bottom: 24px;
              color: #333;
            }
            .form-grid {
              display: grid;
              grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
              gap: 20px;
              margin-bottom: 24px;
            }
            .form-group {
              margin-bottom: 0;
            }
            .form-group.full-width {
              grid-column: 1 / -1;
            }
            label {
              display: block;
              margin-bottom: 8px;
              font-weight: 500;
              color: #333;
              font-size: 14px;
            }
            label .required {
              color: #e53e3e;
            }
            input, textarea {
              width: 100%;
              padding: 12px;
              border: 2px solid #e1e8ed;
              border-radius: 6px;
              font-size: 14px;
              font-family: inherit;
            }
            input:focus, textarea:focus {
              outline: none;
              border-color: #667eea;
            }
            textarea {
              resize: vertical;
              min-height: 100px;
            }
            button {
              background: #667eea;
              color: white;
              padding: 14px 32px;
              border: none;
              border-radius: 6px;
              font-size: 16px;
              font-weight: 600;
              cursor: pointer;
              transition: background 0.3s;
            }
            button:hover {
              background: #5568d3;
            }
            .success-message {
              background: #d1fae5;
              color: #065f46;
              padding: 16px;
              border-radius: 8px;
              margin-bottom: 24px;
            }
            .error-message {
              background: #fee;
              border: 1px solid #fcc;
              color: #c33;
              padding: 16px;
              border-radius: 8px;
              margin-bottom: 24px;
            }
            .empty-state {
              text-align: center;
              padding: 40px 20px;
              color: #999;
              font-size: 16px;
              background: white;
              border-radius: 8px;
              box-shadow: 0 2px 4px rgba(0,0,0,0.08);
              margin-bottom: 40px;
            }
          </style>
        </head>
        <body>
          ${getHeader()}
          <div class="container">
            <h1>Golf Courses</h1>
            ${success ? '<div class="success-message">Course added successfully!</div>' : ''}
            ${error ? `<div class="error-message">${error}</div>` : ''}
            ${coursesHtml}
            <div class="add-course-form">
              <div class="form-title">Add New Course</div>
              <form method="POST" action="/admin/courses">
                <div class="form-grid">
                  <div class="form-group">
                    <label for="name">Course Name <span class="required">*</span></label>
                    <input type="text" id="name" name="name" required>
                  </div>
                  <div class="form-group">
                    <label for="city">City</label>
                    <input type="text" id="city" name="city">
                  </div>
                  <div class="form-group">
                    <label for="state">State/Region</label>
                    <input type="text" id="state" name="state">
                  </div>
                  <div class="form-group">
                    <label for="bookingProvider">Booking Provider</label>
                    <input type="text" id="bookingProvider" name="bookingProvider" placeholder="e.g., ForeUp, Chronogolf">
                  </div>
                  <div class="form-group">
                    <label for="timezone">Timezone</label>
                    <input type="text" id="timezone" name="timezone" placeholder="e.g., America/Los_Angeles">
                  </div>
                  <div class="form-group">
                    <label for="bookingWindowDays">Booking Window (days)</label>
                    <input type="number" id="bookingWindowDays" name="bookingWindowDays" placeholder="e.g., 7">
                  </div>
                  <div class="form-group full-width">
                    <label for="bookingSiteUrl">Booking Website URL</label>
                    <input type="url" id="bookingSiteUrl" name="bookingSiteUrl" placeholder="https://...">
                  </div>
                  <div class="form-group full-width">
                    <label for="notes">Notes</label>
                    <textarea id="notes" name="notes" placeholder="Booking rules, special instructions, etc."></textarea>
                  </div>
                </div>
                <button type="submit">Add Course</button>
              </form>
            </div>
          </div>
        </body>
        </html>
      `);
    } catch (error) {
      console.error('Courses page error:', error);
      res.status(500).send('Error loading courses');
    }
  });

  app.post("/admin/courses", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { name, city, state, bookingSiteUrl, bookingProvider, timezone, bookingWindowDays, notes } = req.body;

      if (!name || !name.trim()) {
        return res.redirect('/admin/courses?error=Course%20name%20is%20required');
      }

      let normalizedUrl = bookingSiteUrl?.trim() || null;
      if (normalizedUrl && !normalizedUrl.match(/^https?:\/\//)) {
        normalizedUrl = 'https://' + normalizedUrl;
      }

      const courseData: any = {
        name: name.trim(),
        city: city?.trim() || null,
        state: state?.trim() || null,
        bookingSiteUrl: normalizedUrl,
        bookingProvider: bookingProvider?.trim() || null,
        timezone: timezone?.trim() || null,
        bookingWindowDays: bookingWindowDays ? parseInt(bookingWindowDays) : null,
        notes: notes?.trim() || null,
      };

      await storage.createCourse(courseData);
      console.log(`Admin added new course: ${courseData.name}`);
      
      res.redirect('/admin/courses?success=1');
    } catch (error) {
      console.error('Add course error:', error);
      res.redirect('/admin/courses?error=Failed%20to%20add%20course');
    }
  });
}

function getCommonStyles(): string {
  return `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      background: #f5f7fa;
      padding: 0;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 24px 40px;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
      margin-bottom: 40px;
    }
    .header-content {
      max-width: 1200px;
      margin: 0 auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .logo {
      font-size: 32px;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo-text {
      font-size: 24px;
      font-weight: 700;
    }
    .nav-links {
      display: flex;
      gap: 24px;
      align-items: center;
    }
    .nav-link {
      color: white;
      text-decoration: none;
      font-size: 14px;
      transition: opacity 0.3s;
    }
    .nav-link:hover {
      opacity: 0.8;
    }
    .logout-btn {
      background: rgba(255,255,255,0.2);
      color: white;
      padding: 8px 20px;
      border-radius: 6px;
      text-decoration: none;
      font-size: 14px;
      transition: background 0.3s;
    }
    .logout-btn:hover {
      background: rgba(255,255,255,0.3);
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 0 20px 40px;
    }
    h1 {
      color: #333;
      margin-bottom: 32px;
      font-size: 32px;
    }
  `;
}

function getHeader(): string {
  return `
    <div class="header">
      <div class="header-content">
        <div class="logo">
          <span>🦅</span>
          <span class="logo-text">EagleEye Admin</span>
        </div>
        <div class="nav-links">
          <a href="/admin" class="nav-link">Dashboard</a>
          <a href="/admin/messages" class="nav-link">Messages</a>
          <a href="/admin/queue" class="nav-link">Queue</a>
          <a href="/admin/kpi" class="nav-link">KPIs</a>
          <a href="/admin/courses" class="nav-link">Courses</a>
          <a href="/admin/logout" class="logout-btn">Logout</a>
        </div>
      </div>
    </div>
  `;
}
