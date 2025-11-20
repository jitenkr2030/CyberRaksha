import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import apiService from '../services/apiService';

const ScamDatabaseScreen = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [scamNumbers, setScamNumbers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recentReports, setRecentReports] = useState([]);
  const [communityStats, setCommunityStats] = useState({
    totalReports: 0,
    verifiedScams: 0,
    usersProtected: 0,
  });

  useEffect(() => {
    loadCommunityStats();
    loadRecentReports();
  }, []);

  const loadCommunityStats = async () => {
    try {
      const response = await apiService.get('/scam/stats');
      setCommunityStats(response.data);
    } catch (error) {
      console.error('Error loading community stats:', error);
    }
  };

  const loadRecentReports = async () => {
    try {
      const response = await apiService.get('/scam/recent');
      setRecentReports(response.data);
    } catch (error) {
      console.error('Error loading recent reports:', error);
    }
  };

  const searchScamNumbers = async () => {
    if (!searchQuery.trim()) {
      Alert.alert('Error', 'Please enter a phone number to search');
      return;
    }

    setLoading(true);
    try {
      const response = await apiService.post('/scam/search', {
        number: searchQuery,
      });
      setScamNumbers(response.data);
    } catch (error) {
      Alert.alert('Error', 'Failed to search scam database');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const reportScamNumber = (number, type) => {
    Alert.alert(
      'Report Scam',
      `Report ${number} as ${type}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          onPress: () => submitReport(number, type),
        },
      ]
    );
  };

  const submitReport = async (number, type) => {
    try {
      await apiService.post('/scam/report', {
        number,
        type,
        description: `${type} scam report`,
      });
      Alert.alert('Success', 'Thank you for your report. It helps protect others!');
      loadRecentReports();
    } catch (error) {
      Alert.alert('Error', 'Failed to submit report. Please try again.');
    }
  };

  const getRiskLevelColor = (risk) => {
    switch (risk) {
      case 'HIGH': return '#d32f2f';
      case 'MEDIUM': return '#f57c00';
      case 'LOW': return '#fbc02d';
      default: return '#757575';
    }
  };

  const renderScamNumber = ({ item }) => (
    <View style={styles.scamCard}>
      <View style={styles.scamHeader}>
        <Text style={styles.phoneNumber}>{item.number}</Text>
        <View style={[styles.riskBadge, { backgroundColor: getRiskLevelColor(item.riskLevel) }]}>
          <Text style={styles.riskText}>{item.riskLevel}</Text>
        </View>
      </View>
      
      <Text style={styles.scamType}>{item.type}</Text>
      <Text style={styles.description}>{item.description}</Text>
      
      <View style={styles.reportStats}>
        <Text style={styles.reportCount}>
          {item.reportsCount} reports • Last seen: {item.lastReported}
        </Text>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.reportButton]}
          onPress={() => reportScamNumber(item.number, item.type)}
        >
          <Icon name="report" size={16} color="#fff" />
          <Text style={styles.actionButtonText}>Report</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.actionButton, styles.blockButton]}
          onPress={() => Alert.alert('Info', 'This feature will block the number')}
        >
          <Icon name="block" size={16} color="#fff" />
          <Text style={styles.actionButtonText}>Block</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderRecentReport = ({ item }) => (
    <View style={styles.recentReportCard}>
      <View style={styles.recentReportHeader}>
        <Text style={styles.recentReportNumber}>{item.number}</Text>
        <Text style={styles.recentReportTime}>{item.timeAgo}</Text>
      </View>
      <Text style={styles.recentReportType}>{item.type}</Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Scam Database</Text>
        <Text style={styles.headerSubtitle}>
          Community-powered protection for millions
        </Text>
      </View>

      {/* Community Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{communityStats.totalReports.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Total Reports</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{communityStats.verifiedScams.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Verified Scams</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{communityStats.usersProtected.toLocaleString()}</Text>
          <Text style={styles.statLabel}>Users Protected</Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Icon name="search" size={20} color="#666" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Enter phone number to check..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            keyboardType="phone-pad"
            returnKeyType="search"
            onSubmitEditing={searchScamNumbers}
          />
        </View>
        <TouchableOpacity
          style={styles.searchButton}
          onPress={searchScamNumbers}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Icon name="search" size={20} color="#fff" />
          )}
        </TouchableOpacity>
      </View>

      {/* Recent Reports */}
      <Text style={styles.sectionTitle}>Recent Community Reports</Text>
      <FlatList
        data={recentReports}
        renderItem={renderRecentReport}
        keyExtractor={(item) => item.id.toString()}
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.recentReportsList}
        contentContainerStyle={styles.recentReportsContent}
      />

      {/* Search Results */}
      <FlatList
        data={scamNumbers}
        renderItem={renderScamNumber}
        keyExtractor={(item) => item.id.toString()}
        style={styles.resultsList}
        contentContainerStyle={styles.resultsContent}
        ListEmptyComponent={
          !loading && (
            <View style={styles.emptyState}>
              <Icon name="security" size={64} color="#ddd" />
              <Text style={styles.emptyStateText}>
                Enter a phone number to check for scam reports
              </Text>
            </View>
          )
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
    marginHorizontal: 16,
    marginVertical: 12,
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
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  searchInputContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 25,
    paddingHorizontal: 16,
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 50,
    fontSize: 16,
  },
  searchButton: {
    width: 50,
    height: 50,
    backgroundColor: '#1976d2',
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  recentReportsList: {
    maxHeight: 80,
    marginBottom: 16,
  },
  recentReportsContent: {
    paddingHorizontal: 16,
  },
  recentReportCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    marginRight: 8,
    width: 200,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  recentReportHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  recentReportNumber: {
    fontWeight: '600',
    color: '#1a1a1a',
  },
  recentReportTime: {
    fontSize: 12,
    color: '#666',
  },
  recentReportType: {
    fontSize: 12,
    color: '#d32f2f',
    fontWeight: '500',
  },
  resultsList: {
    flex: 1,
  },
  resultsContent: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  scamCard: {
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
  scamHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  phoneNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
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
  scamType: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1976d2',
    marginBottom: 4,
  },
  description: {
    fontSize: 13,
    color: '#666',
    lineHeight: 18,
    marginBottom: 8,
  },
  reportStats: {
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 8,
    marginBottom: 12,
  },
  reportCount: {
    fontSize: 11,
    color: '#999',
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
  reportButton: {
    backgroundColor: '#d32f2f',
  },
  blockButton: {
    backgroundColor: '#757575',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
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

export default ScamDatabaseScreen;