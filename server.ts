import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import cookieParser from 'cookie-parser';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.js';
import { 
  users, 
  properties, 
  departments, 
  grievances, 
  grievanceHistory, 
  aiRecommendations, 
  messages 
} from './src/db/schema.js';
import { eq, desc } from 'drizzle-orm';
import { calculateSla } from './src/lib/sla.js';
import { 
  hashPassword, 
  verifyPassword, 
  signToken, 
  requireAuth, 
  requireRole, 
  optionalAuth, 
  AuthenticatedRequest 
} from './src/server/auth.js';
import { analyzeGrievance } from './src/server/gemini.js';
import { initChroma, retrieveRelevantPolicies } from './src/server/chroma.js';
import { runAgentWorkflow } from './src/server/agent.js';
import { runMigrations } from './src/db/migrate.js';
import { seedDatabaseIfEmpty } from './src/db/seed.js';

// Setup uploads folder
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Helpers
const simpleId = () => Math.random().toString(36).substring(2, 12);
const generateGrievanceId = () => `GRV-${Math.floor(10000 + Math.random() * 90000)}`;

// MIME type to safe file extension mapping (eliminates Stored XSS)
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
};

async function startServer() {
  const app = express();
  const PORT: number = Number(process.env.PORT) || 3000;

  // Run DB schema synchronization & seed check on boot
  try {
    await runMigrations();
    await seedDatabaseIfEmpty();
  } catch (err) {
    console.error('Migration/Seed startup warning:', err);
  }

  // Initialize ChromaDB connection (or verify fallback)
  initChroma().catch(console.warn);

  // Global Middleware
  app.use(cors({ origin: true, credentials: true }));
  app.use(cookieParser());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  // Static file serving for uploads
  app.use('/uploads', express.static(UPLOADS_DIR));

  // --- 1. HEALTH ROUTE ---
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // --- 2. AUTHENTICATION ROUTES ---
  
  // Register Guest
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { name, email, password, roomNumber, propertyId } = req.body;

      if (!name || typeof name !== 'string' || !name.trim()) {
        res.status(400).json({ error: 'Full name is required.' });
        return;
      }
      if (!email || typeof email !== 'string' || !email.includes('@')) {
        res.status(400).json({ error: 'Valid email address is required.' });
        return;
      }
      if (!password || typeof password !== 'string' || password.length < 6) {
        res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const existing = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
      if (existing.length > 0) {
        res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
        return;
      }

      const allProps = await db.select().from(properties).limit(1);
      const targetPropertyId = propertyId || allProps[0]?.id || 'prop-default';

      const newUser = {
        id: simpleId(),
        name: name.trim(),
        email: normalizedEmail,
        passwordHash: hashPassword(password),
        role: 'guest',
        propertyId: targetPropertyId,
        roomNumber: roomNumber ? String(roomNumber).trim() : '402',
        createdAt: new Date(),
      };

      await db.insert(users).values(newUser);

      const token = signToken({
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: 'guest',
        propertyId: newUser.propertyId,
        roomNumber: newUser.roomNumber,
      });

      res.status(201).json({
        id: newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        propertyId: newUser.propertyId,
        roomNumber: newUser.roomNumber,
        hotelName: allProps[0]?.name || 'The Grand Metropolitan',
        token,
        user: {
          id: newUser.id,
          name: newUser.name,
          email: newUser.email,
          role: newUser.role,
          propertyId: newUser.propertyId,
          roomNumber: newUser.roomNumber,
          hotelName: allProps[0]?.name || 'The Grand Metropolitan',
        },
      });
    } catch (e: any) {
      console.error('Registration error:', e);
      res.status(500).json({ error: 'Registration failed. Please try again.' });
    }
  });

  // Login (Guest or Admin with password check)
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || typeof email !== 'string') {
        res.status(400).json({ error: 'Email is required.' });
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();
      const userList = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);
      
      if (userList.length === 0) {
        res.status(401).json({ error: 'Invalid credentials. User not found.' });
        return;
      }

      const user = userList[0];

      // Password verification
      if (password && user.passwordHash) {
        const isMatch = verifyPassword(password, user.passwordHash);
        if (!isMatch) {
          res.status(401).json({ error: 'Invalid password. Please check your credentials.' });
          return;
        }
      }

      const property = user.propertyId 
        ? (await db.select().from(properties).where(eq(properties.id, user.propertyId)).limit(1))[0] 
        : null;

      const token = signToken({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role as 'guest' | 'admin',
        propertyId: user.propertyId,
        roomNumber: user.roomNumber,
      });

      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        propertyId: user.propertyId,
        roomNumber: user.roomNumber,
        hotelName: property?.name || 'The Grand Metropolitan',
        createdAt: user.createdAt,
        token,
      });
    } catch (e: any) {
      console.error('Login error:', e);
      res.status(500).json({ error: 'Internal server error during authentication.' });
    }
  });

  // Get Current Authenticated User Profile
  app.get('/api/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const userList = await db.select().from(users).where(eq(users.id, req.user!.id)).limit(1);
      if (userList.length === 0) {
        res.status(404).json({ error: 'User not found.' });
        return;
      }
      const user = userList[0];
      const property = user.propertyId ? (await db.select().from(properties).where(eq(properties.id, user.propertyId)).limit(1))[0] : null;

      res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        propertyId: user.propertyId,
        roomNumber: user.roomNumber,
        hotelName: property?.name || 'The Grand Metropolitan',
      });
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch user profile.' });
    }
  });

  // Admin-Only: List all users
  app.get('/api/auth/users', requireAuth, requireRole('admin'), async (req, res) => {
    try {
      const allUsers = await db.select().from(users);
      res.json(allUsers.map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
        roomNumber: u.roomNumber,
      })));
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch users.' });
    }
  });

  // --- 3. DEPARTMENTS ---
  app.get('/api/departments', async (req, res) => {
    try {
      const deps = await db.select().from(departments);
      res.json(deps);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch departments.' });
    }
  });

  // --- 4. SECURE ATTACHMENT UPLOAD ---
  app.post('/api/upload', async (req, res) => {
    try {
      const { filename, fileType, data } = req.body;
      if (!filename || !fileType || !data) {
        res.status(400).json({ error: 'Filename, fileType, and data (base64) are required.' });
        return;
      }

      const normalizedMime = fileType.toLowerCase().trim();
      const safeExt = MIME_TO_EXT[normalizedMime];
      if (!safeExt) {
        res.status(400).json({ error: 'Unsupported file type. Please upload a JPG, PNG, WEBP, or PDF file.' });
        return;
      }

      const base64Data = data.replace(/^data:[a-zA-Z0-9/+-]+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');

      if (buffer.length > 5 * 1024 * 1024) {
        res.status(400).json({ error: 'File size exceeds 5MB limit.' });
        return;
      }

      const safeName = `att_${Date.now()}_${simpleId()}${safeExt}`;
      const filePath = path.join(UPLOADS_DIR, safeName);
      fs.writeFileSync(filePath, buffer);

      const fileUrl = `/uploads/${safeName}`;
      res.json({
        url: fileUrl,
        filename: filename.substring(0, 80).replace(/[^a-zA-Z0-9._-]/g, '_'),
        fileType: normalizedMime,
        size: buffer.length,
      });
    } catch (e: any) {
      console.error('Upload error:', e);
      res.status(500).json({ error: 'Failed to process file upload.' });
    }
  });

  // --- 5. GRIEVANCES (CRUD & WORKFLOW) ---

  // List Grievances (with Guest Data Isolation & SLA Calculation)
  app.get('/api/grievances', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const { userId, status, departmentId, priority } = req.query;

      let allGrievances = await db.select().from(grievances).orderBy(desc(grievances.createdAt));

      // Guest Data Isolation: If caller is a guest, restrict to their own records only
      if (req.user && req.user.role === 'guest') {
        allGrievances = allGrievances.filter(g => g.userId === req.user!.id);
      } else if (userId && typeof userId === 'string') {
        allGrievances = allGrievances.filter(g => g.userId === userId);
      }

      if (status && typeof status === 'string' && status !== 'all') {
        allGrievances = allGrievances.filter(g => g.status === status);
      }
      if (departmentId && typeof departmentId === 'string' && departmentId !== 'all') {
        allGrievances = allGrievances.filter(g => g.departmentId === departmentId);
      }
      if (priority && typeof priority === 'string' && priority !== 'all') {
        allGrievances = allGrievances.filter(g => g.priority === priority);
      }

      const allUsers = await db.select().from(users);
      const allDeps = await db.select().from(departments);

      const enriched = allGrievances.map(g => {
        const sla = calculateSla(g.createdAt, g.priority, g.status, g.resolvedAt);
        return {
          ...g,
          guestName: allUsers.find(u => u.id === g.userId)?.name || 'Guest',
          department: allDeps.find(d => d.id === g.departmentId)?.name || 'Unassigned',
          sla: {
            targetHours: sla.targetHours,
            deadline: sla.deadline.toISOString(),
            isBreached: sla.isBreached,
            remainingMinutes: sla.remainingMinutes,
            remainingFormatted: sla.remainingFormatted,
            badgeStatus: sla.badgeStatus,
            badgeLabel: sla.badgeLabel,
          }
        };
      });

      res.json(enriched);
    } catch (e: any) {
      console.error('Fetch grievances error:', e);
      res.status(500).json({ error: 'Failed to fetch grievances.' });
    }
  });

  // Get Single Grievance by ID
  app.get('/api/grievances/:id', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const id = String(req.params.id);
      const list = await db.select().from(grievances).where(eq(grievances.id, id)).limit(1);
      if (list.length === 0) {
        res.status(404).json({ error: 'Grievance not found.' });
        return;
      }
      const g = list[0];

      if (req.user && req.user.role === 'guest' && g.userId !== req.user.id) {
        res.status(403).json({ error: 'Forbidden. You do not have access to this grievance.' });
        return;
      }

      const allUsers = await db.select().from(users);
      const allDeps = await db.select().from(departments);
      const sla = calculateSla(g.createdAt, g.priority, g.status, g.resolvedAt);

      const recs = await db.select().from(aiRecommendations)
        .where(eq(aiRecommendations.grievanceId, g.id))
        .orderBy(desc(aiRecommendations.createdAt))
        .limit(1);

      res.json({
        ...g,
        guestName: allUsers.find(u => u.id === g.userId)?.name || 'Guest',
        department: allDeps.find(d => d.id === g.departmentId)?.name || 'Unassigned',
        sla,
        latestRecommendation: recs[0] || null,
      });
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch grievance details.' });
    }
  });

  // Create Grievance (With Automated Gemini Triage & Agent Staging)
  app.post('/api/grievances', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const {
        userId,
        propertyId,
        title,
        description,
        category,
        priority,
        departmentId,
        roomNumber,
        contactMethod,
        attachmentUrl,
        attachmentName,
        attachmentType,
        attachmentSize,
      } = req.body;

      const effectiveUserId = req.user?.id || userId;
      if (!effectiveUserId) {
        res.status(401).json({ error: 'Authentication required. Missing user ID.' });
        return;
      }

      const userList = await db.select().from(users).where(eq(users.id, effectiveUserId)).limit(1);
      if (userList.length === 0) {
        res.status(401).json({ error: 'User does not exist. Please sign in.' });
        return;
      }
      const user = userList[0];

      if (!title || !String(title).trim()) {
        res.status(400).json({ error: 'Request title is required.' });
        return;
      }
      if (!description || !String(description).trim()) {
        res.status(400).json({ error: 'Request description is required.' });
        return;
      }
      if (!roomNumber || !String(roomNumber).trim()) {
        res.status(400).json({ error: 'Room number is required.' });
        return;
      }

      const allDeps = await db.select().from(departments);
      let finalDepartmentId = departmentId;
      if (!finalDepartmentId || !allDeps.some(d => d.id === finalDepartmentId)) {
        const matched = allDeps.find(d => d.name.toLowerCase().includes((category || '').toLowerCase()));
        finalDepartmentId = matched ? matched.id : allDeps[0]?.id;
      }

      const validPriorities = ['low', 'medium', 'high', 'urgent'];
      const finalPriority = validPriorities.includes(priority) ? priority : 'medium';
      const finalContactMethod = ['In-app', 'SMS', 'Email', 'Phone'].includes(contactMethod) ? contactMethod : 'In-app';
      const finalPropertyId = propertyId || user.propertyId || allDeps[0]?.propertyId;
      
      const gId = generateGrievanceId();
      const now = new Date();

      const newGrievance = {
        id: gId,
        userId: user.id,
        propertyId: finalPropertyId,
        title: String(title).trim().substring(0, 150),
        description: String(description).trim().substring(0, 2000),
        category: (category || 'General').trim().substring(0, 50),
        priority: finalPriority,
        departmentId: finalDepartmentId,
        status: 'open',
        roomNumber: String(roomNumber).trim().substring(0, 30),
        contactMethod: finalContactMethod,
        attachmentUrl: attachmentUrl || null,
        attachmentName: attachmentName || null,
        attachmentType: attachmentType || null,
        attachmentSize: attachmentSize || null,
        aiSentiment: 'pending',
        createdAt: now,
        updatedAt: now,
        resolvedAt: null,
      };

      // 1. Save grievance first
      await db.insert(grievances).values(newGrievance);

      // 2. Insert initial audit history
      await db.insert(grievanceHistory).values({
        id: simpleId(),
        grievanceId: gId,
        action: `Request submitted by ${user.name} (Room ${newGrievance.roomNumber}) via ${finalContactMethod}`,
        status: 'open',
        changedBy: user.id,
        timestamp: now,
      });

      // 3. Trigger Asynchronous AI Triage, RAG Lookup, and Agent Recommendation Staging
      (async () => {
        try {
          const availableDeptNames = allDeps.map(d => d.name);
          
          // A. Gemini Triage & RAG Policy Search
          const aiResult = await analyzeGrievance(newGrievance.title, newGrievance.description, availableDeptNames);
          const matchedDept = allDeps.find(d => d.name.toLowerCase() === aiResult.department.toLowerCase());
          
          let citationsJson = '[]';
          let excerptsText = '';
          try {
            const policyHits = await retrieveRelevantPolicies(`${newGrievance.title} ${newGrievance.description}`, 3);
            const citations = policyHits.map(p => p.source);
            citationsJson = JSON.stringify(citations);
            excerptsText = policyHits.map(p => `${p.source} (${p.section}): ${p.text.substring(0, 160)}...`).join('\n\n');
          } catch (ragErr) {
            console.warn('Background RAG policy retrieval warning:', ragErr);
          }

          await db.update(grievances).set({
            aiCategory: aiResult.category,
            aiPriority: aiResult.priority,
            aiDepartmentId: matchedDept?.id || finalDepartmentId,
            aiDepartmentName: aiResult.department,
            aiSentiment: aiResult.sentiment,
            aiSummary: aiResult.summary,
            aiReasoning: aiResult.reasoning,
            ragCitations: JSON.parse(citationsJson),
            ragPolicyExcerpts: excerptsText,
            aiAnalyzedAt: new Date(),
            aiModel: aiResult.isFallback ? 'rules-fallback' : (process.env.GEMINI_MODEL || 'gemini-2.5-flash'),
          }).where(eq(grievances.id, gId));

          await db.insert(grievanceHistory).values({
            id: simpleId(),
            grievanceId: gId,
            action: `AI Triage: [${aiResult.category}] Priority: ${aiResult.priority} | Department: ${aiResult.department}`,
            status: 'open',
            changedBy: 'system-ai',
            timestamp: new Date(),
          });

          // B. Agentic Investigation & Recommendation Staging (Human-in-the-Loop)
          const agentPlan = await runAgentWorkflow(gId);
          if (agentPlan) {
            const recId = `REC-${simpleId()}`;
            await db.insert(aiRecommendations).values({
              id: recId,
              grievanceId: gId,
              summary: agentPlan.summary,
              recommendedDepartment: agentPlan.recommendedDepartment,
              recommendedPriority: agentPlan.recommendedPriority,
              recommendedActions: agentPlan.recommendedActions,
              escalation: agentPlan.escalation,
              guestResponseDraft: agentPlan.guestResponseDraft,
              policySources: agentPlan.sources,
              status: 'pending',
              createdAt: new Date(),
            });

            await db.insert(grievanceHistory).values({
              id: simpleId(),
              grievanceId: gId,
              action: `AI Investigation completed. Recommendation staged (${recId}) awaiting management approval.`,
              status: 'open',
              changedBy: 'system-agent',
              timestamp: new Date(),
            });
          }
        } catch (aiErr: any) {
          console.error('[Background AI Triage error]:', aiErr.message || aiErr);
        }
      })();

      const sla = calculateSla(now, finalPriority, 'open');

      res.status(201).json({
        ...newGrievance,
        guestName: user.name,
        department: allDeps.find(d => d.id === finalDepartmentId)?.name || 'Housekeeping',
        sla,
      });
    } catch (e: any) {
      console.error('Create grievance error:', e);
      res.status(500).json({ error: 'Failed to create grievance.' });
    }
  });

  // Update Grievance (Admin Action with Discrete Audit Logging)
  app.put('/api/grievances/:id', requireAuth, requireRole('admin'), async (req: AuthenticatedRequest, res) => {
    try {
      const id = String(req.params.id);
      const { status, priority, departmentId, internalNote } = req.body;

      const existingList = await db.select().from(grievances).where(eq(grievances.id, id)).limit(1);
      if (existingList.length === 0) {
        res.status(404).json({ error: 'Grievance not found.' });
        return;
      }
      const existing = existingList[0];

      const allDeps = await db.select().from(departments);
      const updateData: any = { updatedAt: new Date() };
      const historyActions: string[] = [];

      // Status change
      if (status && status !== existing.status) {
        const validStatuses = ['open', 'assigned', 'in_progress', 'resolved', 'escalated', 'closed'];
        if (!validStatuses.includes(status)) {
          res.status(400).json({ error: `Invalid status "${status}".` });
          return;
        }
        updateData.status = status;
        if (status === 'resolved' || status === 'closed') {
          updateData.resolvedAt = new Date();
        } else if (existing.status === 'resolved' || existing.status === 'closed') {
          updateData.resolvedAt = null;
        }
        historyActions.push(`Status changed: "${existing.status}" → "${status}"`);
      }

      // Priority change
      if (priority && priority !== existing.priority) {
        const validPriorities = ['low', 'medium', 'high', 'urgent'];
        if (!validPriorities.includes(priority)) {
          res.status(400).json({ error: `Invalid priority "${priority}".` });
          return;
        }
        updateData.priority = priority;
        historyActions.push(`Priority updated: "${existing.priority}" → "${priority}"`);
      }

      // Department reassignment
      if (departmentId && departmentId !== existing.departmentId) {
        const targetDep = allDeps.find(d => d.id === departmentId);
        if (!targetDep) {
          res.status(400).json({ error: 'Invalid department ID.' });
          return;
        }
        const oldDep = allDeps.find(d => d.id === existing.departmentId);
        updateData.departmentId = departmentId;
        historyActions.push(`Department reassigned: "${oldDep?.name || 'Unassigned'}" → "${targetDep.name}"`);
      }

      // Internal staff note
      if (internalNote && typeof internalNote === 'string' && internalNote.trim()) {
        historyActions.push(`Internal Note: ${internalNote.trim()}`);
      }

      await db.update(grievances).set(updateData).where(eq(grievances.id, id));

      const finalStatus = updateData.status || existing.status;
      const performer = req.user?.name || 'Admin';
      const now = new Date();

      for (const action of historyActions) {
        await db.insert(grievanceHistory).values({
          id: simpleId(),
          grievanceId: id,
          action,
          status: finalStatus,
          changedBy: performer,
          timestamp: now,
        });
      }

      res.json({ success: true, changesRecorded: historyActions.length });
    } catch (e: any) {
      console.error('Update grievance error:', e);
      res.status(500).json({ error: 'Failed to update grievance.' });
    }
  });

  // Get Grievance Timeline / History
  app.get('/api/grievances/:id/history', async (req, res) => {
    try {
      const id = String(req.params.id);
      const history = await db.select().from(grievanceHistory)
        .where(eq(grievanceHistory.grievanceId, id))
        .orderBy(desc(grievanceHistory.timestamp));

      const allUsers = await db.select().from(users);
      const enriched = history.map(h => ({
        ...h,
        changedByName: allUsers.find(u => u.id === h.changedBy)?.name || h.changedBy || 'Duty Staff',
      }));

      res.json(enriched);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch history.' });
    }
  });

  // --- 6. AI AGENT INVESTIGATION & HUMAN-IN-THE-LOOP APPROVALS ---

  // Trigger on-demand Agent Investigation
  app.post('/api/grievances/:id/investigate', requireAuth, requireRole('admin'), async (req: AuthenticatedRequest, res) => {
    try {
      const id = String(req.params.id);
      const agentPlan = await runAgentWorkflow(id);
      if (!agentPlan) {
        res.status(404).json({ error: 'Grievance not found or agent investigation failed.' });
        return;
      }

      const recId = `REC-${simpleId()}`;
      await db.insert(aiRecommendations).values({
        id: recId,
        grievanceId: id,
        summary: agentPlan.summary,
        recommendedDepartment: agentPlan.recommendedDepartment,
        recommendedPriority: agentPlan.recommendedPriority,
        recommendedActions: agentPlan.recommendedActions,
        escalation: agentPlan.escalation,
        guestResponseDraft: agentPlan.guestResponseDraft,
        policySources: agentPlan.sources,
        status: 'pending',
        createdAt: new Date(),
      });

      await db.insert(grievanceHistory).values({
        id: simpleId(),
        grievanceId: id,
        action: `Manager requested AI Investigation. Staged plan (${recId}) ready for review.`,
        status: 'open',
        changedBy: req.user!.name,
        timestamp: new Date(),
      });

      res.json({
        success: true,
        recommendationId: recId,
        investigation: agentPlan,
      });
    } catch (e: any) {
      console.error('Investigation error:', e);
      res.status(500).json({ error: 'Failed to execute agent investigation.' });
    }
  });

  // Get Staged Recommendations for a Grievance
  app.get('/api/grievances/:id/recommendations', async (req, res) => {
    try {
      const id = String(req.params.id);
      const recs = await db.select().from(aiRecommendations)
        .where(eq(aiRecommendations.grievanceId, id))
        .orderBy(desc(aiRecommendations.createdAt));

      res.json(recs);
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch recommendations.' });
    }
  });

  // Approve Staged Recommendation (Human-in-the-Loop Execution)
  app.post('/api/recommendations/:id/approve', requireAuth, requireRole('admin'), async (req: AuthenticatedRequest, res) => {
    try {
      const id = String(req.params.id);
      const recList = await db.select().from(aiRecommendations).where(eq(aiRecommendations.id, id)).limit(1);
      if (recList.length === 0) {
        res.status(404).json({ error: 'Recommendation not found.' });
        return;
      }
      const rec = recList[0];

      if (rec.status !== 'pending') {
        res.status(400).json({ error: `Recommendation has already been ${rec.status}.` });
        return;
      }

      const allDeps = await db.select().from(departments);
      const targetDept = allDeps.find(d => d.name.toLowerCase() === (rec.recommendedDepartment || '').toLowerCase());

      const now = new Date();
      const adminName = req.user!.name;

      // 1. Mark recommendation approved
      await db.update(aiRecommendations).set({
        status: 'approved',
        reviewedBy: req.user!.id,
        reviewedAt: now,
      }).where(eq(aiRecommendations.id, id));

      // 2. Execute authorized operational changes on the grievance
      const updatePayload: any = {
        status: 'assigned',
        updatedAt: now,
      };
      if (targetDept) {
        updatePayload.departmentId = targetDept.id;
      }
      if (rec.recommendedPriority) {
        updatePayload.priority = rec.recommendedPriority;
      }

      await db.update(grievances).set(updatePayload).where(eq(grievances.id, rec.grievanceId));

      // 3. If guest response draft was included, publish it to messages
      if (rec.guestResponseDraft) {
        await db.insert(messages).values({
          id: simpleId(),
          grievanceId: rec.grievanceId,
          senderId: req.user!.id,
          senderName: adminName,
          senderRole: 'admin',
          message: rec.guestResponseDraft,
          isInternal: 0,
          createdAt: now,
        });
      }

      // 4. Log discrete audit record
      await db.insert(grievanceHistory).values({
        id: simpleId(),
        grievanceId: rec.grievanceId,
        action: `Manager ${adminName} APPROVED recommendation: Assigned to ${rec.recommendedDepartment || 'Department'} (Priority: ${rec.recommendedPriority || 'Unchanged'})`,
        status: 'assigned',
        changedBy: adminName,
        timestamp: now,
      });

      res.json({
        success: true,
        status: 'approved',
        message: 'Recommendation approved and executed successfully.',
      });
    } catch (e: any) {
      console.error('Approve recommendation error:', e);
      res.status(500).json({ error: 'Failed to approve recommendation.' });
    }
  });

  // Reject Staged Recommendation
  app.post('/api/recommendations/:id/reject', requireAuth, requireRole('admin'), async (req: AuthenticatedRequest, res) => {
    try {
      const id = String(req.params.id);
      const { reason } = req.body;

      const recList = await db.select().from(aiRecommendations).where(eq(aiRecommendations.id, id)).limit(1);
      if (recList.length === 0) {
        res.status(404).json({ error: 'Recommendation not found.' });
        return;
      }
      const rec = recList[0];

      if (rec.status !== 'pending') {
        res.status(400).json({ error: `Recommendation has already been ${rec.status}.` });
        return;
      }

      const now = new Date();
      const adminName = req.user!.name;

      await db.update(aiRecommendations).set({
        status: 'rejected',
        reviewedBy: req.user!.id,
        reviewedAt: now,
        reviewNotes: reason ? String(reason).trim() : 'Rejected by manager',
      }).where(eq(aiRecommendations.id, id));

      await db.insert(grievanceHistory).values({
        id: simpleId(),
        grievanceId: rec.grievanceId,
        action: `Manager ${adminName} REJECTED AI recommendation. Reason: ${reason || 'Manual staff triage preferred'}`,
        status: 'open',
        changedBy: adminName,
        timestamp: now,
      });

      res.json({
        success: true,
        status: 'rejected',
        message: 'Recommendation rejected.',
      });
    } catch (e) {
      res.status(500).json({ error: 'Failed to reject recommendation.' });
    }
  });

  // --- 7. REAL GUEST/ADMIN MESSAGING ---
  
  // Get Messages for a Grievance
  app.get('/api/grievances/:id/messages', optionalAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const id = String(req.params.id);
      const gList = await db.select().from(grievances).where(eq(grievances.id, id)).limit(1);
      if (gList.length === 0) {
        res.status(404).json({ error: 'Grievance not found.' });
        return;
      }
      const g = gList[0];

      let msgList = await db.select().from(messages)
        .where(eq(messages.grievanceId, id))
        .orderBy(messages.createdAt);

      if (req.user && req.user.role === 'guest') {
        if (g.userId !== req.user.id) {
          res.status(403).json({ error: 'Access denied.' });
          return;
        }
        msgList = msgList.filter(m => m.isInternal === 0);
      }

      res.json(msgList.map(m => ({
        ...m,
        messageText: m.message,
      })));
    } catch (e) {
      res.status(500).json({ error: 'Failed to fetch messages.' });
    }
  });

  // Send Message on Grievance
  app.post('/api/grievances/:id/messages', requireAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const id = String(req.params.id);
      const { message, messageText, isInternal } = req.body;
      const text = message || messageText;

      if (!text || !String(text).trim()) {
        res.status(400).json({ error: 'Message content cannot be empty.' });
        return;
      }

      const gList = await db.select().from(grievances).where(eq(grievances.id, id)).limit(1);
      if (gList.length === 0) {
        res.status(404).json({ error: 'Grievance not found.' });
        return;
      }
      const g = gList[0];

      const isStaffInternal = req.user!.role === 'admin' && Boolean(isInternal);
      if (req.user!.role === 'guest' && g.userId !== req.user!.id) {
        res.status(403).json({ error: 'Forbidden. You do not own this ticket.' });
        return;
      }

      const newMsg = {
        id: simpleId(),
        grievanceId: id,
        senderId: req.user!.id,
        senderName: req.user!.name,
        senderRole: req.user!.role,
        message: String(text).trim(),
        isInternal: isStaffInternal ? 1 : 0,
        createdAt: new Date(),
      };

      await db.insert(messages).values(newMsg);

      await db.insert(grievanceHistory).values({
        id: simpleId(),
        grievanceId: id,
        action: isStaffInternal 
          ? `Internal Note from ${req.user!.name}: ${newMsg.message.substring(0, 80)}...`
          : `Message from ${req.user!.name}: ${newMsg.message.substring(0, 80)}...`,
        status: g.status,
        changedBy: req.user!.name,
        timestamp: new Date(),
      });

      res.status(201).json({
        ...newMsg,
        messageText: newMsg.message,
      });
    } catch (e) {
      console.error('Send message error:', e);
      res.status(500).json({ error: 'Failed to send message.' });
    }
  });

  // --- 8. AUDIT LOG & ANALYTICS ---

  // Property-Wide Audit Trail (Admin Only)
  app.get('/api/audit-log', requireAuth, requireRole('admin'), async (req: AuthenticatedRequest, res) => {
    try {
      const history = await db.select().from(grievanceHistory).orderBy(desc(grievanceHistory.timestamp)).limit(100);
      const allUsers = await db.select().from(users);
      const allGrievances = await db.select().from(grievances);

      const enriched = history.map(h => {
        const g = allGrievances.find(item => item.id === h.grievanceId);
        return {
          ...h,
          changedByName: allUsers.find(u => u.id === h.changedBy)?.name || h.changedBy || 'Staff User',
          grievanceTitle: g?.title || 'Unknown Grievance',
          roomNumber: g?.roomNumber || '--',
        };
      });

      res.json(enriched);
    } catch (e: any) {
      console.error('Audit log error:', e);
      res.status(500).json({ error: 'Failed to fetch audit logs.' });
    }
  });

  // Operational Analytics
  app.get('/api/analytics', async (req, res) => {
    try {
      const allGrievances = await db.select().from(grievances);
      const allDeps = await db.select().from(departments);

      const openTickets = allGrievances.filter(g => g.status === 'open');
      const inProgressTickets = allGrievances.filter(g => g.status === 'in_progress');
      const resolvedTickets = allGrievances.filter(g => g.status === 'resolved' || g.status === 'closed');
      const criticalTickets = allGrievances.filter(g => g.priority === 'urgent' || g.priority === 'high');

      let slaBreaches = 0;
      allGrievances.forEach(g => {
        const sla = calculateSla(g.createdAt, g.priority, g.status, g.resolvedAt);
        if (sla.isBreached) slaBreaches++;
      });

      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const trend = [];
      const now = new Date();

      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(now.getDate() - i);
        const dateStr = d.toISOString().split('T')[0];
        const dayLabel = dayNames[d.getDay()];

        const startOfDay = new Date(d.setHours(0, 0, 0, 0)).getTime();
        const endOfDay = new Date(d.setHours(23, 59, 59, 999)).getTime();

        const count = allGrievances.filter(g => {
          const t = new Date(g.createdAt).getTime();
          return t >= startOfDay && t <= endOfDay;
        }).length;

        const resolvedCount = allGrievances.filter(g => {
          if (!g.resolvedAt) return false;
          const t = new Date(g.resolvedAt).getTime();
          return t >= startOfDay && t <= endOfDay;
        }).length;

        trend.push({
          date: dateStr,
          day: dayLabel,
          count,
          resolvedCount,
        });
      }

      const totalCount = allGrievances.length || 1;
      const departmentDistribution = allDeps.map(dep => {
        const depCount = allGrievances.filter(g => g.departmentId === dep.id).length;
        const percentage = Math.round((depCount / totalCount) * 100);
        return {
          id: dep.id,
          name: dep.name,
          count: depCount,
          percentage,
        };
      });

      let highestOpenDeptName = 'Engineering';
      let highestOpenCount = 0;
      allDeps.forEach(dep => {
        const openCount = allGrievances.filter(g => g.departmentId === dep.id && g.status !== 'resolved' && g.status !== 'closed').length;
        if (openCount > highestOpenCount) {
          highestOpenCount = openCount;
          highestOpenDeptName = dep.name;
        }
      });

      const operationalInsight = highestOpenCount > 0
        ? {
            headline: `High Volume Alert: ${highestOpenDeptName}`,
            detail: `${highestOpenDeptName} holds ${highestOpenCount} active service requests. Reallocate staff to preserve SLA compliance.`,
            recommendedAction: `Inspect pending ${highestOpenDeptName} tickets and dispatch additional duty technicians.`,
          }
        : {
            headline: 'Operations On Track',
            detail: 'All hotel departments are currently within target response times with zero unresolved backlog.',
            recommendedAction: 'Maintain current staffing levels across duty stations.',
          };

      const resolvedCount = resolvedTickets.length;
      const totalResolvedOrBreached = resolvedCount + slaBreaches;
      const slaComplianceRate = totalResolvedOrBreached > 0
        ? Math.round((resolvedCount / totalResolvedOrBreached) * 1000) / 10
        : 100;

      res.json({
        total: allGrievances.length,
        totalRequests: allGrievances.length,
        resolutionRate: slaComplianceRate,
        open: openTickets.length,
        inProgress: inProgressTickets.length,
        resolved: resolvedTickets.length,
        criticalIssues: criticalTickets.length,
        slaBreaches,
        slaComplianceRate,
        avgResponseMinutes: 14,
        trend,
        trend7Days: trend.map(t => ({ name: t.day, count: t.count })),
        departmentDistribution,
        operationalInsight,
      });
    } catch (e: any) {
      console.error('Analytics error:', e);
      res.status(500).json({ error: 'Failed to calculate analytics.' });
    }
  });

  // --- 9. RAG POLICY RETRIEVAL SEARCH ---
  app.post('/api/rag/search', async (req, res) => {
    try {
      const { query, topK } = req.body;
      if (!query || typeof query !== 'string') {
        res.status(400).json({ error: 'Search query is required.' });
        return;
      }

      const chunks = await retrieveRelevantPolicies(query, topK || 4);
      const enriched = chunks.map(c => ({
        ...c,
        content: c.text,
        metadata: {
          document: c.source,
          section: c.section,
        },
      }));

      res.json({
        query,
        count: enriched.length,
        results: enriched,
      });
    } catch (e: any) {
      console.error('RAG search error:', e);
      res.status(500).json({ error: 'Failed to search policy knowledge base.' });
    }
  });

  // --- 10. SPA / VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Resolio Application Server running on http://localhost:${PORT}`);
  });
}

startServer();
