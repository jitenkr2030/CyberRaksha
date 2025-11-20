import React, { useEffect, useState } from 'react';
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Platform,
  AppState,
  Text,
  View
} from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import Icon from 'react-native-vector-icons/MaterialIcons';

// Import screens
import HomeScreen from './src/screens/HomeScreen';
import ScamDatabaseScreen from './src/screens/ScamDatabaseScreen';
import AIAnalysisScreen from './src/screens/AIAnalysisScreen';
import EmergencyScreen from './src/screens/EmergencyScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import CallAnalysisScreen from './src/screens/CallAnalysisScreen';
import WebsiteScannerScreen from './src/screens/WebsiteScannerScreen';
import FinancialProtectionScreen from './src/screens/FinancialProtectionScreen';
import DeviceSecurityScreen from './src/screens/DeviceSecurityScreen';

// Import services
import { initializeApp } from './src/services/appService';
import { startBackgroundMonitoring } from './src/services/backgroundService';
import { requestPermissions } from './src/services/permissionsService';
import { connectWebSocket } from './src/services/websocketService';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// Main tab navigator
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;

          switch (route.name) {
            case 'Home':
              iconName = focused ? 'home' : 'home';
              break;
            case 'Scam DB':
              iconName = focused ? 'verified-user' : 'verified-user';
              break;
            case 'AI Analysis':
              iconName = focused ? 'psychology' : 'psychology';
              break;
            case 'Emergency':
              iconName = focused ? 'emergency' : 'emergency';
              break;
            case 'Profile':
              iconName = focused ? 'person' : 'person';
              break;
            default:
              iconName = 'help';
          }

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#FF6B35',
        tabBarInactiveTintColor: 'gray',
        tabBarStyle: styles.tabBar,
        headerStyle: styles.header,
        headerTintColor: '#fff',
        headerTitleStyle: styles.headerTitle
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen}
        options={{
          title: 'CyberRaksha',
          headerShown: false
        }}
      />
      <Tab.Screen 
        name="Scam DB" 
        component={ScamDatabaseScreen}
        options={{
          title: 'Scam Database'
        }}
      />
      <Tab.Screen 
        name="AI Analysis" 
        component={AIAnalysisScreen}
        options={{
          title: 'AI Protection'
        }}
      />
      <Tab.Screen 
        name="Emergency" 
        component={EmergencyScreen}
        options={{
          title: 'Emergency',
          tabBarBadge: null
        }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{
          title: 'Profile'
        }}
      />
    </Tab.Navigator>
  );
}

// Main stack navigator
function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: styles.header,
        headerTintColor: '#fff',
        headerTitleStyle: styles.headerTitle
      }}
    >
      <Stack.Screen 
        name="MainTabs" 
        component={MainTabs}
        options={{ headerShown: false }}
      />
      <Stack.Screen 
        name="CallAnalysis" 
        component={CallAnalysisScreen}
        options={{
          title: 'Call Analysis',
          headerBackTitleVisible: false
        }}
      />
      <Stack.Screen 
        name="WebsiteScanner" 
        component={WebsiteScannerScreen}
        options={{
          title: 'Website Scanner',
          headerBackTitleVisible: false
        }}
      />
      <Stack.Screen 
        name="FinancialProtection" 
        component={FinancialProtectionScreen}
        options={{
          title: 'Financial Protection',
          headerBackTitleVisible: false
        }}
      />
      <Stack.Screen 
        name="DeviceSecurity" 
        component={DeviceSecurityScreen}
        options={{
          title: 'Device Security',
          headerBackTitleVisible: false
        }}
      />
    </Stack.Navigator>
  );
}

// Main App component
export default function App() {
  const [isInitialized, setIsInitialized] = useState(false);
  const [appState, setAppState] = useState(AppState.currentState);
  const [emergencyActive, setEmergencyActive] = useState(false);

  useEffect(() => {
    initializeApplication();
    
    // App state change listeners
    const appStateSubscription = AppState.addEventListener('change', nextAppState => {
      setAppState(nextAppState);
      
      if (nextAppState === 'active') {
        console.log('App became active');
        // Resume background monitoring
        startBackgroundMonitoring();
      } else if (nextAppState === 'background') {
        console.log('App went to background');
        // Continue background monitoring
        startBackgroundMonitoring();
      }
    });

    return () => {
      appStateSubscription?.remove();
    };
  }, []);

  const initializeApplication = async () => {
    try {
      console.log('🚀 Initializing CyberRaksha App...');
      
      // Request necessary permissions
      await requestPermissions();
      
      // Initialize app services
      await initializeApp();
      
      // Start background monitoring services
      await startBackgroundMonitoring();
      
      // Connect to WebSocket for real-time updates
      connectWebSocket();
      
      setIsInitialized(true);
      console.log('✅ App initialized successfully');
      
    } catch (error) {
      console.error('❌ Failed to initialize app:', error);
      // Still allow app to load, but log the error
      setIsInitialized(true);
    }
  };

  if (!isInitialized) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar 
          barStyle="light-content" 
          backgroundColor="#1a1a1a" 
        />
        <LoadingScreen />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar 
        barStyle="light-content" 
        backgroundColor="#1a1a1a" 
      />
      <NavigationContainer>
        <AppNavigator />
      </NavigationContainer>
    </SafeAreaView>
  );
}

// Loading screen component
function LoadingScreen() {
  return (
    <SafeAreaView style={styles.loadingContainer}>
      <Icon name="security" size={80} color="#FF6B35" />
      <Text style={styles.loadingText}>CyberRaksha</Text>
      <Text style={styles.loadingSubtext}>India's Digital Safety Shield</Text>
      <View style={styles.loadingDots}>
        <LoadingDot />
        <LoadingDot delay={200} />
        <LoadingDot delay={400} />
      </View>
    </SafeAreaView>
  );
}

// Loading dot animation
function LoadingDot({ delay = 0 }) {
  const [opacity, setOpacity] = useState(0.3);
  
  useEffect(() => {
    const timer = setTimeout(() => {
      setOpacity(1);
    }, delay);
    
    const interval = setInterval(() => {
      setOpacity(prev => prev === 1 ? 0.3 : 1);
    }, 1500 + delay);
    
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [delay]);
  
  return (
    <View 
      style={[
        styles.loadingDot,
        { opacity }
      ]} 
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a'
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1a1a1a'
  },
  loadingText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FF6B35',
    marginTop: 20,
    marginBottom: 10
  },
  loadingSubtext: {
    fontSize: 16,
    color: '#888',
    marginBottom: 40,
    textAlign: 'center'
  },
  loadingDots: {
    flexDirection: 'row',
    alignItems: 'center'
  },
  loadingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF6B35',
    marginHorizontal: 4
  },
  tabBar: {
    backgroundColor: '#2d2d2d',
    borderTopColor: '#444',
    borderTopWidth: 1,
    height: 60,
    paddingBottom: 8,
    paddingTop: 8
  },
  header: {
    backgroundColor: '#1a1a1a',
    elevation: 0,
    shadowOpacity: 0
  },
  headerTitle: {
    fontWeight: 'bold',
    fontSize: 18
  }
});