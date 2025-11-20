// API Service for backend communication
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking } from 'react-native';

// Configure API base URL
const API_BASE_URL = 'http://localhost:5000/api';

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor for authentication
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired, redirect to login
      AsyncStorage.removeItem('authToken');
      // navigation.navigate('Login');
    }
    return Promise.reject(error);
  }
);

// Authentication Services
export const authService = {
  // User registration
  async register(userData) {
    try {
      const response = await api.post('/auth/register', userData);
      if (response.data.token) {
        await AsyncStorage.setItem('authToken', response.data.token);
      }
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Registration failed');
    }
  },

  // User login
  async login(credentials) {
    try {
      const response = await api.post('/auth/login', credentials);
      if (response.data.token) {
        await AsyncStorage.setItem('authToken', response.data.token);
      }
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || 'Login failed');
    }
  },

  // Logout
  async logout() {
    try {
      await api.post('/auth/logout');
      await AsyncStorage.removeItem('authToken');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      await AsyncStorage.removeItem('authToken');
    }
  },

  // Check if user is authenticated
  async isAuthenticated() {
    const token = await AsyncStorage.getItem('authToken');
    return !!token;
  },

  // Get current user
  async getCurrentUser() {
    try {
      const response = await api.get('/user/profile');
      return response.data;
    } catch (error) {
      throw new Error('Failed to get user profile');
    }
  }
};

// Scam Database Services
export const scamService = {
  // Search scam numbers
  async searchScamNumbers(query) {
    try {
      const response = await api.get(`/scams/search?q=${encodeURIComponent(query)}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to search scam numbers');
    }
  },

  // Report a new scam
  async reportScam(scamData) {
    try {
      const response = await api.post('/scams/report', scamData);
      return response.data;
    } catch (error) {
      throw new Error('Failed to report scam');
    }
  },

  // Get recent scam reports
  async getRecentReports(limit = 10) {
    try {
      const response = await api.get(`/scams/recent?limit=${limit}`);
      return response.data;
    } catch (error) {
      throw new Error('Failed to get recent reports');
    }
  },

  // Check phone number risk
  async checkPhoneRisk(phoneNumber) {
    try {
      const response = await api.post('/scams/check-phone', { phoneNumber });
      return response.data;
    } catch (error) {
      throw new Error('Failed to check phone risk');
    }
  },

  // Analyze website safety
  async analyzeWebsite(url) {
    try {
      const response = await api.post('/scams/analyze-website', { url });
      return response.data;
    } catch (error) {
      throw new Error('Failed to analyze website');
    }
  }
};

// AI Analysis Services
export const aiService = {
  // Analyze call content
  async analyzeCallContent(transcript, phoneNumber) {
    try {
      const response = await api.post('/ai/analyze-call', {
        transcript,
        phoneNumber
      });
      return response.data;
    } catch (error) {
      throw new Error('Failed to analyze call content');
    }
  },

  // Predict scam probability
  async predictScam(inputData) {
    try {
      const response = await api.post('/ai/predict', inputData);
      return response.data;
    } catch (error) {
      throw new Error('Failed to predict scam');
    }
  },

  // Get AI insights
  async getAIInsights() {
    try {
      const response = await api.get('/ai/insights');
      return response.data;
    } catch (error) {
      throw new Error('Failed to get AI insights');
    }
  }
};

// User Services
export const userService = {
  // Update user profile
  async updateProfile(profileData) {
    try {
      const response = await api.put('/user/profile', profileData);
      return response.data;
    } catch (error) {
      throw new Error('Failed to update profile');
    }
  },

  // Update user settings
  async updateSettings(settings) {
    try {
      const response = await api.put('/user/settings', settings);
      return response.data;
    } catch (error) {
      throw new Error('Failed to update settings');
    }
  },

  // Get user settings
  async getSettings() {
    try {
      const response = await api.get('/user/settings');
      return response.data;
    } catch (error) {
      throw new Error('Failed to get settings');
    }
  },

  // Add emergency contact
  async addEmergencyContact(contact) {
    try {
      const response = await api.post('/user/emergency-contacts', contact);
      return response.data;
    } catch (error) {
      throw new Error('Failed to add emergency contact');
    }
  },

  // Get emergency contacts
  async getEmergencyContacts() {
    try {
      const response = await api.get('/user/emergency-contacts');
      return response.data;
    } catch (error) {
      throw new Error('Failed to get emergency contacts');
    }
  }
};

// Safety Report Services
export const safetyService = {
  // Get safety score
  async getSafetyScore() {
    try {
      const response = await api.get('/reports/safety-score');
      return response.data;
    } catch (error) {
      // Return mock data if API fails
      return { score: 85, level: 'good', threatsBlocked: 23 };
    }
  },

  // Get recent threats
  async getRecentThreats() {
    try {
      const response = await api.get('/reports/recent-threats');
      return response.data;
    } catch (error) {
      // Return mock data if API fails
      return [
        {
          id: '1',
          type: 'call',
          title: 'Digital Arrest Scam',
          description: 'Fake police calling claiming Aadhaar block',
          severity: 'high',
          timestamp: new Date(Date.now() - 3600000).toISOString()
        },
        {
          id: '2',
          type: 'website',
          title: 'Phishing Site Blocked',
          description: 'Fake banking website detected',
          severity: 'medium',
          timestamp: new Date(Date.now() - 7200000).toISOString()
        }
      ];
    }
  },

  // Get scam alerts
  async getScamAlerts() {
    try {
      const response = await api.get('/reports/scams-alerts');
      return response.data;
    } catch (error) {
      // Return mock data if API fails
      return [
        {
          id: '1',
          type: 'digital_arrest',
          title: 'Digital Arrest Scam Alert',
          message: 'Multiple reports of fake police calls in Mumbai area',
          location: 'Mumbai, Maharashtra',
          timestamp: new Date(Date.now() - 1800000).toISOString()
        }
      ];
    }
  },

  // Generate safety report
  async generateSafetyReport(period = 'daily') {
    try {
      const response = await api.post('/reports/generate', { period });
      return response.data;
    } catch (error) {
      throw new Error('Failed to generate safety report');
    }
  }
};

// Financial Protection Services
export const financialService = {
  // Check transaction safety
  async checkTransaction(transactionData) {
    try {
      const response = await api.post('/financial/check-transaction', transactionData);
      return response.data;
    } catch (error) {
      throw new Error('Failed to check transaction safety');
    }
  },

  // Analyze QR code
  async analyzeQRCode(qrData) {
    try {
      const response = await api.post('/financial/analyze-qr', { qrData });
      return response.data;
    } catch (error) {
      throw new Error('Failed to analyze QR code');
    }
  },

  // Get financial alerts
  async getFinancialAlerts() {
    try {
      const response = await api.get('/financial/alerts');
      return response.data;
    } catch (error) {
      throw new Error('Failed to get financial alerts');
    }
  }
};

// Device Security Services
export const deviceService = {
  // Scan for threats
  async scanDevice() {
    try {
      const response = await api.post('/device/scan');
      return response.data;
    } catch (error) {
      throw new Error('Failed to scan device');
    }
  },

  // Check app permissions
  async checkAppPermissions() {
    try {
      const response = await api.get('/device/permissions');
      return response.data;
    } catch (error) {
      throw new Error('Failed to check app permissions');
    }
  },

  // Block suspicious app
  async blockApp(packageName) {
    try {
      const response = await api.post('/device/block-app', { packageName });
      return response.data;
    } catch (error) {
      throw new Error('Failed to block app');
    }
  }
};

// Emergency Services
export const emergencyService = {
  // Activate panic mode
  async activatePanicMode() {
    try {
      const response = await api.post('/emergency/panic-mode');
      return response.data;
    } catch (error) {
      throw new Error('Failed to activate panic mode');
    }
  },

  // Send emergency alert
  async sendEmergencyAlert(alertData) {
    try {
      const response = await api.post('/emergency/send-alert', alertData);
      return response.data;
    } catch (error) {
      throw new Error('Failed to send emergency alert');
    }
  },

  // Verify government ID
  async verifyGovernmentId(idData) {
    try {
      const response = await api.post('/emergency/verify-id', idData);
      return response.data;
    } catch (error) {
      throw new Error('Failed to verify government ID');
    }
  }
};

// Real-time Updates
export const realtimeService = {
  // Subscribe to real-time updates
  subscribe(callback) {
    // This would connect to WebSocket in production
    // For now, we'll use periodic polling
    const interval = setInterval(async () => {
      try {
        const response = await api.get('/realtime/updates');
        callback(response.data);
      } catch (error) {
        console.error('Real-time update error:', error);
      }
    }, 5000);

    return () => clearInterval(interval);
  },

  // Send location update
  async updateLocation(location) {
    try {
      await api.post('/realtime/location', location);
    } catch (error) {
      console.error('Failed to update location:', error);
    }
  }
};

// Export combined API service
export const apiService = {
  auth: authService,
  scam: scamService,
  ai: aiService,
  user: userService,
  safety: safetyService,
  financial: financialService,
  device: deviceService,
  emergency: emergencyService,
  realtime: realtimeService
};

// Export default
export default apiService;