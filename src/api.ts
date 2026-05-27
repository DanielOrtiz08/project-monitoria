const API_BASE = '/api';

async function request(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return res.json();
}

async function uploadFiles(path: string, formData: FormData) {
  const token = localStorage.getItem('token');
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { method: 'POST', headers, body: formData });
  if (!res.ok) {
    const data = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  auth: {
    login: (email: string, password: string) => request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
    me: () => request('/auth/me'),
    updateMe: (data: any) => request('/auth/me', { method: 'PUT', body: JSON.stringify(data) }),
    switchRole: (role: string) => request('/auth/switch-role', { method: 'POST', body: JSON.stringify({ role }) }),
  },
  requests: {
    list: (status?: string) => request(`/requests${status ? `?status=${status}` : ''}`),
    mine: () => request('/requests/mine'),
    get: (id: number) => request(`/requests/${id}`),
    create: (data: any) => request('/requests', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: number, data: any) => request(`/requests/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
    approve: (id: number, observations?: string) => request(`/requests/${id}/approve`, { method: 'PUT', body: JSON.stringify({ observations }) }),
    reject: (id: number, rejection_reason: string) => request(`/requests/${id}/reject`, { method: 'PUT', body: JSON.stringify({ rejection_reason }) }),
  },
  plazas: {
    active: () => request('/plazas/active'),
    all: () => request('/plazas'),
    mine: () => request('/plazas/mine'),
    get: (id: number) => request(`/plazas/${id}`),
    close: (id: number) => request(`/plazas/${id}/close`, { method: 'PUT' }),
  },
  applications: {
    mine: () => request('/applications/mine'),
    byPlaza: (plazaId: number) => request(`/applications/plaza/${plazaId}`),
    createWithFiles: (plazaId: number, documents: string, files: File[]) => {
      const fd = new FormData();
      fd.append('plaza_id', String(plazaId));
      fd.append('documents', documents);
      files.forEach(f => fd.append('files', f));
      return uploadFiles('/applications', fd);
    },
    getFiles: (appId: number) => request(`/applications/${appId}/files`),
    fileUrl: (appId: number, fileId: number) => `${API_BASE}/applications/${appId}/files/${fileId}`,
    select: (id: number) => request(`/applications/${id}/select`, { method: 'PUT' }),
    reject: (id: number, observations?: string) => request(`/applications/${id}/reject`, { method: 'PUT', body: JSON.stringify({ observations }) }),
  },
  sessions: {
    monitor: (status?: string) => request(`/sessions/monitor${status ? `?status=${status}` : ''}`),
    student: () => request('/sessions/student'),
    all: () => request('/sessions'),
    scheduled: () => request('/sessions/scheduled'),
    history: (period?: string) => request(`/sessions/history${period ? `?period=${period}` : ''}`),
    create: (data: any) => request('/sessions', { method: 'POST', body: JSON.stringify(data) }),
    accept: (id: number) => request(`/sessions/${id}/accept`, { method: 'PUT' }),
    reject: (id: number, rejection_reason?: string) => request(`/sessions/${id}/reject`, { method: 'PUT', body: JSON.stringify({ rejection_reason }) }),
    cancel: (id: number, cancellation_reason?: string) => request(`/sessions/${id}/cancel`, { method: 'PUT', body: JSON.stringify({ cancellation_reason }) }),
    complete: (id: number, notes?: string) => request(`/sessions/${id}/complete`, { method: 'PUT', body: JSON.stringify({ notes }) }),
    rate: (id: number, data: { rating?: number; rating_comment?: string; student_attended?: boolean }) =>
      request(`/sessions/${id}/rate`, { method: 'PUT', body: JSON.stringify(data) }),
  },
  assignments: {
    monitor: () => request('/assignments/monitor'),
    docente: () => request('/assignments/docente'),
    all: () => request('/assignments'),
    available: () => request('/assignments/available'),
  },
  notifications: {
    list: () => request('/notifications'),
    unreadCount: () => request('/notifications/unread-count'),
    markRead: (id: number) => request(`/notifications/${id}/read`, { method: 'PUT' }),
    markAllRead: () => request('/notifications/read-all', { method: 'PUT' }),
  },
  audit: {
    list: (params?: string) => request(`/audit${params ? `?${params}` : ''}`),
  },
  users: {
    list: (role?: string) => request(`/users${role ? `?role=${role}` : ''}`),
    stats: () => request('/users/stats'),
    docenteStats: () => request('/users/docente-stats'),
    monitorStats: () => request('/users/monitor-stats'),
  },
};
