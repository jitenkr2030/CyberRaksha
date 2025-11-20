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
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import apiService from '../services/apiService';

const FinancialProtectionScreen = () => {
  const [fraudAlerts, setFraudAlerts] = useState([]);
  const [transactionHistory, setTransactionHistory] = useState([]);
  const [protectionSettings, setProtectionSettings] = useState({
    realTimeMonitoring: true,
    smsAlerts: true,
    emailAlerts: true,
    transactionLimits: false,
    suspiciousActivityAlerts: true,
    biometricVerification: true,
    autoBlockSuspicious: false,
  });
  const [financialStats, setFinancialStats] = useState({
    protectedAmount: 0,
    fraudPrevented: 0,
    suspiciousTransactions: 0,
    accountsProtected: 0,
  });

  useEffect(() => {
    loadFraudAlerts();
    loadTransactionHistory();
    loadProtectionSettings();
    loadFinancialStats();
  }, []);

  const loadFraudAlerts = async () => {
    try {
      const response = await apiService.get('/financial/fraud-alerts');
      setFraudAlerts(response.data);
    } catch (error) {
      console.error('Error loading fraud alerts:', error);
    }
  };

  const loadTransactionHistory = async () => {
    try {
      const response = await apiService.get('/financial/transactions');
      setTransactionHistory(response.data);
    } catch (error) {
      console.error('Error loading transaction history:', error);
    }
  };

  const loadProtectionSettings = async () => {
    try {
      const response = await apiService.get('/financial/settings');
      setProtectionSettings(response.data);
    } catch (error) {
      console.error('Error loading protection settings:', error);
    }
  };

  const loadFinancialStats = async () => {
    try {
      const response = await apiService.get('/financial/stats');
      setFinancialStats(response.data);
    } catch (error) {
      console.error('Error loading financial stats:', error);
    }
  };

  const updateSetting = async (key, value) => {
    setProtectionSettings(prev => ({ ...prev, [key]: value }));
    try {
      await apiService.put('/financial/settings', { [key]: value });
    } catch (error) {
      console.error('Error updating setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const reportSuspiciousActivity = (activity) => {
    Alert.alert(
      'Report Suspicious Activity',
      `Report this transaction as suspicious?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          onPress: async () => {
            try {
              await apiService.post('/financial/report-suspicious', {
                transactionId: activity.id,
                reason: 'User reported as suspicious',
              });
              Alert.alert('Reported', 'Thank you for reporting this suspicious activity');
              loadTransactionHistory();
            } catch (error) {
              Alert.alert('Error', 'Failed to submit report');
            }
          },
        },
      ]
    );
  };

  const blockAccount = (accountNumber) => {
    Alert.alert(
      'Block Account',
      `Block account ending with ${accountNumber.slice(-4)}? This will prevent all transactions.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          onPress: async () => {
            try {
              await apiService.post('/financial/block-account', {
                accountNumber,
              });
              Alert.alert('Blocked', 'Account has been blocked successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to block account');
            }
          },
        },
      ]
    );
  };

  const getAlertSeverityColor = (severity) => {
    switch (severity) {
      case 'CRITICAL': return '#d32f2f';
      case 'HIGH': return '#f57c00';
      case 'MEDIUM': return '#fbc02d';
      case 'LOW': return '#388e3c';
      default: return '#757575';
    }
  };

  const getAlertIcon = (severity) => {
    switch (severity) {
      case 'CRITICAL': return 'error';
      case 'HIGH': return 'warning';
      case 'MEDIUM': return 'info';
      case 'LOW': return 'check-circle';
      default: return 'help';
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatTimeAgo = (timestamp) => {
    const now = new Date();
    const alertTime = new Date(timestamp);
    const diffMinutes = Math.floor((now - alertTime) / (1000 * 60));
    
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
      <TouchableOpacity
        style={[
          styles.toggleButton,
          value ? styles.toggleActive : styles.toggleInactive,
        ]}
        onPress={() => onValueChange(!value)}
      >
        <View style={[
          styles.toggleCircle,
          value ? styles.circleActive : styles.circleInactive,
        ]} />
      </TouchableOpacity>
    </View>
  );

  const renderFraudAlert = ({ item }) => (
    <View style={styles.alertCard}>
      <View style={styles.alertHeader}>
        <View style={styles.alertIconContainer}>
          <Icon 
            name={getAlertIcon(item.severity)} 
            size={20} 
            color={getAlertSeverityColor(item.severity)} 
          />
        </View>
        <View style={styles.alertInfo}>
          <Text style={styles.alertTitle}>{item.type}</Text>
          <Text style={styles.alertDescription}>{item.description}</Text>
        </View>
        <View style={[styles.severityBadge, { backgroundColor: getAlertSeverityColor(item.severity) }]}>
          <Text style={styles.severityText}>{item.severity}</Text>
        </View>
      </View>

      <View style={styles.alertDetails}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Amount:</Text>
          <Text style={styles.detailValue}>{formatCurrency(item.amount)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Time:</Text>
          <Text style={styles.detailValue}>{formatTimeAgo(item.timestamp)}</Text>
        </View>
        {item.accountNumber && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Account:</Text>
            <Text style={styles.detailValue}>•••• {item.accountNumber.slice(-4)}</Text>
          </View>
        )}
      </View>

      <View style={styles.alertActions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.blockButton]}
          onPress={() => blockAccount(item.accountNumber)}
        >
          <Icon name="block" size={14} color="#fff" />
          <Text style={styles.actionButtonText}>Block</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.reportButton]}
          onPress={() => reportSuspiciousActivity(item)}
        >
          <Icon name="report" size={14} color="#fff" />
          <Text style={styles.actionButtonText}>Report</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderTransaction = ({ item }) => (
    <View style={styles.transactionCard}>
      <View style={styles.transactionHeader}>
        <View style={styles.transactionIconContainer}>
          <Icon 
            name={item.type === 'credit' ? 'arrow-upward' : 'arrow-downward'} 
            size={16} 
            color={item.type === 'credit' ? '#388e3c' : '#d32f2f'} 
          />
        </View>
        <View style={styles.transactionInfo}>
          <Text style={styles.transactionTitle}>{item.title}</Text>
          <Text style={styles.transactionSubtitle}>{item.merchant || item.description}</Text>
        </View>
        <Text style={[
          styles.transactionAmount,
          { color: item.type === 'credit' ? '#388e3c' : '#d32f2f' }
        ]}>
          {item.type === 'credit' ? '+' : '-'}{formatCurrency(item.amount)}
        </Text>
      </View>
      
      <View style={styles.transactionFooter}>
        <Text style={styles.transactionTime}>{formatTimeAgo(item.timestamp)}</Text>
        {item.isFlagged && (
          <View style={styles.flaggedBadge}>
            <Icon name="flag" size={12} color="#f57c00" />
            <Text style={styles.flaggedText}>Flagged</Text>
          </View>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Financial Protection</Text>
        <Text style={styles.headerSubtitle}>
          AI-powered fraud detection and financial security
        </Text>
      </View>

      {/* Financial Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{formatCurrency(financialStats.protectedAmount)}</Text>
          <Text style={styles.statLabel}>Protected</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{formatCurrency(financialStats.fraudPrevented)}</Text>
          <Text style={styles.statLabel}>Fraud Prevented</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{financialStats.suspiciousTransactions}</Text>
          <Text style={styles.statLabel}>Flagged</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{financialStats.accountsProtected}</Text>
          <Text style={styles.statLabel}>Protected</Text>
        </View>
      </View>

      {/* Protection Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Protection Settings</Text>
        <View style={styles.settingsCard}>
          <SettingItem
            icon="security"
            title="Real-time Monitoring"
            subtitle="Monitor transactions in real-time"
            value={protectionSettings.realTimeMonitoring}
            onValueChange={(value) => updateSetting('realTimeMonitoring', value)}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="sms"
            title="SMS Alerts"
            subtitle="Get SMS notifications for suspicious activity"
            value={protectionSettings.smsAlerts}
            onValueChange={(value) => updateSetting('smsAlerts', value)}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="email"
            title="Email Alerts"
            subtitle="Receive email notifications"
            value={protectionSettings.emailAlerts}
            onValueChange={(value) => updateSetting('emailAlerts', value)}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="fingerprint"
            title="Biometric Verification"
            subtitle="Use biometrics for high-value transactions"
            value={protectionSettings.biometricVerification}
            onValueChange={(value) => updateSetting('biometricVerification', value)}
          />
          <View style={styles.divider} />
          <SettingItem
            icon="warning"
            title="Auto-block Suspicious Activity"
            subtitle="Automatically block suspicious transactions"
            value={protectionSettings.autoBlockSuspicious}
            onValueChange={(value) => updateSetting('autoBlockSuspicious', value)}
          />
        </View>
      </View>

      {/* Fraud Alerts */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Fraud Alerts</Text>
        <FlatList
          data={fraudAlerts}
          renderItem={renderFraudAlert}
          keyExtractor={(item) => item.id.toString()}
          style={styles.alertsList}
          contentContainerStyle={styles.alertsContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Icon name="security" size={48} color="#4caf50" />
              <Text style={styles.emptyStateText}>No fraud alerts detected</Text>
              <Text style={styles.emptyStateSubtext}>Your financial accounts are secure</Text>
            </View>
          }
        />
      </View>

      {/* Transaction History */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Transactions</Text>
        <FlatList
          data={transactionHistory}
          renderItem={renderTransaction}
          keyExtractor={(item) => item.id.toString()}
          style={styles.transactionsList}
          contentContainerStyle={styles.transactionsContent}
          showsVerticalScrollIndicator={false}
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
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    margin: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statCard: {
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginHorizontal: 16,
    marginBottom: 8,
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
  toggleButton: {
    width: 48,
    height: 28,
    borderRadius: 14,
    paddingHorizontal: 2,
    justifyContent: 'center',
  },
  toggleActive: {
    backgroundColor: '#1976d2',
  },
  toggleInactive: {
    backgroundColor: '#e0e0e0',
  },
  toggleCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  circleActive: {
    alignSelf: 'flex-end',
  },
  circleInactive: {
    alignSelf: 'flex-start',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginLeft: 48,
  },
  alertsList: {
    maxHeight: 300,
  },
  alertsContent: {
    paddingHorizontal: 16,
  },
  transactionsList: {
    maxHeight: 300,
  },
  transactionsContent: {
    paddingHorizontal: 16,
  },
  alertCard: {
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
  alertHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  alertIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff3e0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  alertInfo: {
    flex: 1,
    marginRight: 8,
  },
  alertTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  alertDescription: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
  severityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  severityText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  alertDetails: {
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
    padding: 8,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  detailLabel: {
    fontSize: 11,
    color: '#666',
  },
  detailValue: {
    fontSize: 11,
    fontWeight: '500',
    color: '#1a1a1a',
  },
  alertActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 4,
  },
  blockButton: {
    backgroundColor: '#757575',
  },
  reportButton: {
    backgroundColor: '#d32f2f',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  transactionCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  transactionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  transactionIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
    marginRight: 8,
  },
  transactionTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  transactionSubtitle: {
    fontSize: 11,
    color: '#666',
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  transactionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  transactionTime: {
    fontSize: 10,
    color: '#999',
  },
  flaggedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff3e0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    gap: 2,
  },
  flaggedText: {
    fontSize: 10,
    color: '#f57c00',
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

export default FinancialProtectionScreen;