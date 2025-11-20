// Call Analysis Service - Handles real-time call monitoring and analysis
import CallDetector from 'react-native-call-detection';
import { aiService, scamService } from './apiService';
import { Platform } from 'react-native';
import TTS from 'react-native-tts';
import Sound from 'react-native-sound';

// Configure TTS
TTS.setDefaultLanguage('en-IN');
TTS.setDefaultRate(0.8);

class CallAnalysisService {
  constructor() {
    this.callDetector = null;
    this.isMonitoring = false;
    this.currentCall = null;
    this.callStartTime = null;
    this.callTranscript = '';
    this.analysisResults = [];
    this.listeners = [];
    
    // Configure sound
    Sound.setCategory('Playback');
    this.warningSound = new Sound('warning.mp3', Sound.MAIN_BUNDLE, (error) => {
      if (error) {
        console.log('Failed to load warning sound:', error);
      }
    });
  }

  // Start call monitoring
  async startCallMonitoring() {
    if (this.isMonitoring) {
      console.log('Call monitoring already active');
      return;
    }

    try {
      console.log('🎤 Starting call monitoring...');
      
      // Initialize call detector
      this.callDetector = new CallDetector(
        (event, phoneNumber) => this.handleCallEvent(event, phoneNumber),
        (error) => console.error('Call detector error:', error),
        {
          permissions: {
            readPhoneState: true,
            recordAudio: true,
            notificationPermissions: true
          },
          phoneStateTimeout: 1000
        }
      );

      this.isMonitoring = true;
      console.log('✅ Call monitoring started successfully');
      
      // Notify listeners
      this.notifyListeners('monitoring_started');
      
    } catch (error) {
      console.error('❌ Failed to start call monitoring:', error);
      throw new Error('Failed to start call monitoring: ' + error.message);
    }
  }

  // Stop call monitoring
  stopCallMonitoring() {
    if (this.callDetector) {
      this.callDetector.dispose();
      this.callDetector = null;
    }
    
    this.isMonitoring = false;
    this.currentCall = null;
    this.callTranscript = '';
    console.log('🛑 Call monitoring stopped');
    
    this.notifyListeners('monitoring_stopped');
  }

  // Handle call events
  handleCallEvent(event, phoneNumber) {
    console.log('📞 Call event:', event, 'Phone:', phoneNumber);
    
    switch (event) {
      case 'CallStateIncoming':
        this.handleIncomingCall(phoneNumber);
        break;
      case 'CallStateDisconnected':
        this.handleCallDisconnected();
        break;
      case 'CallStateConnected':
        this.handleCallConnected(phoneNumber);
        break;
      case 'CallStateRinging':
        this.handleCallRinging(phoneNumber);
        break;
      default:
        console.log('Unknown call event:', event);
    }
  }

  // Handle incoming call
  async handleIncomingCall(phoneNumber) {
    console.log('📱 Incoming call from:', phoneNumber);
    
    this.currentCall = {
      phoneNumber: phoneNumber,
      startTime: new Date(),
      status: 'incoming',
      riskScore: 0,
      isScamDetected: false
    };

    // Check phone number risk immediately
    try {
      const riskAnalysis = await scamService.checkPhoneRisk(phoneNumber);
      this.currentCall.riskScore = riskAnalysis.riskScore;
      this.currentCall.riskLevel = riskAnalysis.riskLevel;
      
      if (riskAnalysis.riskScore > 70) {
        // High risk call detected
        this.currentCall.isScamDetected = true;
        await this.triggerScamAlert(riskAnalysis);
      }
    } catch (error) {
      console.error('Failed to check phone risk:', error);
    }

    this.notifyListeners('incoming_call', this.currentCall);
  }

  // Handle call ringing
  async handleCallRinging(phoneNumber) {
    console.log('🔔 Call ringing from:', phoneNumber);
    this.notifyListeners('call_ringing', { phoneNumber });
    
    // Continue analysis while ringing
    if (this.currentCall && this.currentCall.riskScore > 60) {
      await this.speakAlert('Warning! This call may be a scam. Exercise caution.');
    }
  }

  // Handle call connected
  async handleCallConnected(phoneNumber) {
    console.log('🔗 Call connected:', phoneNumber);
    
    if (this.currentCall) {
      this.currentCall.status = 'connected';
      this.callStartTime = Date.now();
      
      // Start real-time analysis
      await this.startRealTimeAnalysis(phoneNumber);
    }
    
    this.notifyListeners('call_connected', this.currentCall);
  }

  // Handle call disconnected
  async handleCallDisconnected() {
    console.log('📴 Call disconnected');
    
    if (this.currentCall) {
      this.currentCall.status = 'disconnected';
      this.currentCall.endTime = new Date();
      this.currentCall.duration = Date.now() - this.callStartTime;
      
      // Perform final analysis
      await this.performFinalAnalysis();
      
      // Generate call report
      const report = await this.generateCallReport();
      
      this.notifyListeners('call_disconnected', report);
    }
    
    this.currentCall = null;
    this.callStartTime = null;
    this.callTranscript = '';
  }

  // Start real-time analysis during call
  async startRealTimeAnalysis(phoneNumber) {
    try {
      // Simulate voice recording and analysis
      // In production, this would use actual voice recognition
      
      const analysisInterval = setInterval(async () => {
        if (!this.currentCall || this.currentCall.status !== 'connected') {
          clearInterval(analysisInterval);
          return;
        }

        // Simulate transcript analysis
        const mockTranscript = this.generateMockTranscript();
        
        try {
          const analysis = await aiService.analyzeCallContent(mockTranscript, phoneNumber);
          
          if (analysis.riskScore > 50 && !this.currentCall.isScamDetected) {
            this.currentCall.isScamDetected = true;
            this.currentCall.riskScore = Math.max(this.currentCall.riskScore, analysis.riskScore);
            await this.triggerScamAlert(analysis);
          }
          
          this.analysisResults.push({
            timestamp: new Date(),
            transcript: mockTranscript,
            analysis: analysis
          });
          
          this.notifyListeners('analysis_update', analysis);
          
        } catch (error) {
          console.error('Real-time analysis error:', error);
        }
        
      }, 10000); // Analyze every 10 seconds
      
    } catch (error) {
      console.error('Failed to start real-time analysis:', error);
    }
  }

  // Perform final analysis after call
  async performFinalAnalysis() {
    if (this.analysisResults.length === 0) {
      return;
    }

    try {
      // Aggregate all analysis results
      const avgRiskScore = this.analysisResults.reduce((sum, result) => 
        sum + result.analysis.riskScore, 0) / this.analysisResults.length;
      
      const maxRiskScore = Math.max(...this.analysisResults.map(result => 
        result.analysis.riskScore));
      
      const finalAnalysis = {
        phoneNumber: this.currentCall.phoneNumber,
        riskScore: Math.max(avgRiskScore, maxRiskScore),
        analysisResults: this.analysisResults,
        transcript: this.analysisResults.map(r => r.transcript).join(' '),
        callDuration: this.currentCall.duration || 0
      };
      
      // Save to backend
      await this.saveCallAnalysis(finalAnalysis);
      
      this.currentCall.finalAnalysis = finalAnalysis;
      
    } catch (error) {
      console.error('Final analysis error:', error);
    }
  }

  // Trigger scam alert
  async triggerScamAlert(analysis) {
    console.log('🚨 Scam alert triggered!');
    
    // Play warning sound
    if (this.warningSound) {
      this.warningSound.play((success) => {
        if (!success) {
          console.log('Failed to play warning sound');
        }
      });
    }
    
    // Speak alert
    await this.speakAlert(
      `Warning! ${analysis.scamType} call detected. Risk score ${analysis.riskScore}%. Exercise extreme caution.`
    );
    
    // Notify listeners
    this.notifyListeners('scam_alert', {
      phoneNumber: this.currentCall.phoneNumber,
      riskScore: analysis.riskScore,
      scamType: analysis.scamType,
      analysis: analysis
    });
    
    // Send notification to backend
    try {
      await scamService.reportScam({
        phoneNumber: this.currentCall.phoneNumber,
        scamType: analysis.scamType,
        confidence: analysis.riskScore,
        callAnalysis: analysis
      });
    } catch (error) {
      console.error('Failed to report scam:', error);
    }
  }

  // Speak text using TTS
  async speakAlert(message) {
    try {
      await TTS.speak(message, {
        iosVoiceId: 'com.apple.ttsbundle.Siri-compact',
        rate: 0.7
      });
    } catch (error) {
      console.error('TTS error:', error);
    }
  }

  // Generate mock transcript for demo
  generateMockTranscript() {
    const transcripts = [
      "Hello, this is officer from cyber crime department. Your Aadhaar card has been involved in illegal activities.",
      "Sir, your bank account is showing suspicious transactions. Please provide your OTP immediately.",
      "Your loan is overdue. If you don't pay within 1 hour, we will send police to your house.",
      "We are calling from CBI. There is a money laundering case against you. Please cooperate.",
      "Hi, this is from your bank. Your account has been frozen due to suspicious activity."
    ];
    
    return transcripts[Math.floor(Math.random() * transcripts.length)];
  }

  // Generate call report
  async generateCallReport() {
    const report = {
      phoneNumber: this.currentCall.phoneNumber,
      startTime: this.currentCall.startTime,
      endTime: this.currentCall.endTime,
      duration: this.currentCall.duration,
      riskScore: this.currentCall.riskScore,
      riskLevel: this.currentCall.riskLevel,
      isScamDetected: this.currentCall.isScamDetected,
      analysisResults: this.analysisResults,
      recommendations: this.generateRecommendations()
    };
    
    return report;
  }

  // Generate recommendations based on call analysis
  generateRecommendations() {
    const recommendations = [];
    
    if (this.currentCall.riskScore > 80) {
      recommendations.push('🔴 CRITICAL: Do not share any personal information');
      recommendations.push('🚨 Report this number immediately (1930)');
      recommendations.push('🛡️ Block this number to prevent future calls');
    } else if (this.currentCall.riskScore > 60) {
      recommendations.push('⚠️ Exercise caution and verify caller identity');
      recommendations.push('📞 Contact the official institution directly');
      recommendations.push('🔍 Ask for official identification details');
    } else if (this.currentCall.riskScore > 30) {
      recommendations.push('💡 Stay alert and avoid sharing sensitive information');
      recommendations.push('📋 Note down the caller details for verification');
    } else {
      recommendations.push('✅ This call appears legitimate');
    }
    
    return recommendations;
  }

  // Save call analysis to backend
  async saveCallAnalysis(analysis) {
    try {
      // This would save to backend in production
      console.log('Saving call analysis:', analysis);
    } catch (error) {
      console.error('Failed to save call analysis:', error);
    }
  }

  // Add event listener
  addListener(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(listener => listener !== callback);
    };
  }

  // Notify all listeners
  notifyListeners(event, data) {
    this.listeners.forEach(listener => {
      try {
        listener(event, data);
      } catch (error) {
        console.error('Listener error:', error);
      }
    });
  }

  // Get current monitoring status
  getMonitoringStatus() {
    return {
      isMonitoring: this.isMonitoring,
      currentCall: this.currentCall,
      hasActiveCall: !!this.currentCall && this.currentCall.status === 'connected'
    };
  }

  // Manual analysis (for testing)
  async analyzeCallTranscript(transcript, phoneNumber) {
    try {
      const analysis = await aiService.analyzeCallContent(transcript, phoneNumber);
      return analysis;
    } catch (error) {
      console.error('Manual analysis error:', error);
      throw error;
    }
  }

  // Emergency stop (panic button)
  async emergencyStop() {
    console.log('🚨 Emergency stop activated');
    
    // Stop monitoring
    this.stopCallMonitoring();
    
    // Clear all data
    this.analysisResults = [];
    this.currentCall = null;
    
    // Notify emergency contacts
    this.notifyListeners('emergency_activated');
    
    // Speak emergency message
    await this.speakAlert('Emergency mode activated. All call monitoring stopped.');
  }
}

// Create singleton instance
const callAnalysisService = new CallAnalysisService();

// Export functions
export const startCallMonitoring = () => callAnalysisService.startCallMonitoring();
export const stopCallMonitoring = () => callAnalysisService.stopCallMonitoring();
export const startCallAnalysis = () => callAnalysisService.startCallMonitoring();
export const getCallAnalysisStatus = () => callAnalysisService.getMonitoringStatus();
export const addCallAnalysisListener = (callback) => callAnalysisService.addListener(callback);
export const emergencyStopCallAnalysis = () => callAnalysisService.emergencyStop();
export const analyzeCallTranscript = (transcript, phoneNumber) => 
  callAnalysisService.analyzeCallTranscript(transcript, phoneNumber);

export default callAnalysisService;