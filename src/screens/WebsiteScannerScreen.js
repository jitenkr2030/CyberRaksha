import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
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

const WebsiteScannerScreen = () => {
  const [urlInput, setUrlInput] = useState('');
  const [scanResults, setScanResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recentScans, setRecentScans] = useState([]);
  const [scannerStats, setScannerStats] = useState({
    websitesScanned: 0,
    threatsBlocked: 0,
    phishingSites: 0,
    malwareSites: 0,
  });

  useEffect(() => {
    loadRecentScans();
    loadStats();
  }, []);

  const loadRecentScans = async () => {
    try {
      const response = await apiService.get('/ai/website-scans/recent');
      setRecentScans(response.data);
    } catch (error) {
      console.error('Error loading recent scans:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await apiService.get('/ai/website-scans/stats');
      setScannerStats(response.data);
    } catch (error) {
      console.error('Error loading scanner stats:', error);
    }
  };

  const validateUrl = (url) => {
    const urlPattern = /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)$/;
    return urlPattern.test(url);
  };

  const normalizeUrl = (url) => {
    if (!url.startsWith('http://') && !url.startsWith('https://')) {
      return 'https://' + url;
    }
    return url;
  };

  const scanWebsite = async () => {
    if (!urlInput.trim()) {
      Alert.alert('Error', 'Please enter a URL to scan');
      return;
    }

    const normalizedUrl = normalizeUrl(urlInput.trim());
    if (!validateUrl(normalizedUrl)) {
      Alert.alert('Error', 'Please enter a valid URL');
      return;
    }

    setLoading(true);
    try {
      const response = await apiService.post('/ai/scan-website', {
        url: normalizedUrl,
      });

      const scanResult = {
        id: Date.now().toString(),
        url: normalizedUrl,
        timestamp: new Date().toISOString(),
        ...response.data,
      };

      setScanResults(prev => [scanResult, ...prev.slice(0, 19)]); // Keep last 20 scans
      setRecentScans(prev => [scanResult, ...prev.slice(0, 9)]); // Keep last 10 for recent list
      setUrlInput('');
    } catch (error) {
      Alert.alert('Scan Failed', 'Unable to scan website. Please check the URL and try again.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const reportMalicious = (url, reason) => {
    Alert.alert(
      'Report Malicious Website',
      `Report ${url} as ${reason}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          onPress: async () => {
            try {
              await apiService.post('/scam/report', {
                url,
                type: 'website',
                reason,
                source: 'website-scanner',
              });
              Alert.alert('Reported', 'Thank you for reporting this malicious website');
            } catch (error) {
              Alert.alert('Error', 'Failed to submit report');
            }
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
      case 'SAFE': return '#388e3c';
      default: return '#757575';
    }
  };

  const getRiskIcon = (risk) => {
    switch (risk) {
      case 'HIGH': return 'error';
      case 'MEDIUM': return 'warning';
      case 'LOW': return 'info';
      case 'SAFE': return 'check-circle';
      default: return 'help';
    }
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

  const renderScanResult = ({ item }) => (
    <View style={styles.scanCard}>
      <View style={styles.scanHeader}>
        <View style={styles.urlContainer}>
          <Icon name="language" size={16} color="#1976d2" />
          <Text style={styles.urlText} numberOfLines={1}>
            {item.domain}
          </Text>
        </View>
        <View style={[styles.riskBadge, { backgroundColor: getRiskLevelColor(item.threatLevel) }]}>
          <Icon name={getRiskIcon(item.threatLevel)} size={12} color="#fff" />
          <Text style={styles.riskText}>{item.threatLevel}</Text>
        </View>
      </View>

      <View style={styles.threatInfo}>
        <Text style={styles.threatType}>{item.threatType}</Text>
        {item.threatDescription && (
          <Text style={styles.threatDescription}>{item.threatDescription}</Text>
        )}
      </View>

      {item.threats && item.threats.length > 0 && (
        <View style={styles.threatsList}>
          <Text style={styles.threatsTitle}>Detected Threats:</Text>
          {item.threats.map((threat, index) => (
            <View key={index} style={styles.threatItem}>
              <Icon name="security" size={12} color="#f57c00" />
              <Text style={styles.threatText}>{threat}</Text>
            </View>
          ))}
        </View>
      )}

      {item.securityFeatures && (
        <View style={styles.securityFeatures}>
          <Text style={styles.featuresTitle}>Security Analysis:</Text>
          <View style={styles.featureItem}>
            <Text style={styles.featureText}>
              SSL Certificate: {item.securityFeatures.sslValid ? 'Valid' : 'Invalid or Missing'}
            </Text>
            <Icon 
              name={item.securityFeatures.sslValid ? 'check-circle' : 'cancel'} 
              size={16} 
              color={item.securityFeatures.sslValid ? '#388e3c' : '#d32f2f'} 
            />
          </View>
          <View style={styles.featureItem}>
            <Text style={styles.featureText}>
              Domain Age: {item.securityFeatures.domainAge} days
            </Text>
            <Icon 
              name={item.securityFeatures.domainAge > 365 ? 'check-circle' : 'warning'} 
              size={16} 
              color={item.securityFeatures.domainAge > 365 ? '#388e3c' : '#f57c00'} 
            />
          </View>
        </View>
      )}

      <View style={styles.actionButtons}>
        {item.threatLevel === 'HIGH' && (
          <TouchableOpacity
            style={[styles.actionButton, styles.blockButton]}
            onPress={() => reportMalicious(item.url, 'malicious')}
          >
            <Icon name="block" size={14} color="#fff" />
            <Text style={styles.actionButtonText}>Block</Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity
          style={[styles.actionButton, styles.reportButton]}
          onPress={() => reportMalicious(item.url, 'suspicious')}
        >
          <Icon name="report" size={14} color="#fff" />
          <Text style={styles.actionButtonText}>Report</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.scanFooter}>
        <Text style={styles.scanTime}>
          Scanned {formatTimeAgo(item.timestamp)}
        </Text>
      </View>
    </View>
  );

  const renderRecentScan = ({ item }) => (
    <View style={styles.recentScanCard}>
      <View style={styles.recentScanHeader}>
        <Icon name={getRiskIcon(item.threatLevel)} size={14} color={getRiskLevelColor(item.threatLevel)} />
        <Text style={styles.recentScanDomain} numberOfLines={1}>
          {item.domain}
        </Text>
      </View>
      <Text style={styles.recentScanTime}>{formatTimeAgo(item.timestamp)}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Website Scanner</Text>
        <Text style={styles.headerSubtitle}>
          AI-powered threat detection for web browsing
        </Text>
      </View>

      {/* Scanner Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{scannerStats.websitesScanned.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Scanned</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{scannerStats.threatsBlocked.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Threats Blocked</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{scannerStats.phishingSites}</Text>
          <Text style={styles.statLabel}>Phishing</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{scannerStats.malwareSites}</Text>
          <Text style={styles.statLabel}>Malware</Text>
        </View>
      </View>

      {/* URL Input */}
      <View style={styles.inputContainer}>
        <View style={styles.urlInputContainer}>
          <Icon name="language" size={20} color="#666" style={styles.inputIcon} />
          <TextInput
            style={styles.urlInput}
            placeholder="Enter website URL (e.g., example.com)"
            value={urlInput}
            onChangeText={setUrlInput}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            onSubmitEditing={scanWebsite}
          />
        </View>
        <TouchableOpacity
          style={[styles.scanButton, loading && styles.scanButtonDisabled]}
          onPress={scanWebsite}
          disabled={loading}
        >
          {loading ? (
            <Icon name="hourglass-empty" size={20} color="#fff" />
          ) : (
            <Icon name="search" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => setUrlInput('https://google.com')}
        >
          <Text style={styles.quickActionText}>Scan Google</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => setUrlInput('https://github.com')}
        >
          <Text style={styles.quickActionText}>Scan GitHub</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.quickActionButton}
          onPress={() => setUrlInput('https://stackoverflow.com')}
        >
          <Text style={styles.quickActionText}>Scan Stack Overflow</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Scans */}
      <Text style={styles.sectionTitle}>Recent Scans</Text>
      <FlatList
        data={recentScans}
        renderItem={renderRecentScan}
        keyExtractor={(item) => item.id.toString()}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.recentScansList}
        contentContainerStyle={styles.recentScansContent}
      />

      {/* Scan Results */}
      <Text style={styles.sectionTitle}>Scan Results</Text>
      <FlatList
        data={scanResults}
        renderItem={renderScanResult}
        keyExtractor={(item) => item.id.toString()}
        style={styles.resultsList}
        contentContainerStyle={styles.resultsContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon name="language" size={64} color="#ddd" />
            <Text style={styles.emptyStateText}>
              Enter a URL above to scan for threats
            </Text>
          </View>
        }
      />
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
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1976d2',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 9,
    color: '#666',
    textAlign: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 8,
  },
  urlInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 25,
    paddingHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  inputIcon: {
    marginRight: 8,
  },
  urlInput: {
    flex: 1,
    height: 50,
    fontSize: 16,
  },
  scanButton: {
    width: 50,
    height: 50,
    backgroundColor: '#1976d2',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scanButtonDisabled: {
    backgroundColor: '#999',
  },
  quickActions: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  quickActionButton: {
    flex: 1,
    backgroundColor: '#e3f2fd',
    borderRadius: 20,
    paddingVertical: 8,
    alignItems: 'center',
  },
  quickActionText: {
    fontSize: 12,
    color: '#1976d2',
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  recentScansList: {
    maxHeight: 70,
    marginBottom: 16,
  },
  recentScansContent: {
    paddingHorizontal: 16,
  },
  recentScanCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 10,
    marginRight: 8,
    width: 180,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  recentScanHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  recentScanDomain: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1a1a1a',
    flex: 1,
    marginLeft: 4,
  },
  recentScanTime: {
    fontSize: 10,
    color: '#666',
  },
  resultsList: {
    flex: 1,
  },
  resultsContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  scanCard: {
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
  scanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  urlContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  urlText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
    marginLeft: 4,
  },
  riskBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  riskText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  threatInfo: {
    marginBottom: 12,
  },
  threatType: {
    fontSize: 14,
    fontWeight: '500',
    color: '#d32f2f',
    marginBottom: 4,
  },
  threatDescription: {
    fontSize: 12,
    color: '#666',
    lineHeight: 16,
  },
  threatsList: {
    marginBottom: 12,
  },
  threatsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  threatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  threatText: {
    fontSize: 11,
    color: '#666',
    marginLeft: 4,
  },
  securityFeatures: {
    backgroundColor: '#f8f9fa',
    borderRadius: 6,
    padding: 8,
    marginBottom: 12,
  },
  featuresTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  featureItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 2,
  },
  featureText: {
    fontSize: 10,
    color: '#666',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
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
    fontSize: 11,
    fontWeight: '500',
  },
  scanFooter: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 6,
  },
  scanTime: {
    fontSize: 10,
    color: '#999',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    color: '#999',
    textAlign: 'center',
    marginTop: 16,
    fontSize: 14,
  },
});

export default WebsiteScannerScreen;