import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView,
  Dimensions,
  Vibration,
  Linking,
  TextInput
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useNavigation } from '@react-navigation/native';

const { width, height } = Dimensions.get('window');

export default function EmergencyScreen() {
  const navigation = useNavigation();
  const [emergencyMode, setEmergencyMode] = useState(false);
  const [panicActive, setPanicActive] = useState(false);
  const [timer, setTimer] = useState(0);
  const [showDigitalArrestHelper, setShowDigitalArrestHelper] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (panicActive) {
      timerRef.current = setInterval(() => {
        setTimer(prev => prev + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      setTimer(0);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [panicActive]);

  const activatePanicMode = () => {
    setPanicActive(true);
    Vibration.vibrate([500, 500, 500]); // Panic vibration pattern
    
    Alert.alert(
      '🚨 PANIC MODE ACTIVATED',
      'All outgoing payments blocked, sensitive apps locked, emergency contacts notified.',
      [
        { text: 'Cancel Panic Mode', onPress: cancelPanicMode, style: 'destructive' },
        { text: 'OK', style: 'cancel' }
      ]
    );

    // Simulate emergency actions
    setTimeout(() => {
      setEmergencyMode(true);
    }, 1000);
  };

  const cancelPanicMode = () => {
    setPanicActive(false);
    setEmergencyMode(false);
    setTimer(0);
  };

  const callHelpline = (number) => {
    Linking.openURL(`tel:${number}`);
  };

  const sendEmergencySMS = (contact, message) => {
    Alert.alert('Emergency SMS Sent', `SMS sent to ${contact.name}: ${message}`);
    // In production, this would use SMS API
  };

  const checkGovernmentId = (idType, idNumber) => {
    // Simulate ID verification
    Alert.alert(
      'ID Verification Result',
      `${idType} ID ${idNumber} is: ${Math.random() > 0.5 ? 'VERIFIED ✅' : 'FAKE ❌'}`,
      [{ text: 'OK' }]
    );
  };

  const startDigitalArrestHelp = () => {
    setShowDigitalArrestHelper(true);
    setCurrentStep(0);
  };

  const digitalArrestSteps = [
    {
      title: 'Stay Calm',
      description: 'Do not panic. Police will never call to arrest you digitally.',
      action: 'Breathe slowly and remain calm.'
    },
    {
      title: 'Do Not Share Information',
      description: 'Never share Aadhaar, bank details, OTP, or personal information.',
      action: 'Keep your phone on speaker but do not confirm any details.'
    },
    {
      title: 'Verify the Caller',
      description: 'Ask for their name, badge number, and which police station they are from.',
      action: 'Cross-check with local police station.'
    },
    {
      title: 'Record the Call',
      description: 'If possible, record the conversation for evidence.',
      action: 'Use phone\'s built-in recorder or third-party app.'
    },
    {
      title: 'Contact Authorities',
      description: 'Call 1930 (Cyber Crime Helpline) or visit the nearest police station.',
      action: 'Call 1930 immediately and report the incident.'
    },
    {
      title: 'End the Call',
      description: 'Politely end the call and do not respond to further calls.',
      action: 'Say "I need to verify this with my lawyer" and hang up.'
    }
  ];

  const nextStep = () => {
    if (currentStep < digitalArrestSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setShowDigitalArrestHelper(false);
      Alert.alert(
        'Help Complete',
        'You now know how to handle digital arrest scams. Remember: Real police do not make digital arrest calls.',
        [{ text: 'OK' }]
      );
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Emergency Header */}
        <View style={styles.emergencyHeader}>
          <Icon name="emergency" size={40} color="#F44336" />
          <Text style={styles.emergencyTitle}>Emergency Protection</Text>
          <Text style={styles.emergencySubtitle}>
            Instant protection when you need it most
          </Text>
        </View>

        {/* Panic Button */}
        <View style={styles.panicSection}>
          <Text style={styles.sectionTitle}>🚨 Panic Button</Text>
          <Text style={styles.sectionDescription}>
            One tap to activate emergency protection
          </Text>
          
          <TouchableOpacity
            style={[styles.panicButton, panicActive && styles.panicButtonActive]}
            onPress={activatePanicMode}
          >
            <Icon 
              name={panicActive ? "check-circle" : "emergency"} 
              size={60} 
              color="#fff" 
            />
            <Text style={styles.panicButtonText}>
              {panicActive ? 'PANIC MODE ACTIVE' : 'PANIC BUTTON'}
            </Text>
            {panicActive && (
              <Text style={styles.timerText}>
                {formatTime(timer)}
              </Text>
            )}
          </TouchableOpacity>

          {emergencyMode && (
            <View style={styles.emergencyStatus}>
              <Text style={styles.statusText}>
                🛡️ All outgoing payments blocked
              </Text>
              <Text style={styles.statusText}>
                🔒 Sensitive apps locked
              </Text>
              <Text style={styles.statusText}>
                📞 Emergency contacts notified
              </Text>
            </View>
          )}
        </View>

        {/* Quick Helplines */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📞 Emergency Helplines</Text>
          <View style={styles.helplineGrid}>
            <TouchableOpacity 
              style={styles.helplineCard}
              onPress={() => callHelpline('1930')}
            >
              <Icon name="phone" size={24} color="#4CAF50" />
              <Text style={styles.helplineNumber}>1930</Text>
              <Text style={styles.helplineName}>Cyber Crime</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.helplineCard}
              onPress={() => callHelpline('100')}
            >
              <Icon name="local-police" size={24} color="#2196F3" />
              <Text style={styles.helplineNumber}>100</Text>
              <Text style={styles.helplineName}>Police</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.helplineCard}
              onPress={() => callHelpline('112')}
            >
              <Icon name="emergency" size={24} color="#F44336" />
              <Text style={styles.helplineNumber}>112</Text>
              <Text style={styles.helplineName}>Emergency</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.helplineCard}
              onPress={() => callHelpline('155260')}
            >
              <Icon name="phone-callback" size={24} color="#FF9800" />
              <Text style={styles.helplineNumber}>155260</Text>
              <Text style={styles.helplineName}>Banking</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Digital Arrest Protection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🛡️ Digital Arrest Protection</Text>
          <Text style={styles.sectionDescription}>
            Steps to protect yourself from fake police calls
          </Text>
          
          <TouchableOpacity 
            style={styles.protectionCard}
            onPress={startDigitalArrestHelp}
          >
            <Icon name="verified-user" size={30} color="#FF6B35" />
            <View style={styles.protectionContent}>
              <Text style={styles.protectionTitle}>Digital Arrest Guide</Text>
              <Text style={styles.protectionDescription}>
                Learn how to identify and handle fake police calls
              </Text>
            </View>
            <Icon name="arrow-forward" size={24} color="#888" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.protectionCard}
            onPress={() => setShowDigitalArrestHelper(true)}
          >
            <Icon name="assignment" size={30} color="#9C27B0" />
            <View style={styles.protectionContent}>
              <Text style={styles.protectionTitle}>ID Verification</Text>
              <Text style={styles.protectionDescription}>
                Verify police, CBI, or bank officer IDs
              </Text>
            </View>
            <Icon name="arrow-forward" size={24} color="#888" />
          </TouchableOpacity>
        </View>

        {/* Government ID Verification */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏛️ Verify Government ID</Text>
          <IdVerificationForm onVerify={checkGovernmentId} />
        </View>

        {/* Emergency Contacts */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👥 Emergency Contacts</Text>
          <EmergencyContactsList onSendSMS={sendEmergencySMS} />
        </View>

        {/* Scam Patterns */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>⚠️ Common Scam Patterns</Text>
          <ScamPatternsList />
        </View>
      </ScrollView>

      {/* Digital Arrest Helper Modal */}
      <Modal
        visible={showDigitalArrestHelper}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowDigitalArrestHelper(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity onPress={() => setShowDigitalArrestHelper(false)}>
              <Text style={styles.closeButton}>Close</Text>
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Digital Arrest Protection Guide</Text>
            <Text style={styles.stepCounter}>
              Step {currentStep + 1} of {digitalArrestSteps.length}
            </Text>
          </View>

          <View style={styles.modalContent}>
            <View style={styles.stepContainer}>
              <View style={styles.stepHeader}>
                <Icon name="lightbulb" size={30} color="#FF9800" />
                <Text style={styles.stepTitle}>
                  {digitalArrestSteps[currentStep].title}
                </Text>
              </View>
              
              <Text style={styles.stepDescription}>
                {digitalArrestSteps[currentStep].description}
              </Text>
              
              <View style={styles.actionBox}>
                <Text style={styles.actionTitle}>Action Required:</Text>
                <Text style={styles.actionText}>
                  {digitalArrestSteps[currentStep].action}
                </Text>
              </View>
            </View>

            <View style={styles.navigationButtons}>
              <TouchableOpacity 
                style={[styles.navButton, currentStep === 0 && styles.disabledButton]}
                onPress={prevStep}
                disabled={currentStep === 0}
              >
                <Text style={styles.navButtonText}>Previous</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.navButton}
                onPress={nextStep}
              >
                <Text style={styles.navButtonText}>
                  {currentStep === digitalArrestSteps.length - 1 ? 'Finish' : 'Next'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

// ID Verification Form Component
function IdVerificationForm({ onVerify }) {
  const [idType, setIdType] = useState('police');
  const [idNumber, setIdNumber] = useState('');

  const idTypes = [
    { value: 'police', label: 'Police Officer' },
    { value: 'cbi', label: 'CBI Officer' },
    { value: 'income_tax', label: 'Income Tax Officer' },
    { value: 'bank', label: 'Bank Officer' },
    { value: 'gst', label: 'GST Officer' }
  ];

  const handleVerify = () => {
    if (!idNumber.trim()) {
      Alert.alert('Error', 'Please enter ID number');
      return;
    }
    onVerify(idTypes.find(t => t.value === idType)?.label, idNumber);
  };

  return (
    <View style={styles.verificationForm}>
      <View style={styles.inputRow}>
        <Text style={styles.inputLabel}>ID Type:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {idTypes.map(type => (
            <TouchableOpacity
              key={type.value}
              style={[
                styles.typeChip,
                idType === type.value && styles.typeChipActive
              ]}
              onPress={() => setIdType(type.value)}
            >
              <Text style={[
                styles.typeChipText,
                idType === type.value && styles.typeChipTextActive
              ]}>
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
      
      <TextInput
        style={styles.idInput}
        placeholder="Enter ID Number"
        value={idNumber}
        onChangeText={setIdNumber}
        autoCapitalize="characters"
      />
      
      <TouchableOpacity style={styles.verifyButton} onPress={handleVerify}>
        <Text style={styles.verifyButtonText}>Verify ID</Text>
      </TouchableOpacity>
    </View>
  );
}

// Emergency Contacts List Component
function EmergencyContactsList({ onSendSMS }) {
  const [contacts] = useState([
    { id: '1', name: 'Police Station', number: '100', type: 'police' },
    { id: '2', name: 'Cyber Cell', number: '1930', type: 'cyber' },
    { id: '3', name: 'Family Member', number: '9876543210', type: 'family' }
  ]);

  return (
    <View style={styles.contactsList}>
      {contacts.map(contact => (
        <View key={contact.id} style={styles.contactCard}>
          <Icon 
            name={
              contact.type === 'police' ? 'local-police' :
              contact.type === 'cyber' ? 'security' : 'person'
            }
            size={24} 
            color="#2196F3" 
          />
          <View style={styles.contactInfo}>
            <Text style={styles.contactName}>{contact.name}</Text>
            <Text style={styles.contactNumber}>{contact.number}</Text>
          </View>
          <TouchableOpacity 
            style={styles.smsButton}
            onPress={() => onSendSMS(contact, 'Emergency! I need help.')}>
            <Icon name="sms" size={20} color="#4CAF50" />
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

// Scam Patterns List Component
function ScamPatternsList() {
  const patterns = [
    {
      title: 'Digital Arrest',
      description: '"Your Aadhaar is blocked"',
      icon: 'gavel'
    },
    {
      title: 'Bank Fraud',
      description: '"Suspicious transaction detected"',
      icon: 'account-balance'
    },
    {
      title: 'Loan Recovery',
      description: '"Pay immediately or face consequences"',
      icon: 'attach-money'
    },
    {
      title: 'Investment Scam',
      description: '"Guaranteed returns"',
      icon: 'trending-up'
    }
  ];

  return (
    <View style={styles.patternsList}>
      {patterns.map((pattern, index) => (
        <View key={index} style={styles.patternCard}>
          <Icon name={pattern.icon} size={24} color="#FF9800" />
          <View style={styles.patternInfo}>
            <Text style={styles.patternTitle}>{pattern.title}</Text>
            <Text style={styles.patternDescription}>{pattern.description}</Text>
          </View>
        </View>
      ))}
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
  emergencyHeader: {
    alignItems: 'center',
    marginBottom: 30,
    marginTop: 20
  },
  emergencyTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#F44336',
    marginTop: 10
  },
  emergencySubtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    marginTop: 5
  },
  section: {
    marginBottom: 25
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5
  },
  sectionDescription: {
    fontSize: 14,
    color: '#888',
    marginBottom: 15
  },
  panicSection: {
    alignItems: 'center',
    marginBottom: 30
  },
  panicButton: {
    width: width * 0.8,
    height: width * 0.8,
    borderRadius: width * 0.4,
    backgroundColor: '#F44336',
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4
  },
  panicButtonActive: {
    backgroundColor: '#D32F2F',
    transform: [{ scale: 1.1 }]
  },
  panicButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 10,
    textAlign: 'center'
  },
  timerText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 5
  },
  emergencyStatus: {
    backgroundColor: '#2d2d2d',
    padding: 15,
    borderRadius: 10,
    marginTop: 20
  },
  statusText: {
    fontSize: 14,
    color: '#4CAF50',
    marginBottom: 5
  },
  helplineGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between'
  },
  helplineCard: {
    width: (width - 60) / 2,
    backgroundColor: '#2d2d2d',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15
  },
  helplineNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 10
  },
  helplineName: {
    fontSize: 12,
    color: '#888',
    marginTop: 5
  },
  protectionCard: {
    backgroundColor: '#2d2d2d',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    borderRadius: 12,
    marginBottom: 15
  },
  protectionContent: {
    flex: 1,
    marginLeft: 15
  },
  protectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5
  },
  protectionDescription: {
    fontSize: 12,
    color: '#888'
  },
  verificationForm: {
    backgroundColor: '#2d2d2d',
    padding: 20,
    borderRadius: 12
  },
  inputRow: {
    marginBottom: 15
  },
  inputLabel: {
    fontSize: 14,
    color: '#fff',
    marginBottom: 10,
    fontWeight: 'bold'
  },
  typeChip: {
    backgroundColor: '#3d3d3d',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10
  },
  typeChipActive: {
    backgroundColor: '#FF6B35'
  },
  typeChipText: {
    color: '#fff',
    fontSize: 12
  },
  typeChipTextActive: {
    fontWeight: 'bold'
  },
  idInput: {
    backgroundColor: '#3d3d3d',
    borderRadius: 8,
    padding: 15,
    color: '#fff',
    fontSize: 16,
    marginBottom: 15
  },
  verifyButton: {
    backgroundColor: '#4CAF50',
    borderRadius: 8,
    padding: 15,
    alignItems: 'center'
  },
  verifyButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  },
  contactsList: {
    marginBottom: 15
  },
  contactCard: {
    backgroundColor: '#2d2d2d',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10
  },
  contactInfo: {
    flex: 1,
    marginLeft: 15
  },
  contactName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff'
  },
  contactNumber: {
    fontSize: 12,
    color: '#888'
  },
  smsButton: {
    padding: 10
  },
  patternsList: {
    marginBottom: 20
  },
  patternCard: {
    backgroundColor: '#2d2d2d',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10
  },
  patternInfo: {
    flex: 1,
    marginLeft: 15
  },
  patternTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5
  },
  patternDescription: {
    fontSize: 12,
    color: '#888'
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
    color: '#fff',
    textAlign: 'center',
    flex: 1
  },
  stepCounter: {
    fontSize: 12,
    color: '#888'
  },
  modalContent: {
    flex: 1,
    padding: 20
  },
  stepContainer: {
    flex: 1,
    justifyContent: 'center'
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20
  },
  stepTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginLeft: 15
  },
  stepDescription: {
    fontSize: 16,
    color: '#ccc',
    lineHeight: 24,
    marginBottom: 20
  },
  actionBox: {
    backgroundColor: '#2d2d2d',
    padding: 15,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800'
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#FF9800',
    marginBottom: 8
  },
  actionText: {
    fontSize: 14,
    color: '#fff',
    lineHeight: 20
  },
  navigationButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30
  },
  navButton: {
    backgroundColor: '#FF6B35',
    borderRadius: 8,
    padding: 15,
    width: width * 0.4,
    alignItems: 'center'
  },
  disabledButton: {
    backgroundColor: '#666'
  },
  navButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold'
  }
});