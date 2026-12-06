import { 
  Grievance, 
  GrievanceHistoryItem, 
  Department, 
  AnalyticsSummary, 
  User, 
  AIRecommendation, 
  GrievanceMessage 
} from '../types';

export const API_BASE = '/api';

export function getAuthToken(): string | null {
  return localStorage.getItem('resolveai_auth_token');
}

export function setAuthToken(token: string | null): void {
  if (token) {
    localStorage.setItem('resolveai_auth_token', token);
  } else {
    localStorage.removeItem('resolveai_auth_token');
  }
}

function authHeaders(): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export async function login(email: string, password?: string): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: password || 'guest123' }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Login failed. Please check your credentials.');
  }
  const user = await res.json();
  if (user.token) {
    setAuthToken(user.token);
  }
  return user;
}

export async function register(data: {
  name: string;
  email: string;
  password?: string;
  roomNumber?: string;
  role?: 'guest' | 'admin';
}): Promise<User> {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Registration failed.');
  }
  const result = await res.json();
  if (result.token) {
    setAuthToken(result.token);
  }
  return { ...result.user, token: result.token };
}

export async function fetchUsers(): Promise<User[]> {
  const res = await fetch(`${API_BASE}/auth/users`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch users');
  return res.json();
}

export async function fetchGrievances(params?: {
  userId?: string;
  status?: string;
  departmentId?: string;
  priority?: string;
}): Promise<Grievance[]> {
  const searchParams = new URLSearchParams();
  if (params?.userId) searchParams.append('userId', params.userId);
  if (params?.status) searchParams.append('status', params.status);
  if (params?.departmentId) searchParams.append('departmentId', params.departmentId);
  if (params?.priority) searchParams.append('priority', params.priority);

  const query = searchParams.toString();
  const url = query ? `${API_BASE}/grievances?${query}` : `${API_BASE}/grievances`;
  const res = await fetch(url, { headers: authHeaders() });
  if (!res.ok) throw new Error('Failed to fetch grievances');
  return res.json();
}

export async function fetchGrievanceDetails(id: string): Promise<Grievance> {
  const res = await fetch(`${API_BASE}/grievances/${id}`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch grievance details');
  return res.json();
}

export async function createGrievance(data: {
  userId?: string;
  propertyId?: string;
  title: string;
  description: string;
  roomNumber: string;
  category?: string;
  priority?: string;
  departmentId?: string;
  contactMethod?: string;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  attachmentType?: string | null;
  attachmentSize?: number | null;
}): Promise<Grievance> {
  const res = await fetch(`${API_BASE}/grievances`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to submit grievance');
  }
  return res.json();
}

export async function updateGrievance(id: string, data: {
  status?: string;
  priority?: string;
  departmentId?: string;
  internalNote?: string;
  changedBy?: string;
}): Promise<{ success: boolean; changesRecorded: number }> {
  const res = await fetch(`${API_BASE}/grievances/${id}`, {
    method: 'PUT',
    headers: authHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to update grievance');
  }
  return res.json();
}

export async function investigateGrievance(id: string): Promise<{ success: boolean; recommendationId: string; investigation: any }> {
  const res = await fetch(`${API_BASE}/grievances/${id}/investigate`, {
    method: 'POST',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to run AI investigation');
  }
  return res.json();
}

export async function fetchRecommendations(grievanceId: string): Promise<AIRecommendation[]> {
  const res = await fetch(`${API_BASE}/grievances/${grievanceId}/recommendations`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch recommendations');
  return res.json();
}

export async function approveRecommendation(recommendationId: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/recommendations/${recommendationId}/approve`, {
    method: 'POST',
    headers: authHeaders(),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to approve recommendation');
  }
  return res.json();
}

export async function rejectRecommendation(recommendationId: string, reason?: string): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/recommendations/${recommendationId}/reject`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ reason }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to reject recommendation');
  }
  return res.json();
}

export async function fetchMessages(grievanceId: string): Promise<GrievanceMessage[]> {
  const res = await fetch(`${API_BASE}/grievances/${grievanceId}/messages`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch messages');
  return res.json();
}

export async function sendMessage(grievanceId: string, message: string, isInternal: boolean = false): Promise<GrievanceMessage> {
  const res = await fetch(`${API_BASE}/grievances/${grievanceId}/messages`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ message, isInternal }),
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.error || 'Failed to send message');
  }
  return res.json();
}

export async function fetchGrievanceHistory(id: string): Promise<GrievanceHistoryItem[]> {
  const res = await fetch(`${API_BASE}/grievances/${id}/history`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch grievance history');
  return res.json();
}

export async function fetchAuditLogs(): Promise<Array<GrievanceHistoryItem & { grievanceTitle: string; roomNumber: string }>> {
  const res = await fetch(`${API_BASE}/audit-log`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch audit log');
  return res.json();
}

export async function fetchAnalytics(): Promise<AnalyticsSummary> {
  const res = await fetch(`${API_BASE}/analytics`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch analytics');
  return res.json();
}

export async function fetchDepartments(): Promise<Department[]> {
  const res = await fetch(`${API_BASE}/departments`, {
    headers: authHeaders(),
  });
  if (!res.ok) throw new Error('Failed to fetch departments');
  return res.json();
}

export async function searchPolicies(query: string, topK: number = 4) {
  const res = await fetch(`${API_BASE}/rag/search`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ query, topK }),
  });
  if (!res.ok) throw new Error('Failed to search policies');
  return res.json();
}

export async function uploadAttachment(file: File): Promise<{
  url: string;
  filename: string;
  fileType: string;
  size: number;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = reader.result as string;
        const res = await fetch(`${API_BASE}/upload`, {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            filename: file.name,
            fileType: file.type || 'image/jpeg',
            data: base64,
          }),
        });
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || 'Failed to upload attachment');
        }
        const uploaded = await res.json();
        resolve(uploaded);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file on client'));
    reader.readAsDataURL(file);
  });
}
