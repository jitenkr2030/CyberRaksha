// Background Service - Handles background monitoring and notifications
import BackgroundTimer from 'react-native-background-timer';
import PushNotification from 'react-native-push-notification';
import { Platform } from 'react-native';
import { apiService } from './apiService';
import { getCallAnalysisStatus } from './callService';

// Configure push notifications
PushNotification.configure({
  onNotification: function(notification) {
    console.log('Push notification received:', notification);
    
    if (notification.data && notification.data.type === 'scam_alert') {
      // Handle scam alert notification
      handleScamAlertNotification(notification.data);
    } else if (notification.data && notification.data.type === 'emergency') {
      // Handle emergency notification
      handleEmergencyNotification(notification.data);
    }
  },
  permissions: {
    alert: true,
    badge: true,
    sound: true,
  },
  popInitialNotification: true,
  requestPermissions: Platform.OS === 'ios',
});

// Background monitoring configuration
const BACKGROUND_TASKS = {
  CALL_MONITORING: 'call_monitoring',
  THREAT_SCANNING: 'threat_scanning',
  SAFETY_UPDATES: 'safety_updates',
  DATA_SYNC: 'data_sync'
};

class BackgroundService {
  constructor() {
    this.isMonitoring = false;
    this.backgroundTasks = new Map();
    this.intervalIds = new Map();
  }

  // Start background monitoring
  startBackgroundMonitoring() {
    if (this.isMonitoring) {
      console.log('Background monitoring already active');
      return;
    }

    console.log('🚀 Starting background monitoring...');
    this.isMonitoring = true;

    // Start all background tasks
    this.startCallMonitoring();
    this.startThreatScanning();
    this.startSafetyUpdates();
    this.startDataSync();

    console.log('✅ Background monitoring started successfully');
  }

  // Stop background monitoring
  stopBackgroundMonitoring() {
    console.log('🛑 Stopping background monitoring...');
    
    this.isMonitoring = false;

    // Clear all intervals
    for (const [task, intervalId] of this.intervalIds) {
      clearInterval(intervalId);
      this.intervalIds.delete(task);
    }

    console.log('🛑 Background monitoring stopped');
  }

  // Start call monitoring in background
  startCallMonitoring() {
    console.log('📞 Starting background call monitoring...');
    
    const intervalId = BackgroundTimer.setInterval(async () => {
      try {
        if (!this.isMonitoring) return;

        // Check call analysis status
        const status = getCallAnalysisStatus();
        
        if (status.hasActiveCall && status.currentCall.isScamDetected) {
          // Send emergency notification
          this.sendScamAlert(status.currentCall);
        }
        
      } catch (error) {
        console.error('Background call monitoring error:', error);
      }
    }, 30000); // Check every 30 seconds

    this.intervalIds.set(BACKGROUND_TASKS.CALL_MONITORING, intervalId);
  }

  // Start threat scanning
  startThreatScanning() {
    console.log('🛡️ Starting background threat scanning...');
    
    const intervalId = BackgroundTimer.setInterval(async () => {
      try {
        if (!this.isMonitoring) return;

        // Scan for device threats
        const threats = await this.scanForThreats();
        
        if (threats.length > 0) {
          this.handleDetectedThreats(threats);
        }
        
      } catch (error) {
        console.error('Background threat scanning error:', error);
      }
    }, 300000); // Scan every 5 minutes

    this.intervalIds.set(BACKGROUND_TASKS.THREAT_SCANNING, intervalId);
  }

  // Start safety updates
  startSafetyUpdates() {
    console.log('🔄 Starting safety updates...');
    
    const intervalId = BackgroundTimer.setInterval(async () => {
      try {
        if (!this.isMonitoring) return;

        // Update safety score and recent threats
        const [safetyScore, recentThreats] = await Promise.all([
          apiService.safety.getSafetyScore(),
          apiService.safety.getRecentThreats()
        ]);

        // Store in local storage for quick access
        await this.updateLocalData('safetyScore', safetyScore);
        await this.updateLocalData('recentThreats', recentThreats);
        
      } catch (error) {
        console.error('Background safety update error:', error);
      }
    }, 600000); // Update every 10 minutes

    this.intervalIds.set(BACKGROUND_TASKS.SAFETY_UPDATES, intervalId);
  }

  // Start data synchronization
  startDataSync() {
    console.log('🔄 Starting data synchronization...');
    
    const intervalId = BackgroundTimer.setInterval(async () => {
      try {
        if (!this.isMonitoring) return;

        // Sync pending reports and data
        await this.syncPendingData();
        
      } catch (error) {
        console.error('Background data sync error:', error);
      }
    }, 900000); // Sync every 15 minutes

    this.intervalIds.set(BACKGROUND_TASKS.DATA_SYNC, intervalId);
  }

  // Scan for device threats
  async scanForThreats() {
    try {
      // Simulate threat scanning
      const threats = [
        {
          id: 'threat_' + Date.now(),
          type: 'suspicious_app',
          severity: 'medium',
          description: 'Suspicious app detected: com.fake.banking',
          packageName: 'com.fake.banking',
          timestamp: new Date().toISOString()
        }
      ];

      return threats;
    } catch (error) {
      console.error('Threat scanning failed:', error);
      return [];
    }
  }

  // Handle detected threats
  async handleDetectedThreats(threats) {
    for (const threat of threats) {
      // Send threat notification
      this.sendThreatNotification(threat);
      
      // Auto-action based on threat severity
      if (threat.severity === 'high' || threat.severity === 'critical') {
        await this.handleHighPriorityThreat(threat);
      }
    }
  }

  // Send scam alert notification
  sendScamAlert(callData) {
    PushNotification.localNotification({
      title: '🚨 Scam Alert!',
      message: `High risk call detected from ${callData.phoneNumber}`,
      playSound: true,
      soundName: 'default',
      importance: 'high',
      data: {
        type: 'scam_alert',
        phoneNumber: callData.phoneNumber,
        riskScore: callData.riskScore
      }
    });
  }

  // Send threat notification
  sendThreatNotification(threat) {
    PushNotification.localNotification({
      title: '🛡️ Security Threat Detected',
      message: threat.description,
      playSound: true,
      soundName: 'warning',
      importance: threat.severity === 'critical' ? 'max' : 'high',
      data: {
        type: 'threat',
        threatId: threat.id,
        threatType: threat.type,
        severity: threat.severity
      }
    });
  }

  // Handle high priority threats
  async handleHighPriorityThreat(threat) {
    if (threat.type === 'suspicious_app') {
      // Auto-block suspicious app
      try {
        await apiService.device.blockApp(threat.packageName);
        console.log(`Auto-blocked suspicious app: ${threat.packageName}`);
      } catch (error) {
        console.error('Failed to auto-block app:', error);
      }
    }
  }

  // Sync pending data
  async syncPendingData() {
    try {
      // Get pending reports from local storage
      const pendingReports = await this.getLocalData('pendingReports') || [];
      
      if (pendingReports.length > 0) {
        // Sync each pending report
        for (const report of pendingReports) {
          try {
            await apiService.scam.reportScam(report);
            console.log('Synced pending report:', report.id);
          } catch (error) {
            console.error('Failed to sync report:', error);
          }
        }
        
        // Clear pending reports after successful sync
        await this.updateLocalData('pendingReports', []);
      }
      
    } catch (error) {
      console.error('Data sync failed:', error);
    }
  }

  // Send emergency alert
  async sendEmergencyAlert(alertData) {
    try {
      await apiService.emergency.sendEmergencyAlert(alertData);
      
      PushNotification.localNotification({
        title: '🚨 Emergency Alert Sent',
        message: 'Emergency contacts have been notified',
        playSound: true,
        soundName: 'emergency',
        importance: 'max',
        data: {
          type: 'emergency',
          alertId: alertData.id
        }
      });
      
    } catch (error) {
      console.error('Emergency alert failed:', error);
    }
  }

  // Update local data
  async updateLocalData(key, value) {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      await AsyncStorage.setItem(`bg_${key}`, JSON.stringify(value));
    } catch (error) {
      console.error('Failed to update local data:', error);
    }
  }

  // Get local data
  async getLocalData(key) {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const data = await AsyncStorage.getItem(`bg_${key}`);
      return data ? JSON.parse(data) : null;
    } catch (error) {
      console.error('Failed to get local data:', error);
      return null;
    }
  }

  // Get monitoring status
  getMonitoringStatus() {
    return {
      isMonitoring: this.isMonitoring,
      activeTasks: Array.from(this.backgroundTasks.keys()),
      uptime: Date.now() - (this.startTime || Date.now())
    };
  }
}

// Notification handlers
function handleScamAlertNotification(data) {
  console.log('Handling scam alert notification:', data);
  
  // Could trigger UI changes or additional actions
  // For now, just log the event
}

function handleEmergencyNotification(data) {
  console.log('Handling emergency notification:', data);
  
  // Could trigger emergency protocols
  // For now, just log the event
}

// Create singleton instance
const backgroundService = new BackgroundService();

// Export functions
export const startBackgroundMonitoring = () => backgroundService.startBackgroundMonitoring();
export const stopBackgroundMonitoring = () => backgroundService.stopBackgroundMonitoring();
export const sendEmergencyAlert = (data) => backgroundService.sendEmergencyAlert(data);
export const getBackgroundStatus = () => backgroundService.getMonitoringStatus();

export default backgroundService;