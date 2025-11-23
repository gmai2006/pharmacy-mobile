import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000';

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  },
  timeout: 10000
});

// Add request interceptor to include auth token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Handle unauthorized - redirect to login
      localStorage.removeItem('authToken');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ==================== AUTHENTICATION ====================
export const authService = {
  login: async (email, password) => {
    try {
      const response = await apiClient.post('/api/auth/login', { email, password });
      if (response.data.token) {
        localStorage.setItem('authToken', response.data.token);
      }
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  logout: async () => {
    try {
      await apiClient.post('/api/auth/logout');
      localStorage.removeItem('authToken');
    } catch (error) {
      console.error('Logout error:', error);
    }
  },

  register: async (userData) => {
    try {
      const response = await apiClient.post('/api/auth/register', userData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

// ==================== PRESCRIPTIONS ====================
export const prescriptionService = {
  // Get all prescriptions for patient
  getAll: async (patientId) => {
    try {
      const response = await apiClient.get(`/api/prescriptions`, {
        params: { patientId }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get prescription by ID
  getById: async (prescriptionId) => {
    try {
      const response = await apiClient.get(`/api/prescriptions/${prescriptionId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Request refill
  requestRefill: async (prescriptionId, refillData) => {
    try {
      const response = await apiClient.post(
        `/api/prescriptions/${prescriptionId}/refill`,
        refillData
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Upload prescription
  uploadPrescription: async (file) => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await apiClient.post(
        '/api/prescriptions/upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get prescription status
  getStatus: async (prescriptionId) => {
    try {
      const response = await apiClient.get(
        `/api/prescriptions/${prescriptionId}/status`
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

// ==================== ORDERS ====================
export const orderService = {
  // Get all orders
  getAll: async (patientId, limit = 10) => {
    try {
      const response = await apiClient.get('/api/orders', {
        params: { patientId, limit }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get order by ID
  getById: async (orderId) => {
    try {
      const response = await apiClient.get(`/api/orders/${orderId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Track order
  track: async (orderId) => {
    try {
      const response = await apiClient.get(`/api/orders/${orderId}/track`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Create order
  create: async (orderData) => {
    try {
      const response = await apiClient.post('/api/orders', orderData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Cancel order
  cancel: async (orderId, reason) => {
    try {
      const response = await apiClient.post(`/api/orders/${orderId}/cancel`, {
        reason
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

// ==================== MESSAGING ====================
export const messagingService = {
  // Get all conversations
  getConversations: async (patientId) => {
    try {
      const response = await apiClient.get('/api/messages/conversations', {
        params: { patientId }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get messages in conversation
  getMessages: async (conversationId, limit = 50) => {
    try {
      const response = await apiClient.get(
        `/api/messages/conversations/${conversationId}`,
        { params: { limit } }
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Send message
  sendMessage: async (conversationId, messageData) => {
    try {
      const response = await apiClient.post(
        `/api/messages/conversations/${conversationId}/send`,
        messageData
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Create new conversation
  createConversation: async (pharmacistId, patientId) => {
    try {
      const response = await apiClient.post('/api/messages/conversations', {
        pharmacistId,
        patientId
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Mark messages as read
  markAsRead: async (conversationId) => {
    try {
      const response = await apiClient.put(
        `/api/messages/conversations/${conversationId}/read`
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get available pharmacists
  getAvailablePharmacists: async () => {
    try {
      const response = await apiClient.get('/api/messages/pharmacists');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

// ==================== PATIENT PROFILE ====================
export const patientService = {
  // Get patient profile
  getProfile: async (patientId) => {
    try {
      const response = await apiClient.get(`/api/patients/${patientId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update patient profile
  updateProfile: async (patientId, profileData) => {
    try {
      const response = await apiClient.put(
        `/api/patients/${patientId}`,
        profileData
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get patient allergies
  getAllergies: async (patientId) => {
    try {
      const response = await apiClient.get(`/api/patients/${patientId}/allergies`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update notification preferences
  updateNotificationPreferences: async (patientId, preferences) => {
    try {
      const response = await apiClient.put(
        `/api/patients/${patientId}/notifications`,
        preferences
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

// ==================== PHARMACY INFO ====================
export const pharmacyService = {
  // Get pharmacy details
  getPharmacyInfo: async (pharmacyId) => {
    try {
      const response = await apiClient.get(`/api/pharmacy/${pharmacyId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get pharmacy hours
  getHours: async (pharmacyId) => {
    try {
      const response = await apiClient.get(`/api/pharmacy/${pharmacyId}/hours`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get pharmacy contact
  getContact: async (pharmacyId) => {
    try {
      const response = await apiClient.get(`/api/pharmacy/${pharmacyId}/contact`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

// ==================== NOTIFICATIONS ====================
export const notificationService = {
  // Get notifications
  getNotifications: async (patientId, limit = 20) => {
    try {
      const response = await apiClient.get('/api/notifications', {
        params: { patientId, limit }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Mark notification as read
  markAsRead: async (notificationId) => {
    try {
      const response = await apiClient.put(
        `/api/notifications/${notificationId}/read`
      );
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Delete notification
  delete: async (notificationId) => {
    try {
      const response = await apiClient.delete(`/api/notifications/${notificationId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

export default apiClient;