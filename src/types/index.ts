export interface User {
  id: string;
  name: string;
  email: string;
  role: 'guest' | 'admin';
  propertyId: string;
  roomNumber?: string | null;
  hotelName?: string;
  avatarUrl?: string;
  createdAt?: string;
  token?: string;
}

export type Priority = 'low' | 'medium' | 'high' | 'urgent';
export type Status = 'open' | 'assigned' | 'in_progress' | 'resolved' | 'escalated' | 'closed';
export type ContactMethod = 'In-app' | 'SMS' | 'Email' | 'Phone';

export interface Grievance {
  id: string;
  userId: string;
  propertyId: string;
  title: string;
  description: string;
  category: string;
  priority: Priority;
  departmentId: string;
  department?: string;
  guestName?: string;
  status: Status;
  roomNumber: string;
  contactMethod?: ContactMethod;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  attachmentType?: string | null;
  attachmentSize?: number | null;
  
  // AI Triage Fields
  aiCategory?: string | null;
  aiPriority?: Priority | null;
  aiDepartmentId?: string | null;
  aiDepartmentName?: string | null;
  aiSentiment?: 'positive' | 'neutral' | 'negative' | 'pending' | null;
  aiSummary?: string | null;
  aiReasoning?: string | null;
  aiAnalyzedAt?: string | null;
  aiModel?: string | null;

  // RAG Fields
  ragRecommendation?: string | null;
  ragPolicyBasis?: string | null;
  ragSources?: string[] | null;
  ragAnalyzedAt?: string | null;

  // Agent Fields
  agentRecommendation?: string | null;
  agentActions?: any[] | null;
  agentEscalation?: any | null;
  agentGuestResponse?: string | null;
  agentSources?: string[] | null;

  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  
  sla?: {
    targetHours: number;
    deadline: string;
    isBreached: boolean;
    remainingMinutes: number;
    remainingFormatted: string;
    badgeStatus: 'on_track' | 'approaching_breach' | 'breached' | 'resolved_in_sla' | 'resolved_breached';
    badgeLabel: string;
  };

  latestRecommendation?: AIRecommendation | null;
}

export interface AIRecommendation {
  id: string;
  grievanceId: string;
  summary: string;
  recommendedDepartment?: string | null;
  recommendedPriority?: Priority | null;
  recommendedActions?: Array<{ type: string; target: string; reason: string }> | null;
  escalation?: { recommended: boolean; level: string; reason: string } | null;
  guestResponseDraft?: string | null;
  policySources?: string[] | null;
  status: 'pending' | 'approved' | 'rejected';
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  reviewNotes?: string | null;
  createdAt: string;
}

export interface GrievanceMessage {
  id: string;
  grievanceId: string;
  senderId: string;
  senderName: string;
  senderRole: 'guest' | 'admin' | 'staff';
  message: string;
  isInternal: number;
  createdAt: string;
  readAt?: string | null;
}

export interface GrievanceHistoryItem {
  id: string;
  grievanceId: string;
  action: string;
  status?: string | null;
  changedBy: string;
  changedByName?: string;
  timestamp: string;
}

export interface Department {
  id: string;
  propertyId: string;
  name: string;
}

export interface AnalyticsSummary {
  totalRequests: number;
  open: number;
  inProgress: number;
  resolved: number;
  slaBreaches: number;
  criticalIssues: number;
  slaComplianceRate?: number;
  avgResponseMinutes?: number;
  averageResolutionHours?: number;
  operationalInsight: {
    headline: string;
    detail: string;
    recommendedAction: string;
    title?: string;
    summary?: string;
    highlightDepartment?: string;
    actionLabel?: string;
  };
  trend7Days: Array<{
    name: string;
    count: number;
  }>;
  departmentDistribution: Array<{
    id?: string;
    name: string;
    count: number;
    percentage: number;
  }>;
}
