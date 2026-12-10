import axios from 'axios';

const API_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) {
        try {
          const { data } = await axios.post(`${API_URL}/auth/login/refresh/`, { refresh });
          localStorage.setItem('access_token', data.access);
          original.headers.Authorization = `Bearer ${data.access}`;
          return api(original);
        } catch {
          localStorage.clear();
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

// Auth
export const login = (username: string, password: string) =>
  api.post('/auth/login/', { username, password });

export const getMe = () => api.get('/auth/users/me/');
export const updateMe = (data: any) => api.patch('/auth/users/me/', data);
export const changePassword = (old_password: string, new_password: string) =>
  api.post('/auth/users/change_password/', { old_password, new_password });

export const getUsers = (params?: any) => api.get('/auth/users/', { params });
export const getEmployees = () => api.get('/auth/users/employees/');
export const createUser = (data: any) => api.post('/auth/users/', data);
export const updateUser = (id: number, data: any) => api.patch(`/auth/users/${id}/`, data);

// Companies
export const getCompanies = (params?: any) => api.get('/companies/', { params });
export const getCompany = (id: number) => api.get(`/companies/${id}/`);
export const createCompany = (data: any) => api.post('/companies/', data);
export const updateCompany = (id: number, data: any) => api.patch(`/companies/${id}/`, data);
export const updateCompanyNotes = (id: number, notes: string) =>
  api.patch(`/companies/${id}/notes/`, { notes });
export const getSidebar = () => api.get('/companies/sidebar/');
export const getMyCompany = () => api.get('/companies/my/');

// Tickets
export const getTickets = (params?: any) => api.get('/tickets/', { params });
export const getTicket = (id: number) => api.get(`/tickets/${id}/`);
export const createTicket = (data: any) => api.post('/tickets/', data);
export const updateTicketStatus = (id: number, status: string) =>
  api.patch(`/tickets/${id}/status/`, { status });
export const assignTicket = (id: number, assigned_to: number) =>
  api.patch(`/tickets/${id}/assign/`, { assigned_to });
export const addTicketMessage = (id: number, body: string, is_internal = false) =>
  api.post(`/tickets/${id}/messages/`, { body, is_internal });
export const getTicketStats = () => api.get('/tickets/stats/');

// Chat
export const getChatRooms = () => api.get('/chat/rooms/');
export const getChatRoom = (id: number) => api.get(`/chat/rooms/${id}/history/`);
export const getMyChatRoom = () => api.get('/chat/rooms/my/');
export const markChatRead = (id: number) => api.post(`/chat/rooms/${id}/mark_read/`);

// Network
export const getTopologyByCompany = (companyId: number) =>
  api.get(`/network/topologies/by_company/?company_id=${companyId}`);
export const saveTopologyData = (companyId: number, data: any) =>
  api.patch(`/network/topologies/by_company/?company_id=${companyId}`, data);
export const addNode = (topologyId: number, data: any) =>
  api.post(`/network/topologies/${topologyId}/add_node/`, data);
export const updateNode = (topologyId: number, data: any) =>
  api.patch(`/network/topologies/${topologyId}/update_node/`, data);
export const deleteNode = (topologyId: number, nodeId: number) =>
  api.delete(`/network/topologies/${topologyId}/delete_node/?node_id=${nodeId}`);
export const addEdge = (topologyId: number, data: any) =>
  api.post(`/network/topologies/${topologyId}/add_edge/`, data);
export const deleteEdge = (topologyId: number, edgeId: number) =>
  api.delete(`/network/topologies/${topologyId}/delete_edge/?edge_id=${edgeId}`);

// Knowledge Base
export const getArticles = (params?: any) => api.get('/knowledge/articles/', { params });
export const getArticle = (id: number) => api.get(`/knowledge/articles/${id}/`);
export const createArticle = (data: any) => api.post('/knowledge/articles/', data);
export const updateArticle = (id: number, data: any) => api.patch(`/knowledge/articles/${id}/`, data);
export const deleteArticle = (id: number) => api.delete(`/knowledge/articles/${id}/`);

// Notifications
export const getNotifications = (params?: any) => api.get('/notifications/', { params });
export const markAllRead = () => api.post('/notifications/mark_all_read/');
export const markRead = (id: number) => api.post(`/notifications/${id}/mark_read/`);
export const unreadCount = () => api.get('/notifications/unread_count/');
