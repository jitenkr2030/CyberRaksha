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
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import callService from '../services/callService';
import apiService from '../services/apiService';

const CallAnalysisScreen = () => {
  const [callHistory, setCallHistory] = useState([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentCall, setCurrentCall] = useState(null);
  const [realtimeStats, setRealtimeStats] = useState({
    callsAnalyzed: 0,
    scamsDetected: 0,
    usersProtected: 0,
  });

  useEffect(() => {
    loadCallHistory();
    loadStats();
    setupCallMonitoring();
  }, []);

  const setupCallMonitoring = () => {
    callService.onCallDetected(async (callInfo) => {
      setCurrentCall(callInfo);
      setIsAnalyzing(true);
      
      // Simulate AI call analysis
      const analysis = await analyzeCall(callInfo);
      setCurrentCall(prev => ({ ...prev, analysis }));
      setIsAnalyzing(false);
      
      // Update call history
      setCallHistory(prev => [analysis, ...prev.slice(0, 49)]); // Keep last 50 calls
    });

    callService.onCallEnded((callInfo) => {
      setCurrentCall(null);
      setIsAnalyzing(false);
    });
  };

  const loadCallHistory = async () => {
    try {
      const response = await apiService.get('/ai/call-history');
      setCallHistory(response.data);
    } catch (error) {
      console.error('Error loading call history:', error);
    }
  };

  const loadStats = async () => {
    try {
      const response = await apiService.get('/ai/stats');
      setRealtimeStats(response.data);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const analyzeCall = async (callInfo) => {
    try {
      const response = await apiService.post('/ai/analyze-call', {
        callerNumber: callInfo.phoneNumber,
        callDuration: callInfo.duration,
        timestamp: callInfo.timestamp,
      });
      
      return {
        id: Date.now().toString(),
        ...callInfo,
        ...response.data,
        analysis: {
          riskLevel: response.data.riskLevel,
          confidence: response.data.confidence,
          scamType: response.data.scamType,
          indicators: response.data.indicators,
          recommendations: response.data.recommendations,
        },
      };
    } catch (error) {
      console.error('Error analyzing call:', error);
      return {
        id: Date.now().toString(),
        ...callInfo,
        analysis: {
          riskLevel: 'UNKNOWN',
          confidence: 0,
          scamType: 'Unknown',
          indicators: [],
          recommendations: ['Unable to analyze call'],
        },
      };
    }
  };

  const blockNumber = (number) => {
    Alert.alert(
      'Block Number',
      `Block ${number}? This will prevent future calls from this number.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Block',
          onPress: () => {
            callService.blockNumber(number);
            Alert.alert('Blocked', `${number} has been blocked successfully`);
          },
        },
      ]
    );
  };

  const reportNumber = (number, type) => {
    Alert.alert(
      'Report Scam',
      `Report ${number} as ${type}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          onPress: async () => {
            try {
              await apiService.post('/scam/report', {
                number,
                type,
                source: 'call-analysis',
              });
              Alert.alert('Reported', 'Thank you for reporting this scam');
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
      default: return '#757575';
    }
  };

  const formatDuration = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatTime = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const renderCallItem = ({ item }) => (
    <View style={styles.callCard}>
      <View style={styles.callHeader}>
        <View style={styles.callerInfo}>
          <View style={styles.callerAvatar}>
            <Icon name="phone" size={20} color="#1976d2" />
          </View>
          <View>
            <Text style={styles.callerNumber}>{item.phoneNumber}</Text>
            <Text style={styles.callTime}>{formatTime(item.timestamp)} • {formatDuration(item.duration)}</Text>
          </View>
        </View>
        {item.analysis && (
          <View style={[styles.riskBadge, { backgroundColor: getRiskLevelColor(item.analysis.riskLevel) }]}>
            <Text style={styles.riskText}>{item.analysis.riskLevel}</Text>
          </View>
        )}
      </View>

      {item.analysis && (
        <View style={styles.analysisContainer}>
          <Text style={styles.analysisTitle}>AI Analysis Results</Text>
          
          <View style={styles.analysisMetrics}>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Confidence</Text>
              <Text style={styles.metricValue}>{item.analysis.confidence}%</Text>
            </View>
            <View style={styles.metric}>
              <Text style={styles.metricLabel}>Risk Level</Text>
              <Text style={[styles.metricValue, { color: getRiskLevelColor(item.analysis.riskLevel) }]}>
                {item.analysis.riskLevel}
              </Text>
            </View>
          </View>

          <View style={styles.indicatorsContainer}>
            <Text style={styles.indicatorsTitle}>Detected Indicators:</Text>
            {item.analysis.indicators.map((indicator, index) => (
              <View key={index} style={styles.indicator}>
                <Icon name="warning" size={12} color="#f57c00" />
                <Text style={styles.indicatorText}>{indicator}</Text>
              </View>
            ))}
          </View>

          {item.analysis.recommendations.length > 0 && (
            <View style={styles.recommendationsContainer}>
              <Text style={styles.recommendationsTitle}>Recommendations:</Text>
              {item.analysis.recommendations.map((rec, index) => (
                <Text key={index} style={styles.recommendation}>• {rec}</Text>
              ))}
            </View>
          )}
        </View>
      )}

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.blockButton]}
          onPress={() => blockNumber(item.phoneNumber)}
        >
          <Icon name="block" size={16} color="#fff" />
          <Text style={styles.actionButtonText}>Block</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.reportButton]}
          onPress={() => reportNumber(item.phoneNumber, 'Phone Scam')}
        >
          <Icon name="report" size={16} color="#fff" />
          <Text style={styles.actionButtonText}>Report</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderCurrentCall = () => {
    if (!currentCall) return null;

    return (
      <View style={styles.currentCallContainer}>
        <Text style={styles.currentCallTitle}>Live Call Analysis</Text>
        <View style={styles.callerInfo}>
          <View style={styles.callerAvatar}>
            <Icon name="phone" size={24} color="#1976d2" />
          </View>
          <View>
            <Text style={styles.callerNumber}>{currentCall.phoneNumber}</Text>
            <Text style={styles.callTime}>Incoming call...</Text>
          </View>
        </View>
        
        {isAnalyzing ? (
          <View style={styles.analyzingContainer}>
            <Icon name="psychology" size={32} color="#1976d2" />
            <Text style={styles.analyzingText}>AI analyzing call patterns...</Text>
          </View>
        ) : currentCall.analysis ? (
          <View style={[styles.liveAnalysis, { borderColor: getRiskLevelColor(currentCall.analysis.riskLevel) }]}>
            <Text style={styles.liveAnalysisTitle}>Live Analysis Results</Text>
            <Text style={[styles.riskLevel, { color: getRiskLevelColor(currentCall.analysis.riskLevel) }]}>
              {currentCall.analysis.riskLevel} RISK
            </Text>
            <Text style={styles.confidence}>Confidence: {currentCall.analysis.confidence}%</Text>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Call Analysis</Text>
        <Text style={styles.headerSubtitle}>Real-time AI protection</Text>
      </View>

      {/* Current Call */}
      {renderCurrentCall()}

      {/* Live Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{realtimeStats.callsAnalyzed}</Text>
          <Text style={styles.statLabel}>Calls Analyzed</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{realtimeStats.scamsDetected}</Text>
          <Text style={styles.statLabel}>Scams Detected</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{realtimeStats.usersProtected}</Text>
          <Text style={styles.statLabel}>Users Protected</Text>
        </View>
      </View>

      {/* Controls */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => callService.startMonitoring()}
        >
          <Icon name="play-arrow" size={20} color="#fff" />
          <Text style={styles.controlButtonText}>Start Monitoring</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.controlButton}
          onPress={() => callService.stopMonitoring()}
        >
          <Icon name="stop" size={20} color="#fff" />
          <Text style={styles.controlButtonText}>Stop Monitoring</Text>
        </TouchableOpacity>
      </View>

      {/* Call History */}
      <Text style={styles.sectionTitle}>Call History</Text>
      <FlatList
        data={callHistory}
        renderItem={renderCallItem}
        keyExtractor={(item) => item.id.toString()}
        style={styles.callHistoryList}
        contentContainerStyle={styles.callHistoryContent}
        showsVerticalScrollIndicator={false}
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
  currentCallContainer: {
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
  currentCallTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 12,
  },
  callerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  callerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  callerNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  callTime: {
    fontSize: 12,
    color: '#666',
  },
  analyzingContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  analyzingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
  liveAnalysis: {
    borderWidth: 2,
    borderRadius: 8,
    padding: 12,
  },
  liveAnalysisTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  riskLevel: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  confidence: {
    fontSize: 12,
    color: '#666',
  },
  statsContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    marginHorizontal: 16,
    marginBottom: 12,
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
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1976d2',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
  },
  controlsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 16,
    gap: 8,
  },
  controlButton: {
    flex: 1,
    backgroundColor: '#1976d2',
    borderRadius: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  controlButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  callHistoryList: {
    flex: 1,
  },
  callHistoryContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  callCard: {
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
  callHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  riskBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  riskText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  analysisContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  analysisTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  analysisMetrics: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  metric: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 10,
    color: '#666',
    marginBottom: 2,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  indicatorsContainer: {
    marginBottom: 8,
  },
  indicatorsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  indicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  indicatorText: {
    fontSize: 11,
    color: '#666',
    marginLeft: 4,
  },
  recommendationsContainer: {
    marginTop: 8,
  },
  recommendationsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  recommendation: {
    fontSize: 11,
    color: '#1976d2',
    marginBottom: 2,
  },
  actionButtons: {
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
});

export default CallAnalysisScreen;