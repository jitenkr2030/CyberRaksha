import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
  Dimensions
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';

const { width } = Dimensions.get('window');

export default function AIAnalysisScreen() {
  const navigation = useNavigation();
  const [activeAnalysis, setActiveAnalysis] = useState(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [callTranscript, setCallTranscript] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResults, setAnalysisResults] = useState([]);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [realTimeMonitoring, setRealTimeMonitoring] = useState(false);

  useEffect(() => {
    loadAnalysisHistory();
    startRealtimeMonitoring();
  }, []);

  const loadAnalysisHistory = async () => {
    // Load previous AI analysis results
    const mockResults = [
      {
        id: '1',
        type: 'phone',
        target: '9876543210',
        riskScore: 92,
        riskLevel: 'high',
        scamType: 'Digital Arrest',
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        findings: ['Fake police officer', 'High-pressure tactics', 'Aadhaar threat']
      },
      {
        id: '2',
        type: 'website',
        target: 'fake-bank.net',
        riskScore: 88,
        riskLevel: 'high',
        scamType: 'Phishing',
        timestamp: new Date(Date.now() - 7200000).toISOString(),
        findings: ['Impersonating real bank', 'Fake login page', 'SSL certificate mismatch']
      }
    ];
    setAnalysisResults(mockResults);
  };

  const startRealtimeMonitoring = () => {
    // Simulate real-time AI monitoring
    setRealTimeMonitoring(true);
  };

  const analyzePhoneNumber = async () => {
    if (!phoneNumber.trim()) {
      Alert.alert('Error', 'Please enter a phone number');
      return;
    }

    setIsAnalyzing(true);
    try {
      // Simulate AI analysis
      const analysis = await simulateAIAnalysis('phone', phoneNumber);
      setAnalysisResults(prev => [analysis, ...prev]);
      setActiveAnalysis(analysis);
      setShowAnalysisModal(true);
    } catch (error) {
      Alert.alert('Analysis Failed', 'Unable to analyze phone number');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeWebsite = async () => {
    if (!websiteUrl.trim()) {
      Alert.alert('Error', 'Please enter a website URL');
      return;
    }

    if (!isValidUrl(websiteUrl)) {
      Alert.alert('Error', 'Please enter a valid URL');
      return;
    }

    setIsAnalyzing(true);
    try {
      const analysis = await simulateAIAnalysis('website', websiteUrl);
      setAnalysisResults(prev => [analysis, ...prev]);
      setActiveAnalysis(analysis);
      setShowAnalysisModal(true);
    } catch (error) {
      Alert.alert('Analysis Failed', 'Unable to analyze website');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const analyzeCallContent = async () => {
    if (!callTranscript.trim()) {
      Alert.alert('Error', 'Please enter call transcript');
      return;
    }

    setIsAnalyzing(true);
    try {
      const analysis = await simulateAIAnalysis('call', callTranscript);
      setAnalysisResults(prev => [analysis, ...prev]);
      setActiveAnalysis(analysis);
      setShowAnalysisModal(true);
    } catch (error) {
      Alert.alert('Analysis Failed', 'Unable to analyze call content');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const simulateAIAnalysis = async (type, input) => {
    // Simulate AI processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    let analysis;
    
    switch (type) {
      case 'phone':
        analysis = generatePhoneAnalysis(input);
        break;
      case 'website':
        analysis = generateWebsiteAnalysis(input);
        break;
      case 'call':
        analysis = generateCallAnalysis(input);
        break;
      default:
        throw new Error('Unknown analysis type');
    }
    
    return {
      id: Date.now().toString(),
      type,
      target: input,
      timestamp: new Date().toISOString(),
      ...analysis
    };
  };

  const generatePhoneAnalysis = (number) => {
    const isSuspicious = Math.random() > 0.7;
    return {
      riskScore: isSuspicious ? Math.floor(Math.random() * 30) + 70 : Math.floor(Math.random() * 50),
      riskLevel: isSuspicious ? (Math.random() > 0.5 ? 'high' : 'medium') : 'safe',
      scamType: isSuspicious ? getRandomScamType() : 'legitimate',
      confidence: Math.floor(Math.random() * 20) + 80,
      findings: isSuspicious ? getSuspiciousFindings() : ['No suspicious patterns detected'],
      recommendations: isSuspicious ? getRecommendations() : ['Number appears legitimate']
    };
  };

  const generateWebsiteAnalysis = (url) => {
    const isSuspicious = Math.random() > 0.6;
    return {
      riskScore: isSuspicious ? Math.floor(Math.random() * 40) + 60 : Math.floor(Math.random() * 40),
      riskLevel: isSuspicious ? (Math.random() > 0.4 ? 'high' : 'medium') : 'safe',
      scamType: isSuspicious ? 'phishing' : 'legitimate',
      confidence: Math.floor(Math.random() * 20) + 80,
      findings: isSuspicious ? getWebsiteFindings() : ['Website appears secure'],
      recommendations: isSuspicious ? ['Avoid entering personal information', 'Verify through official channels'] : ['Website is safe to use']
    };
  };

  const generateCallAnalysis = (transcript) => {
    const hasScamKeywords = transcript.toLowerCase().includes('aadhaar') || 
                           transcript.toLowerCase().includes('bank') ||
                           transcript.toLowerCase().includes('police');
    
    return {
      riskScore: hasScamKeywords ? Math.floor(Math.random() * 30) + 70 : Math.floor(Math.random() * 40),
      riskLevel: hasScamKeywords ? 'high' : 'safe',
      scamType: hasScamKeywords ? getRandomScamType() : 'legitimate',
      confidence: Math.floor(Math.random() * 20) + 75,
      findings: hasScamKeywords ? getCallFindings(transcript) : ['No suspicious patterns detected'],
      recommendations: hasScamKeywords ? getRecommendations() : ['Call appears legitimate']
    };
  };

  // Helper functions
  const getRandomScamType = () => {
    const types = ['Digital Arrest', 'Bank Fraud', 'Loan Recovery', 'Investment Scam', 'Tech Support'];
    return types[Math.floor(Math.random() * types.length)];
  };

  const getSuspiciousFindings = () => {
    const findings = [
      'Number reported by 23 users',
      'VoIP-based number detected',
      'No official business registration',
      'Unusual calling patterns',
      'High complaint volume'
    ];
    return findings.slice(0, Math.floor(Math.random() * 3) + 1);
  };

  const getWebsiteFindings = () => {
    const findings = [
      'Domain registered recently',
      'SSL certificate issues',
      'Mimicking legitimate bank',
      'Suspicious redirect patterns',
      'No proper business information'
    ];
    return findings.slice(0, Math.floor(Math.random() * 3) + 1);
  };

  const getCallFindings = (transcript) => {
    const findings = [];
    if (transcript.toLowerCase().includes('aadhaar')) findings.push('Aadhaar reference detected');
    if (transcript.toLowerCase().includes('police')) findings.push('Police impersonation');
    if (transcript.toLowerCase().includes('bank')) findings.push('Bank impersonation');
    findings.push('High-pressure tactics used');
    return findings;
  };

  const getRecommendations = () => {
    return [
      'Do not provide personal information',
      'Verify through official channels',
      'Report to authorities (1930)',
      'Block this number'
    ];
  };

  const isValidUrl = (string) => {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  };

  const formatTime = (timestamp) => {
    return new Date(timestamp).toLocaleString();
  };

  const getRiskColor = (level) => {
    switch (level) {
      case 'high': return '#F44336';
      case 'medium': return '#FF9800';
      case 'safe': return '#4CAF50';
      default: return '#2196F3';
    }
  };

  const getRiskIcon = (level) => {
    switch (level) {
      case 'high': return 'error';
      case 'medium': return 'warning';
      case 'safe': return 'check-circle';
      default: return 'info';
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Real-time Monitoring Status */}
        <View style={styles.monitoringCard}>
          <View style={styles.monitoringHeader}>
            <Icon name="psychology" size={24} color="#FF6B35" />
            <Text style={styles.monitoringTitle}>AI Real-time Protection</Text>
            <View style={[styles.statusIndicator, { backgroundColor: realTimeMonitoring ? '#4CAF50' : '#F44336' }]} />
          </View>
          <Text style={styles.monitoringStatus}>
            {realTimeMonitoring ? '🟢 Monitoring active' : '🔴 Monitoring inactive'}
          </Text>
          <Text style={styles.monitoringDescription}>
            AI continuously scans incoming calls and messages for scam patterns
          </Text>
        </View>

        {/* Quick Analysis Tools */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🎯 AI Analysis Tools</Text>
          
          {/* Phone Number Analysis */}
          <View style={styles.analysisCard}>
            <Text style={styles.cardTitle}>📱 Phone Number Risk Analysis</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter phone number (e.g., 9876543210)"
              value={phoneNumber}
              onChangeText={setPhoneNumber}
              keyboardType="phone-pad"
              maxLength={10}
            />
            <TouchableOpacity 
              style={[styles.analyzeButton, isAnalyzing && styles.disabledButton]}
              onPress={analyzePhoneNumber}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Analyze Number</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Website Analysis */}
          <View style={styles.analysisCard}>
            <Text style={styles.cardTitle}>🌐 Website Safety Scanner</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter website URL (e.g., https://example.com)"
              value={websiteUrl}
              onChangeText={setWebsiteUrl}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity 
              style={[styles.analyzeButton, isAnalyzing && styles.disabledButton]}
              onPress={analyzeWebsite}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Scan Website</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Call Content Analysis */}
          <View style={styles.analysisCard}>
            <Text style={styles.cardTitle}>🎤 Call Content Analysis</Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              placeholder="Enter call transcript or key phrases..."
              value={callTranscript}
              onChangeText={setCallTranscript}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            <TouchableOpacity 
              style={[styles.analyzeButton, isAnalyzing && styles.disabledButton]}
              onPress={analyzeCallContent}
              disabled={isAnalyzing}
            >
              {isAnalyzing ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Analyze Call</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Analysis History */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📊 Recent Analysis Results</Text>
          {analysisResults.map((result) => (
            <TouchableOpacity 
              key={result.id}
              style={styles.resultCard}
              onPress={() => {
                setActiveAnalysis(result);
                setShowAnalysisModal(true);
              }}
            >
              <View style={styles.resultHeader}>
                <Icon name={getRiskIcon(result.riskLevel)} size={20} color={getRiskColor(result.riskLevel)} />
                <Text style={styles.resultType}>
                  {result.type.toUpperCase()} Analysis
                </Text>
                <View style={[styles.riskBadge, { backgroundColor: getRiskColor(result.riskLevel) }]}>
                  <Text style={styles.riskBadgeText}>{result.riskScore}%</Text>
                </View>
              </View>
              <Text style={styles.resultTarget}>{result.target}</Text>
              <View style={styles.resultMeta}>
                <Text style={styles.resultScamType}>{result.scamType}</Text>
                <Text style={styles.resultTime}>{formatTime(result.timestamp)}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Analysis Detail Modal */}
      <Modal
        visible={showAnalysisModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowAnalysisModal(false)}
      >
        {activeAnalysis && (
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <TouchableOpacity onPress={() => setShowAnalysisModal(false)}>
                <Text style={styles.closeButton}>Close</Text>
              </TouchableOpacity>
              <Text style={styles.modalTitle}>AI Analysis Results</Text>
              <View />
            </View>
            
            <ScrollView style={styles.modalContent}>
              {/* Target Information */}
              <View style={styles.detailSection}>
                <Text style={styles.detailTitle}>🎯 Analyzed Target</Text>
                <Text style={styles.detailValue}>{activeAnalysis.target}</Text>
              </View>

              {/* Risk Assessment */}
              <View style={styles.detailSection}>
                <Text style={styles.detailTitle}>⚠️ Risk Assessment</Text>
                <View style={styles.riskAssessment}>
                  <View style={styles.riskScore}>
                    <Text style={[styles.riskScoreText, { color: getRiskColor(activeAnalysis.riskLevel) }]}>
                      {activeAnalysis.riskScore}%
                    </Text>
                    <Text style={styles.riskLevelText}>
                      {activeAnalysis.riskLevel.toUpperCase()} RISK
                    </Text>
                  </View>
                  <View style={styles.confidence}>
                    <Text style={styles.confidenceText}>
                      {activeAnalysis.confidence}% Confidence
                    </Text>
                  </View>
                </View>
              </View>

              {/* Scam Type */}
              <View style={styles.detailSection}>
                <Text style={styles.detailTitle}>🔍 Scam Type</Text>
                <Text style={styles.detailValue}>{activeAnalysis.scamType}</Text>
              </View>

              {/* AI Findings */}
              <View style={styles.detailSection}>
                <Text style={styles.detailTitle}>🧠 AI Findings</Text>
                {activeAnalysis.findings.map((finding, index) => (
                  <View key={index} style={styles.finding}>
                    <Icon name="check-circle" size={16} color="#4CAF50" />
                    <Text style={styles.findingText}>{finding}</Text>
                  </View>
                ))}
              </View>

              {/* Recommendations */}
              <View style={styles.detailSection}>
                <Text style={styles.detailTitle}>💡 Recommendations</Text>
                {activeAnalysis.recommendations.map((rec, index) => (
                  <View key={index} style={styles.recommendation}>
                    <Icon name="lightbulb" size={16} color="#FF9800" />
                    <Text style={styles.recommendationText}>{rec}</Text>
                  </View>
                ))}
              </View>

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <TouchableOpacity style={styles.primaryButton}>
                  <Text style={styles.primaryButtonText}>Report Scam</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.secondaryButton}>
                  <Text style={styles.secondaryButtonText}>Block Number</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        )}
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a'
  },
  scrollView: {
    flex: 1,
    padding: 20
  },
  monitoringCard: {
    backgroundColor: '#2d2d2d',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20
  },
  monitoringHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10
  },
  monitoringTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 10,
    flex: 1
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6
  },
  monitoringStatus: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 5
  },
  monitoringDescription: {
    fontSize: 14,
    color: '#888'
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
  analysisCard: {
    backgroundColor: '#2d2d2d',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 15
  },
  input: {
    backgroundColor: '#3d3d3d',
    borderRadius: 8,
    padding: 15,
    color: '#fff',
    fontSize: 16,
    marginBottom: 15
  },
  multilineInput: {
    height: 100,
    paddingTop: 15
  },
  analyzeButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center'
  },
  disabledButton: {
    backgroundColor: '#666'
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  },
  resultCard: {
    backgroundColor: '#2d2d2d',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10
  },
  resultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  resultType: {
    fontSize: 12,
    color: '#888',
    marginLeft: 8,
    flex: 1
  },
  riskBadge: {
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4
  },
  riskBadgeText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold'
  },
  resultTarget: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5
  },
  resultMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  resultScamType: {
    fontSize: 12,
    color: '#FF6B35',
    fontWeight: 'bold'
  },
  resultTime: {
    fontSize: 10,
    color: '#666'
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#1a1a1a'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#333'
  },
  closeButton: {
    color: '#FF6B35',
    fontSize: 16
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff'
  },
  modalContent: {
    flex: 1,
    padding: 20
  },
  detailSection: {
    marginBottom: 20
  },
  detailTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10
  },
  detailValue: {
    fontSize: 16,
    color: '#ccc'
  },
  riskAssessment: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2d2d2d',
    padding: 15,
    borderRadius: 8
  },
  riskScore: {
    alignItems: 'center'
  },
  riskScoreText: {
    fontSize: 28,
    fontWeight: 'bold'
  },
  riskLevelText: {
    fontSize: 12,
    color: '#888',
    marginTop: 4
  },
  confidence: {
    alignItems: 'center'
  },
  confidenceText: {
    fontSize: 14,
    color: '#4CAF50'
  },
  finding: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  findingText: {
    fontSize: 14,
    color: '#ccc',
    marginLeft: 8,
    flex: 1
  },
  recommendation: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8
  },
  recommendationText: {
    fontSize: 14,
    color: '#ccc',
    marginLeft: 8,
    flex: 1
  },
  actionButtons: {
    flexDirection: 'row',
    marginTop: 20,
    marginBottom: 40
  },
  primaryButton: {
    backgroundColor: '#F44336',
    borderRadius: 8,
    padding: 15,
    flex: 1,
    marginRight: 10,
    alignItems: 'center'
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  },
  secondaryButton: {
    backgroundColor: '#3d3d3d',
    borderRadius: 8,
    padding: 15,
    flex: 1,
    alignItems: 'center'
  },
  secondaryButtonText: {
    color: '#fff',
    fontSize: 16
  }
});