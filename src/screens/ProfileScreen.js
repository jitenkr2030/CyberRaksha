import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Switch,
  StyleSheet,
  Alert,
  SafeAreaView,
  StatusBar,
  ScrollView,
  Image,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import apiService from '../services/apiService';

const ProfileScreen = () => {
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({
    realTimeAlerts: true,
    callAnalysis: true,
    familyProtection: false,
    biometricAuth: true,
    autoBlockScams: false,
    dataSync: true,
    anonymousReporting: true,
    threatIntelligence: true,
  });

  useEffect(() => {
    loadUserProfile();
    loadSettings();
  }, []);

  const loadUserProfile = async () => {
    try {
      const response = await apiService.get('/auth/profile');
      setUser(response.data);
    } catch (error) {
      console.error('Error loading profile:', error);
    }
  };

  const loadSettings = async () => {
    try {
      const response = await apiService.get('/auth/settings');
      setSettings(response.data);
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const updateSetting = async (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    try {
      await apiService.put('/auth/settings', { [key]: value });
    } catch (error) {
      console.error('Error updating setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const logout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.post('/auth/logout');
              Alert.alert('Success', 'Logged out successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to logout');
            }
          },
        },
      ]
    );
  };

  const deleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This action cannot be undone. All your data will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await apiService.delete('/auth/account');
              Alert.alert('Account Deleted', 'Your account has been deleted successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to delete account');
            }
          },
        },
      ]
    );
  };

  const exportData = () => {
    Alert.alert(
      'Export Data',
      'This will export all your personal data and reports.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Export',
          onPress: async () => {
            try {
              const response = await apiService.get('/auth/export');
              Alert.alert('Data Exported', 'Your data has been exported successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to export data');
            }
          },
        },
      ]
    );
  };

  const SettingItem = ({ icon, title, subtitle, value, onValueChange, type = 'switch' }) => (
    <View style={styles.settingItem}>
      <View style={styles.settingIconContainer}>
        <Icon name={icon} size={24} color="#1976d2" />
      </View>
      <View style={styles.settingContent}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      {type === 'switch' ? (
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: '#e0e0e0', true: '#1976d2' }}
          thumbColor={value ? '#fff' : '#f5f5f5'}
        />
      ) : (
        <Icon name="chevron-right" size={24} color="#999" />
      )}
    </View>
  );

  const MenuItem = ({ icon, title, subtitle, onPress, danger = false }) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <View style={styles.menuIconContainer}>
        <Icon name={icon} size={24} color={danger ? '#d32f2f' : '#1976d2'} />
      </View>
      <View style={styles.menuContent}>
        <Text style={[styles.menuTitle, danger && styles.dangerText]}>{title}</Text>
        {subtitle && <Text style={styles.menuSubtitle}>{subtitle}</Text>}
      </View>
      <Icon name="chevron-right" size={24} color="#999" />
    </TouchableOpacity>
  );

  if (!user) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      <ScrollView style={styles.scrollView}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </Text>
            </View>
            <TouchableOpacity style={styles.editAvatarButton}>
              <Icon name="camera-alt" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
          <Text style={styles.userName}>{user.name || 'User'}</Text>
          <Text style={styles.userEmail}>{user.email}</Text>
          <Text style={styles.memberSince}>Member since {new Date(user.createdAt).getFullYear()}</Text>
        </View>

        {/* Protection Stats */}
        <View style={styles.protectionStats}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>47</Text>
            <Text style={styles.statLabel}>Scams Blocked</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>12</Text>
            <Text style={styles.statLabel}>Reports Made</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>98%</Text>
            <Text style={styles.statLabel}>Safety Score</Text>
          </View>
        </View>

        {/* Security Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security & Privacy</Text>
          <View style={styles.card}>
            <SettingItem
              icon="notifications"
              title="Real-time Alerts"
              subtitle="Get instant notifications about threats"
              value={settings.realTimeAlerts}
              onValueChange={(value) => updateSetting('realTimeAlerts', value)}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="phone"
              title="Call Analysis"
              subtitle="AI analysis of incoming calls"
              value={settings.callAnalysis}
              onValueChange={(value) => updateSetting('callAnalysis', value)}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="fingerprint"
              title="Biometric Authentication"
              subtitle="Use fingerprint/face ID for app access"
              value={settings.biometricAuth}
              onValueChange={(value) => updateSetting('biometricAuth', value)}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="security"
              title="Auto-block Scams"
              subtitle="Automatically block verified scam numbers"
              value={settings.autoBlockScams}
              onValueChange={(value) => updateSetting('autoBlockScams', value)}
            />
          </View>
        </View>

        {/* Family Protection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Family Protection</Text>
          <View style={styles.card}>
            <SettingItem
              icon="family-restroom"
              title="Family Protection"
              subtitle="Protect family members from digital threats"
              value={settings.familyProtection}
              onValueChange={(value) => updateSetting('familyProtection', value)}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="cloud-sync"
              title="Data Sync"
              subtitle="Sync protection data across devices"
              value={settings.dataSync}
              onValueChange={(value) => updateSetting('dataSync', value)}
            />
          </View>
        </View>

        {/* Community & Privacy */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Community & Privacy</Text>
          <View style={styles.card}>
            <SettingItem
              icon="anonymous"
              title="Anonymous Reporting"
              subtitle="Submit reports without revealing identity"
              value={settings.anonymousReporting}
              onValueChange={(value) => updateSetting('anonymousReporting', value)}
            />
            <View style={styles.divider} />
            <SettingItem
              icon="psychology"
              title="Threat Intelligence"
              subtitle="Contribute to threat detection improvement"
              value={settings.threatIntelligence}
              onValueChange={(value) => updateSetting('threatIntelligence', value)}
            />
          </View>
        </View>

        {/* Account Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={styles.card}>
            <MenuItem
              icon="edit"
              title="Edit Profile"
              subtitle="Update your personal information"
              onPress={() => Alert.alert('Edit Profile', 'Profile editing feature coming soon')}
            />
            <View style={styles.divider} />
            <MenuItem
              icon="download"
              title="Export Data"
              subtitle="Download all your data"
              onPress={exportData}
            />
            <View style={styles.divider} />
            <MenuItem
              icon="help"
              title="Help & Support"
              subtitle="Get help and contact support"
              onPress={() => Alert.alert('Support', 'Contact support at support@cyberraksha.com')}
            />
            <View style={styles.divider} />
            <MenuItem
              icon="info"
              title="About"
              subtitle="App version and information"
              onPress={() => Alert.alert('About', 'CyberRaksha v1.0.0\nIndia\'s Digital Safety Shield')}
            />
          </View>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Danger Zone</Text>
          <View style={styles.card}>
            <MenuItem
              icon="logout"
              title="Logout"
              subtitle="Sign out of your account"
              onPress={logout}
            />
            <View style={styles.divider} />
            <MenuItem
              icon="delete-forever"
              title="Delete Account"
              subtitle="Permanently delete your account"
              danger
              onPress={deleteAccount}
            />
          </View>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  profileHeader: {
    backgroundColor: '#fff',
    alignItems: 'center',
    padding: 20,
    marginBottom: 12,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1976d2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
  },
  editAvatarButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#1976d2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  userName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1a1a1a',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 14,
    color: '#666',
    marginBottom: 4,
  },
  memberSince: {
    fontSize: 12,
    color: '#999',
  },
  protectionStats: {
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
  statItem: {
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
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginHorizontal: 16,
    marginBottom: 8,
  },
  card: {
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
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  settingIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e3f2fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  menuIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff3e0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingContent: {
    flex: 1,
    marginRight: 12,
  },
  menuContent: {
    flex: 1,
    marginRight: 12,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 12,
    color: '#666',
  },
  menuTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1a1a1a',
    marginBottom: 2,
  },
  menuSubtitle: {
    fontSize: 12,
    color: '#666',
  },
  dangerText: {
    color: '#d32f2f',
  },
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginLeft: 52,
  },
  bottomSpacing: {
    height: 20,
  },
});

export default ProfileScreen;