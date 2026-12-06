import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash'),
  role: text('role').notNull(), // 'guest' | 'admin'
  propertyId: text('property_id'),
  roomNumber: text('room_number'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const properties = sqliteTable('properties', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  location: text('location'),
});

export const departments = sqliteTable('departments', {
  id: text('id').primaryKey(),
  propertyId: text('property_id').notNull(),
  name: text('name').notNull(),
});

export const grievances = sqliteTable('grievances', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull(),
  propertyId: text('property_id').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  priority: text('priority').notNull(), // 'low' | 'medium' | 'high' | 'urgent'
  departmentId: text('department_id').notNull(),
  status: text('status').notNull(), // 'open' | 'assigned' | 'in_progress' | 'resolved' | 'escalated' | 'closed'
  roomNumber: text('room_number').notNull(),
  contactMethod: text('contact_method').default('In-app'), // 'In-app' | 'SMS' | 'Email' | 'Phone'
  attachmentUrl: text('attachment_url'),
  attachmentName: text('attachment_name'),
  attachmentType: text('attachment_type'),
  attachmentSize: integer('attachment_size'),
  
  // AI Classification Fields
  aiCategory: text('ai_category'),
  aiPriority: text('ai_priority'),
  aiDepartmentId: text('ai_department_id'),
  aiDepartmentName: text('ai_department_name'),
  aiSentiment: text('ai_sentiment'),
  aiSummary: text('ai_summary'),
  aiReasoning: text('ai_reasoning'),
  aiAnalyzedAt: integer('ai_analyzed_at', { mode: 'timestamp' }),
  aiModel: text('ai_model'),

  // RAG Fields
  ragRecommendation: text('rag_recommendation'),
  ragPolicyBasis: text('rag_policy_basis'),
   ragCitations: text('rag_citations', { mode: 'json' }).$type<any[]>(),
  ragSources: text('rag_sources', { mode: 'json' }).$type<string[]>(),
  ragPolicyExcerpts: text('rag_policy_excerpts'),
  ragAnalyzedAt: integer('rag_analyzed_at', { mode: 'timestamp' }),
  

  // Agent Fields
  agentRecommendation: text('agent_recommendation'),
  agentActions: text('agent_actions', { mode: 'json' }).$type<any[]>(),
  agentEscalation: text('agent_escalation', { mode: 'json' }).$type<any>(),
  agentGuestResponse: text('agent_guest_response'),
  agentSources: text('agent_sources', { mode: 'json' }).$type<string[]>(),
  agentAnalyzedAt: integer('agent_analyzed_at', { mode: 'timestamp' }),
  agentModel: text('agent_model'),

  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull(),
  resolvedAt: integer('resolved_at', { mode: 'timestamp' }),
});

export const grievanceHistory = sqliteTable('grievance_history', {
  id: text('id').primaryKey(),
  grievanceId: text('grievance_id').notNull(),
  action: text('action').notNull(), // description of change
  status: text('status'), // status at that point
  changedBy: text('changed_by').notNull(), // user ID of who made the change
  timestamp: integer('timestamp', { mode: 'timestamp' }).notNull(),
});

export const aiRecommendations = sqliteTable('ai_recommendations', {
  id: text('id').primaryKey(),
  grievanceId: text('grievance_id').notNull(),
  summary: text('summary').notNull(),
  recommendedDepartment: text('recommended_department'),
  recommendedPriority: text('recommended_priority'),
  recommendedActions: text('recommended_actions', { mode: 'json' }).$type<any[]>(),
  escalation: text('escalation', { mode: 'json' }).$type<any>(),
  guestResponseDraft: text('guest_response_draft'),
  policySources: text('policy_sources', { mode: 'json' }).$type<string[]>(),
  status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected'
  reviewedBy: text('reviewed_by'),
  reviewedAt: integer('reviewed_at', { mode: 'timestamp' }),
  reviewNotes: text('review_notes'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
});

export const messages = sqliteTable('messages', {
  id: text('id').primaryKey(),
  grievanceId: text('grievance_id').notNull(),
  senderId: text('sender_id').notNull(),
  senderName: text('sender_name').notNull(),
  senderRole: text('sender_role').notNull(), // 'guest' | 'admin' | 'staff'
  message: text('message').notNull(),
  isInternal: integer('is_internal').notNull().default(0), // 0: guest-visible, 1: internal staff note
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
  readAt: integer('read_at', { mode: 'timestamp' }),
});
