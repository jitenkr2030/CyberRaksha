import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Switch,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import apiService from '../services/apiService';
import backgroundService from '../services/backgroundService';

const DeviceSecurityScreen = () => {
  const [deviceHealth, setDeviceHealth] = useState(null);
  const [suspiciousApps, setSuspiciousApps] = useState([]);
  const [securitySettings, setSecuritySettings] = useState({
    realTimeProtection: true,
    appScanning: true,
    permissionMonitoring: true,
    rootDetection: false,
    networkSecurity: true,
    antiTheft: false,
    autoUpdates: true,
    privacyProtection: true,
  });
  const [securityStats, setSecurityStats] = useState({
    appsScanned: 0,
    threatsFound: 0,
    permissionsFlagged: 0,
    lastScan: null,
  });
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    loadDeviceHealth();
    loadSuspiciousApps();
    loadSecuritySettings();
    loadSecurityStats();
  }, []);

  const loadDeviceHealth = async () => {
    try {
      const response = await apiService.get('/device/health');
      setDeviceHealth(response.data);
    } catch (error) {
      console.error('Error loading device health:', error);
      // Mock data for demonstration
      setDeviceHealth({
        overallScore: 85,
        batteryHealth: 92,
        storageUsed: 68,
        ramUsage: 45,
        securityScore: 88,
        risksFound: [
          { type: 'outdated_app', description: '3 apps need updates', severity: 'MEDIUM' },
          { type: 'permission_risk', description: '2 apps have excessive permissions', severity: 'HIGH' },
        ],
        lastScan: new Date().toISOString(),
      });
    }
  };

  const loadSuspiciousApps = async () => {
    try {
      const response = await apiService.get('/device/suspicious-apps');
      setSuspiciousApps(response.data);
    } catch (error) {
      console.error('Error loading suspicious apps:', error);
      // Mock data for demonstration
      setSuspiciousApps([
        {
          id: '1',
          name: 'Unknown App',
          packageName: 'com.unknown.app',
          riskLevel: 'HIGH',
          riskScore: 85,
          suspiciousPermissions: ['CAMERA', 'MICROPHONE', 'CONTACTS', 'LOCATION'],
          concerns: ['Unverified developer', 'Excessive permissions', 'Data collection'],
          lastScan: new Date().toISOString(),
        },
        {
          id: '2',
          name: 'FlashLight Pro',
          packageName: 'com.flashlight.pro',
          riskLevel: 'MEDIUM',
          riskScore: 65,
          suspiciousPermissions: ['SMS', 'PHONE_CALLS'],
          concerns: ['Requests unnecessary SMS permissions'],
          lastScan: new Date().toISOString(),
        },
      ]);
    }
  };

  const loadSecuritySettings = async () => {
    try {
      const response = await apiService.get('/device/settings');
      setSecuritySettings(response.data);
    } catch (error) {
      console.error('Error loading security settings:', error);
    }
  };

  const loadSecurityStats = async () => {
    try {
      const response = await apiService.get('/device/stats');
      setSecurityStats(response.data);
    } catch (error) {
      console.error('Error loading security stats:', error);
      // Mock data for demonstration
      setSecurityStats({
        appsScanned: 147,
        threatsFound: 5,
        permissionsFlagged: 12,
        lastScan: new Date().toISOString(),
      });
    }
  };

  const runSecurityScan = async () => {
    setScanning(true);
    try {
      // Start background scanning
      await backgroundService.startDeviceScan();
      
      // Simulate scan progress
      const scanInterval = setInterval(() => {
        loadSecurityStats();
        loadSuspiciousApps();
        loadDeviceHealth();
      }, 2000);

      // Stop scanning after 10 seconds (simulated)
      setTimeout(async () => {
        clearInterval(scanInterval);
        setScanning(false);
        await backgroundService.stopDeviceScan();
        Alert.alert('Scan Complete', 'Device security scan completed successfully');
      }, 10000);
    } catch (error) {
      console.error('Error running security scan:', error);
      setScanning(false);
      Alert.alert('Scan Failed', 'Unable to complete security scan');
    }
  };

  const updateSetting = async (key, value) => {
    setSecuritySettings(prev => ({ ...prev, [key]: value }));
    try {
      await apiService.put('/device/settings', { [key]: value });
    } catch (error) {
      console.error('Error updating setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const uninstallApp = (app) => {
    Alert.alert(
      'Uninstall App',
      `Are you sure you want to uninstall ${app.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Uninstall',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.post('/device/uninstall-app', { packageName: app.packageName });
              Alert.alert('Uninstalled', `${app.name} has been uninstalled`);
              loadSuspiciousApps();
            } catch (error) {
              Alert.alert('Error', 'Failed to uninstall app');
            }
          },
        },
      ]
    );
  };

  const restrictAppPermissions = (app) => {
    Alert.alert(
      'Restrict Permissions',
      `Review and restrict ${app.name} permissions?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Review',
          onPress: () => {
            // Navigate to permission management screen
            Alert.alert('Permission Review', 'This will open the app permission management screen');
          },
        },
      ]
    );
  };

  const getRiskLevelColor = (risk) => {
    switch (risk) {
      case 'HIGH': return '#d32f2f';
      case 'MEDIUM': return '#f57c00';
      case 'LOW': return '#fbc02d';
      default: return '#757575';
    }
  };

  const getHealthScoreColor = (score) => {
    if (score >= 80) return '#4caf50';
    if (score >= 60) return '#fbc02d';
    return '#d32f2f';
  };

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const scanTime = new Date(timestamp);
    const diffMinutes = Math.floor((now - scanTime) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  const SettingItem = ({ icon, title, subtitle, value, onValueChange }) => (
    <View style={styles.settingItem}>
      <View style={styles.settingIconContainer}>
        <Icon name={icon} size={20} color="#1976d2" />
      </View>
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: '#e0e0e0', true: '#1976d2' }}
        thumbColor={value ? '#fff' : '#f5f5f5'}
      />
    </View>
  );

  const renderSuspiciousApp = ({ item }) => (
    <View style={styles.appCard}>
      <View style={styles.appHeader}>
        <View style={styles.appIconContainer}>
          <Icon name="apps" size={20} color="#1976d2" />
        </View>
        <View style={styles.appInfo}>
          <Text style={styles.appName}>{item.name}</Text>
          <Text style={styles.appPackage}>{item.packageName}</Text>
        </View>
        <View style={[styles.riskBadge, { backgroundColor: getRiskLevelColor(item.riskLevel) }]}>
          <Text style={styles.riskText}>{item.riskLevel}</Text>
        </View>
      </View>

      <View style={styles.riskScoreContainer}>
        <Text style={styles.riskScoreLabel}>Risk Score:</Text>
        <Text style={[styles.riskScore, { color: getRiskLevelColor(item.riskLevel) }]}>
          {item.riskScore}/100
        </Text>
      </View>

      <View style={styles.suspiciousPermissions}>
        <Text style={styles.permissionsTitle}>Suspicious Permissions:</Text>
        <View style={styles.permissionsList}>
          {item.suspiciousPermissions.map((permission, index) => (
            <View key={index} style={styles.permissionBadge}>
              <Text style={styles.permissionText}>{permission}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.concerns}>
        <Text style={styles.concernsTitle}>Concerns:</Text>
        {item.concerns.map((concern, index) => (
          <Text key={index} style={styles.concernText}>• {concern}</Text>
        ))}
      </View>

      <View style={styles.appActions}>
        <TouchableOpacity
          style={[styles.appActionButton, styles.restrictButton]}
          onPress={() => restrictAppPermissions(item)}
        >
          <Icon name="security" size={14} color="#fff" />
          <Text style={styles.appActionText}>Restrict</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.appActionButton, styles.uninstallButton]}
          onPress={() => uninstallApp(item)}
        >
          <Icon name="delete" size={14} color="#fff" />
          <Text style={styles.appActionText}>Uninstall</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Device Security</Text>
        <Text style={styles.headerSubtitle}>
          Comprehensive device protection and monitoring
        </Text>
      </View>

      {/* Security Scan Button */}
      <TouchableOpacity
        style={[styles.scanButton, scanning && styles.scanButtonActive]}
        onPress={runSecurityScan}
        disabled={scanning}
      >
        <Icon 
          name={scanning ? 'hourglass-empty' : 'security'} 
          size={24} 
          color="#fff" 
        />
        <Text style={styles.scanButtonText}>
          {scanning ? 'Scanning Device...' : 'Run Security Scan'}
        </Text>
      </TouchableOpacity>

      {/* Device Health Overview */}
      {deviceHealth && (
        <View style={styles.healthOverview}>
          <Text style={styles.sectionTitle}>Device Health</Text>
          <View style={styles.healthCard}>
            <View style={styles.overallScore}>
              <Text style={styles.scoreLabel}>Overall Health</Text>
              <Text style={[styles.scoreValue, { color: getHealthScoreColor(deviceHealth.overallScore) }]}>
                {deviceHealth.overallScore}/100
              </Text>
            </View>

            <View style={styles.healthMetrics}>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Battery</Text>
                <Text style={styles.metricValue}>{deviceHealth.batteryHealth}%</Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Storage</Text>
                <Text style={styles.metricValue}>{deviceHealth.storageUsed}%</Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>RAM</Text>
                <Text style={styles.metricValue}>{deviceHealth.ramUsage}%</Text>
              </View>
              <View style={styles.metric}>
                <Text style={styles.metricLabel}>Security</Text>
                <Text style={styles.metricValue}>{deviceHealth.securityScore}%</Text>
              </View>
            </View>

            {deviceHealth.risksFound.length > 0 && (
              <View style={styles.risksFound}>
                <Text style={styles.risksTitle}>Issues Found:</Text>
                {deviceHealth.risksFound.map((risk, index) => (
                  <View key={index} style={styles.riskItem}>
                    <Icon name="warning" size={14} color="#f57c00" />
                    <Text style={styles.riskText}>{risk.description}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>
      )}

      {/* Security Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{securityStats.appsScanned}</Text>
          <Text style={styles.statLabel}>Apps Scanned</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{securityStats.threatsFound}</Text>
          <Text style={styles.statLabel}>Threats Found</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{securityStats.permissionsFlagged}</Text>
          <Text style={styles.statLabel}>Flagged Permissions</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>
            {securityStats.lastScan ? formatTimeAgo(securityStats.lastScan) : 'Never'}
          </Text>
          <Text style={styles.statLabel}>Last Scan</Text>
        </View>
      </View>

      {/* Security Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Security Settings</Text>
        <View style={styles.settingsCard}>
          <SettingItem
            icon="security"
            title="Real-time Protection"
            subtitle="Monitor device continuously"
            value={securitySettings.realTimeProtection}
            onValueChange={(value) => updateSetting('realTimeProtection', value)}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="apps"
            title="App Scanning"
            subtitle="Scan installed apps for threats"
            value={securitySettings.appScanning}
            onValueChange={(value) => updateSetting('appScanning', value)}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="verified-user"
            title="Permission Monitoring"
            subtitle="Monitor app permissions"
            value={securitySettings.permissionMonitoring}
            onValueChange={(value) => updateSetting('permissionMonitoring', value)}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="network-check"
            title="Network Security"
            subtitle="Monitor network connections"
            value={securitySettings.networkSecurity}
            onValueChange={(value) => updateSetting('networkSecurity', value)}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="update"
            title="Auto Security Updates"
            subtitle="Automatically update security features"
            value={securitySettings.autoUpdates}
            onValueChange={(value) => updateSetting('autoUpdates', value)}
          />
        </View>
      </View>

      {/* Suspicious Apps */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Suspicious Apps</Text>
        <FlatList
          data={suspiciousApps}
          renderItem={renderSuspiciousApp}
          keyExtractor={(item) => item.id.toString()}
          style={styles.appsList}
          contentContainerStyle={styles.appsContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Icon name="verified" size={48} color="#4caf50" />
              <Text style={styles.emptyStateText}>No suspicious apps found</Text>
              <Text style={styles.emptyStateSubtext}>Your device is secure</Text>
            </View>
          }
        />
      </View>

      <View style={styles.bottomSpacing} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#666',
  },
  scanButton: {
    backgroundColor: '#1976d2',
    margin: 16,
    borderRadius: 12,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  scanButtonActive: {
    backgroundColor: '#1565c0',
  },
  scanButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  healthOverview: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginHorizontal: 16,
    marginBottom: 8,
  },
  healthCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  overallScore: {
    alignItems: 'center',
    marginBottom: 16,
  },
  scoreLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  scoreValue: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  healthMetrics: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  metric: {
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    color: '#666',
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  risksFound: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 12,
  },
  risksTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  riskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  riskText: {
    fontSize: 11,
    color: '#666',
    marginLeft: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1976d2',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 9,
    color: '#666',
    textAlign: 'center',
  },
  section: {
    marginBottom: 16,
  },
  settingsCard: {
    backgroundColor: '#fff',
    marginHorizontal: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  settingIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingContent: {
    flex: 1,
    marginRight: 12,
  },
  settingTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 11,
    color: '#666',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginLeft: 48,
  },
  appsList: {
    maxHeight: 400,
  },
  appsContent: {
    paddingHorizontal: 16,
  },
  appCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  appHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  appIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  appInfo: {
    flex: 1,
    marginRight: 8,
  },
  appName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  appPackage: {
    fontSize: 11,
    color: '#666',
  },
  riskBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  riskText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  riskScoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  riskScoreLabel: {
    fontSize: 12,
    color: '#666',
    marginRight: 8,
  },
  riskScore: {
    fontSize: 14,
    fontWeight: '600',
  },
  suspiciousPermissions: {
    marginBottom: 12,
  },
  permissionsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 6,
  },
  permissionsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  permissionBadge: {
    backgroundColor: '#fff3e0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  permissionText: {
    fontSize: 10,
    color: '#f57c00',
    fontWeight: '500',
  },
  concerns: {
    marginBottom: 12,
  },
  concernsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  concernText: {
    fontSize: 11,
    color: '#666',
    marginBottom: 2,
  },
  appActions: {
    flexDirection: 'row',
    gap: 8,
  },
  appActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 4,
  },
  restrictButton: {
    backgroundColor: '#f57c00',
  },
  uninstallButton: {
    backgroundColor: '#d32f2f',
  },
  appActionText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#4caf50',
    marginTop: 12,
  },
  emptyStateSubtext: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  bottomSpacing: {
    height: 20,
  },
});

export default DeviceSecurityScreen;