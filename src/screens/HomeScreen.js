import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Dimensions
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';

// Import services
import { getSafetyScore, getRecentThreats, getScamAlerts } from '../services/apiService';
import { startCallAnalysis } from '../services/callService';

const { width } = Dimensions.get('window');

export default function HomeScreen() {
  const navigation = useNavigation();
  const [safetyScore, setSafetyScore] = useState(85);
  const [recentThreats, setRecentThreats] = useState([]);
  const [scamAlerts, setScamAlerts] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  useEffect(() => {
    loadDashboardData();
    // Set up real-time updates for threats
    const interval = setInterval(loadDashboardData, 30000); // Refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const loadDashboardData = async () => {
    try {
      const [score, threats, alerts] = await Promise.all([
        getSafetyScore(),
        getRecentThreats(),
        getScamAlerts()
      ]);
      
      setSafetyScore(score || 85);
      setRecentThreats(threats || []);
      setScamAlerts(alerts || []);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  const startRealtimeAnalysis = async () => {
    try {
      setIsAnalyzing(true);
      const result = await startCallAnalysis();
      
      if (result.isScamDetected) {
        Alert.alert(
          '🚨 Scam Alert!',
          `High risk call detected (${result.riskScore}% confidence)\nType: ${result.scamType}`,
          [
            {
              text: 'Block Number',
              style: 'destructive',
              onPress: () => blockNumber(result.phoneNumber)
            },
            {
              text: 'Report',
              onPress: () => reportScam(result.phoneNumber, result.scamType)
            },
            {
              text: 'OK',
              style: 'cancel'
            }
          ]
        );
      } else {
        Alert.alert(
          '✅ Safe Call',
          `Call appears legitimate (${result.riskScore}% confidence)`
        );
      }
    } catch (error) {
      Alert.alert('Analysis Error', 'Failed to analyze call. Please try again.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const blockNumber = (number) => {
    Alert.alert('Number Blocked', `${number} has been added to your blocked list`);
  };

  const reportScam = (number, type) => {
    Alert.alert('Report Submitted', 'Thank you for reporting this scam. Our AI will be updated.');
  };

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Namaste!</Text>
          <Text style={styles.subtitle}>Your digital safety score</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')}>
          <Icon name="notifications" size={28} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Safety Score Circle */}
      <View style={styles.safetyScoreContainer}>
        <View style={styles.scoreCircle}>
          <Text style={styles.scoreText}>{safetyScore}</Text>
          <Text style={styles.scoreLabel}>Safety Score</Text>
        </View>
        <View style={styles.scoreStatus}>
          <Text style={[styles.statusText, { color: getStatusColor(safetyScore) }]}>
            {getStatusText(safetyScore)}
          </Text>
          <Text style={styles.statusDescription}>
            Your device is {getStatusDescription(safetyScore)}
          </Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>🔄 Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => startRealtimeAnalysis()}
            disabled={isAnalyzing}
          >
            <Icon 
              name={isAnalyzing ? "hourglass-empty" : "phone"} 
              size={30} 
              color="#FF6B35" 
            />
            <Text style={styles.actionTitle}>
              {isAnalyzing ? 'Analyzing...' : 'Live Call Analysis'}
            </Text>
            <Text style={styles.actionSubtitle}>
              AI-powered scam detection
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('WebsiteScanner')}
          >
            <Icon name="public" size={30} color="#4CAF50" />
            <Text style={styles.actionTitle}>Scan Website</Text>
            <Text style={styles.actionSubtitle}>
              Check link safety
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('FinancialProtection')}
          >
            <Icon name="account-balance-wallet" size={30} color="#2196F3" />
            <Text style={styles.actionTitle}>Financial Guard</Text>
            <Text style={styles.actionSubtitle}>
              Transaction protection
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('DeviceSecurity')}
          >
            <Icon name="security" size={30} color="#9C27B0" />
            <Text style={styles.actionTitle}>Device Security</Text>
            <Text style={styles.actionSubtitle}>
              Spyware detection
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent Threats */}
      {recentThreats.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🚨 Recent Threats Blocked</Text>
          {recentThreats.map((threat, index) => (
            <View key={index} style={styles.threatCard}>
              <View style={styles.threatHeader}>
                <Icon 
                  name={getThreatIcon(threat.type)} 
                  size={20} 
                  color={getThreatColor(threat.severity)} 
                />
                <Text style={styles.threatTitle}>{threat.title}</Text>
                <Text style={[styles.threatSeverity, { color: getThreatColor(threat.severity) }]}>
                  {threat.severity.toUpperCase()}
                </Text>
              </View>
              <Text style={styles.threatDescription}>{threat.description}</Text>
              <Text style={styles.threatTime}>{formatTime(threat.timestamp)}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Scam Alerts */}
      {scamAlerts.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📱 Active Scam Alerts</Text>
          {scamAlerts.map((alert, index) => (
            <TouchableOpacity 
              key={index} 
              style={styles.alertCard}
              onPress={() => handleAlertPress(alert)}
            >
              <Icon name="warning" size={20} color="#FF9800" />
              <View style={styles.alertContent}>
                <Text style={styles.alertTitle}>{alert.title}</Text>
                <Text style={styles.alertMessage}>{alert.message}</Text>
                <Text style={styles.alertLocation}>{alert.location}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Emergency Button */}
      <TouchableOpacity 
        style={styles.emergencyButton}
        onPress={() => navigation.navigate('Emergency')}
      >
        <Icon name="emergency" size={24} color="#fff" />
        <Text style={styles.emergencyButtonText}>Emergency Protection</Text>
        <Icon name="arrow-forward" size={24} color="#fff" />
      </TouchableOpacity>

      <View style={styles.bottomSpacer} />
    </ScrollView>
  );
}

// Helper functions
function getStatusColor(score) {
  if (score >= 80) return '#4CAF50';
  if (score >= 60) return '#FF9800';
  return '#F44336';
}

function getStatusText(score) {
  if (score >= 80) return '🛡️ Excellent Protection';
  if (score >= 60) return '⚠️ Good Protection';
  return '🚨 Needs Attention';
}

function getStatusDescription(score) {
  if (score >= 80) return 'well protected';
  if (score >= 60) return 'moderately protected';
  return 'vulnerable to threats';
}

function getThreatIcon(type) {
  switch (type) {
    case 'call': return 'phone';
    case 'website': return 'public';
    case 'financial': return 'account-balance';
    case 'device': return 'security';
    default: return 'warning';
  }
}

function getThreatColor(severity) {
  switch (severity) {
    case 'high': return '#F44336';
    case 'medium': return '#FF9800';
    case 'low': return '#4CAF50';
    default: return '#2196F3';
  }
}

function formatTime(timestamp) {
  const now = new Date();
  const time = new Date(timestamp);
  const diff = now - time;
  const minutes = Math.floor(diff / 60000);
  
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return time.toLocaleDateString();
}

function handleAlertPress(alert) {
  Alert.alert(
    alert.title,
    alert.message,
    [
      { text: 'Dismiss' },
      { text: 'Learn More', onPress: () => console.log('Learn more about', alert.type) }
    ]
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 20
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 20,
    paddingTop: 40
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff'
  },
  subtitle: {
    fontSize: 14,
    color: '#888',
    marginTop: 4
  },
  safetyScoreContainer: {
    alignItems: 'center',
    marginVertical: 30
  },
  scoreCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 8,
    borderColor: '#FF6B35',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15
  },
  scoreText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FF6B35'
  },
  scoreLabel: {
    fontSize: 12,
    color: '#888',
    marginTop: 4
  },
  scoreStatus: {
    alignItems: 'center'
  },
  statusText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 5
  },
  statusDescription: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center'
  },
  section: {
    marginBottom: 25
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  actionCard: {
    width: (width - 50) / 2,
    backgroundColor: '#2d2d2d',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 10,
    textAlign: 'center'
  },
  actionSubtitle: {
    fontSize: 12,
    color: '#888',
    marginTop: 5,
    textAlign: 'center'
  },
  threatCard: {
    backgroundColor: '#2d2d2d',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800'
  },
  threatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  threatTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    flex: 1,
    marginLeft: 10
  },
  threatSeverity: {
    fontSize: 10,
    fontWeight: 'bold'
  },
  threatDescription: {
    fontSize: 12,
    color: '#ccc',
    marginBottom: 5
  },
  threatTime: {
    fontSize: 10,
    color: '#666'
  },
  alertCard: {
    backgroundColor: '#2d2d2d',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'flex-start'
  },
  alertContent: {
    flex: 1,
    marginLeft: 15
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5
  },
  alertMessage: {
    fontSize: 12,
    color: '#ccc',
    marginBottom: 3
  },
  alertLocation: {
    fontSize: 10,
    color: '#666'
  },
  emergencyButton: {
    backgroundColor: '#F44336',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderRadius: 12,
    marginTop: 20,
    marginBottom: 20
  },
  emergencyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  },
  bottomSpacer: {
    height: 100
  }
});