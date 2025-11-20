const { PrismaClient } = require('@prisma/client');
const natural = require('natural');
const Sentiment = require('sentiment');
const sentiment = new Sentiment();
const crypto = require('crypto');
const axios = require('axios');

const prisma = new PrismaClient();

// Initialize AI models and data
let aiModels = {};
let scamKeywords = new Set();
let scamPatterns = [];

// Initialize on startup
async function initializeAI() {
  try {
    console.log('🤖 Initializing AI models...');
    
    // Load scam keywords and patterns from database
    await loadScamPatterns();
    
    // Initialize natural language processing models
    aiModels.classifier = new natural.BayesClassifier();
    aiModels.stemmer = natural.PorterStemmer;
    
    // Train the classifier with known scam patterns
    await trainScamClassifier();
    
    // Load threat intelligence
    await loadThreatIntelligence();
    
    console.log('✅ AI models initialized successfully');
  } catch (error) {
    console.error('❌ Failed to initialize AI:', error);
    throw error;
  }
}

// Load scam patterns from database
async function loadScamPatterns() {
  try {
    const scams = await prisma.scamNumber.findMany({
      where: { isVerified: true },
      take: 1000
    });
    
    scams.forEach(scam => {
      scamKeywords.add(`+91${scam.phoneNumber}`);
      scamKeywords.add(scam.scamType.toLowerCase());
      if (scam.description) {
        const words = scam.description.toLowerCase().split(' ');
        words.forEach(word => scamKeywords.add(word));
      }
    });
    
    console.log(`📚 Loaded ${scamKeywords.size} scam keywords`);
  } catch (error) {
    console.error('Failed to load scam patterns:', error);
  }
}

// Train AI classifier with known patterns
async function trainScamClassifier() {
  try {
    const trainingData = [
      // Digital Arrest Scams
      { text: 'aapka aadhaar block ho gaya', label: 'digital_arrest' },
      { text: 'cyber crime case aapke naam', label: 'digital_arrest' },
      { text: 'police officer calling', label: 'digital_arrest' },
      { text: 'money laundering charges', label: 'digital_arrest' },
      { text: 'cbi officer', label: 'digital_arrest' },
      
      // Loan Recovery Scams
      { text: 'loan overdue payment', label: 'loan_recovery' },
      { text: 'recovery agent calling', label: 'loan_recovery' },
      { text: 'legal notice for loan', label: 'loan_recovery' },
      { text: 'loan default', label: 'loan_recovery' },
      
      // Bank Fraud
      { text: 'bank account blocked', label: 'bank_fraud' },
      { text: 'suspicious transaction', label: 'bank_fraud' },
      { text: 'reset bank password', label: 'bank_fraud' },
      { text: 'verify bank details', label: 'bank_fraud' },
      
      // Safe calls
      { text: 'hello how are you', label: 'safe' },
      { text: 'meeting at 3pm', label: 'safe' },
      { text: 'family checking on you', label: 'safe' },
    ];
    
    trainingData.forEach(data => {
      aiModels.classifier.addDocument(data.text.toLowerCase(), data.label);
    });
    
    aiModels.classifier.train();
    console.log('🧠 AI classifier trained successfully');
  } catch (error) {
    console.error('Failed to train AI classifier:', error);
  }
}

// Load threat intelligence
async function loadThreatIntelligence() {
  try {
    const threats = await prisma.threatIntelligence.findMany({
      where: { isActive: true }
    });
    
    scamPatterns = threats.map(threat => ({
      type: threat.threatType,
      indicators: threat.indicators,
      severity: threat.severity,
      description: threat.description
    }));
    
    console.log(`🛡️ Loaded ${scamPatterns.length} threat patterns`);
  } catch (error) {
    console.error('Failed to load threat intelligence:', error);
  }
}

// Analyze phone number risk
async function analyzePhoneRisk(phoneNumber, userId = null) {
  try {
    console.log(`🔍 Analyzing risk for number: ${phoneNumber}`);
    
    // Check against known scam numbers
    const knownScam = await prisma.scamNumber.findUnique({
      where: { phoneNumber }
    });
    
    if (knownScam) {
      const prediction = await savePrediction('call_risk', {
        phoneNumber,
        type: 'known_scam'
      }, {
        riskScore: knownScam.riskScore,
        scamType: knownScam.scamType,
        description: knownScam.description
      }, knownScam.riskScore / 100);
      
      return {
        riskScore: knownScam.riskScore,
        riskLevel: getRiskLevel(knownScam.riskScore),
        scamType: knownScam.scamType,
        description: knownScam.description,
        isKnownScam: true
      };
    }
    
    // Analyze phone number patterns
    const patternAnalysis = await analyzePhonePattern(phoneNumber);
    
    // Generate overall risk score
    const riskScore = calculateRiskScore(patternAnalysis);
    
    const prediction = await savePrediction('call_risk', {
      phoneNumber,
      userId,
      type: 'ai_analysis'
    }, {
      riskScore,
      patternAnalysis,
      isPatternBased: true
    }, riskScore / 100);
    
    return {
      riskScore,
      riskLevel: getRiskLevel(riskScore),
      analysis: patternAnalysis,
      isPatternBased: true
    };
    
  } catch (error) {
    console.error('Phone risk analysis failed:', error);
    return {
      riskScore: 0,
      riskLevel: 'unknown',
      error: error.message
    };
  }
}

// Analyze phone number patterns
async function analyzePhonePattern(phoneNumber) {
  const analysis = {
    isVoIP: phoneNumber.startsWith('91'),
    hasVoIPPrefix: phoneNumber.startsWith('012') || phoneNumber.startsWith('180'),
    length: phoneNumber.length,
    prefix: phoneNumber.substring(0, 4),
    region: getRegionByPrefix(phoneNumber.substring(0, 4))
  };
  
  // Check for suspicious patterns
  analysis.suspiciousPatterns = [];
  
  if (analysis.length !== 10 && analysis.length !== 11) {
    analysis.suspiciousPatterns.push('invalid_length');
  }
  
  if (analysis.hasVoIPPrefix) {
    analysis.suspiciousPatterns.push('voip_number');
  }
  
  if (['9999', '8888', '7777', '6666', '5555'].includes(analysis.prefix)) {
    analysis.suspiciousPatterns.push('repetitive_digits');
  }
  
  return analysis;
}

// Get region by phone prefix
function getRegionByPrefix(prefix) {
  const regions = {
    '9876': 'Mumbai',
    '9877': 'Delhi',
    '9878': 'Bangalore',
    '9879': 'Chennai',
    '9988': 'Hyderabad'
  };
  
  return regions[prefix] || 'Unknown';
}

// Calculate overall risk score
function calculateRiskScore(analysis) {
  let score = 0;
  
  // Base score
  score = 20;
  
  // Add points for suspicious patterns
  if (analysis.suspiciousPatterns.includes('voip_number')) score += 30;
  if (analysis.suspiciousPatterns.includes('repetitive_digits')) score += 25;
  if (analysis.suspiciousPatterns.includes('invalid_length')) score += 20;
  
  // Ensure score is within bounds
  return Math.min(Math.max(score, 0), 100);
}

// Analyze call content for scam patterns
async function analyzeCallContent(transcript, phoneNumber) {
  try {
    console.log('🎤 Analyzing call content...');
    
    if (!transcript || transcript.trim() === '') {
      return { riskScore: 0, riskLevel: 'safe', findings: [] };
    }
    
    const lowerTranscript = transcript.toLowerCase();
    const sentiment = sentiment.analyze(transcript);
    
    // Check for scam keywords
    const scamKeywordsFound = [];
    const generalScamKeywords = [
      'aadhaar', 'bank account', 'password', 'pin', 'otp', 'kyc',
      'digital arrest', 'police', 'cbi', 'court case', 'money laundering',
      'loan recovery', 'default', 'legal notice', 'suspicious transaction',
      'reset password', 'verify account', 'suspended', 'blocked'
    ];
    
    generalScamKeywords.forEach(keyword => {
      if (lowerTranscript.includes(keyword)) {
        scamKeywordsFound.push(keyword);
      }
    });
    
    // Use AI classifier for more sophisticated analysis
    let aiClassification = null;
    try {
      aiClassification = aiModels.classifier.classify(lowerTranscript);
    } catch (error) {
      console.warn('AI classification failed, using keyword-based analysis');
    }
    
    // Calculate risk score based on findings
    let riskScore = 0;
    const findings = [];
    
    if (aiClassification && aiClassification !== 'safe') {
      riskScore += 40;
      findings.push(`AI detected: ${aiClassification}`);
    }
    
    if (sentiment.negative > sentiment.positive + 1) {
      riskScore += 15;
      findings.push('Negative sentiment detected');
    }
    
    if (scamKeywordsFound.length > 0) {
      riskScore += Math.min(scamKeywordsFound.length * 10, 40);
      findings.push(`Scam keywords: ${scamKeywordsFound.join(', ')}`);
    }
    
    // Check for urgency language
    const urgencyWords = ['immediately', 'urgent', 'emergency', 'deadline', 'within', 'hurry'];
    if (urgencyWords.some(word => lowerTranscript.includes(word))) {
      riskScore += 20;
      findings.push('Urgency language detected');
    }
    
    // Ensure score is within bounds
    riskScore = Math.min(Math.max(riskScore, 0), 100);
    
    const prediction = await savePrediction('call_content', {
      phoneNumber,
      transcript: transcript.substring(0, 500) // Store first 500 chars only
    }, {
      riskScore,
      scamKeywordsFound,
      sentiment: sentiment.score,
      aiClassification,
      findings
    }, riskScore / 100);
    
    return {
      riskScore,
      riskLevel: getRiskLevel(riskScore),
      findings,
      sentiment: sentiment.score,
      classification: aiClassification
    };
    
  } catch (error) {
    console.error('Call content analysis failed:', error);
    return {
      riskScore: 0,
      riskLevel: 'unknown',
      error: error.message
    };
  }
}

// Analyze website safety
async function analyzeWebsiteSafety(url, userId = null) {
  try {
    console.log(`🌐 Analyzing website safety: ${url}`);
    
    // Check against known scam websites
    const domain = new URL(url).hostname;
    const knownScam = await prisma.scamWebsite.findFirst({
      where: { 
        OR: [
          { url: url },
          { domain: domain }
        ]
      }
    });
    
    if (knownScam) {
      const prediction = await savePrediction('website_safety', {
        url,
        domain,
        type: 'known_scam'
      }, {
        riskScore: knownScam.riskScore,
        scamType: knownScam.scamType,
        isPhishing: knownScam.isPhishing
      }, knownScam.riskScore / 100);
      
      return {
        riskScore: knownScam.riskScore,
        riskLevel: getRiskLevel(knownScam.riskScore),
        scamType: knownScam.scamType,
        isPhishing: knownScam.isPhishing,
        isKnownThreat: true
      };
    }
    
    // Analyze website patterns
    const analysis = await analyzeWebsitePatterns(url);
    let riskScore = calculateWebsiteRiskScore(analysis);
    
    const prediction = await savePrediction('website_safety', {
      url,
      domain,
      userId,
      type: 'ai_analysis'
    }, {
      riskScore,
      analysis
    }, riskScore / 100);
    
    return {
      riskScore,
      riskLevel: getRiskLevel(riskScore),
      analysis,
      isPatternBased: true
    };
    
  } catch (error) {
    console.error('Website safety analysis failed:', error);
    return {
      riskScore: 0,
      riskLevel: 'unknown',
      error: error.message
    };
  }
}

// Analyze website patterns
async function analyzeWebsitePatterns(url) {
  try {
    const domain = new URL(url).hostname;
    const analysis = {
      domain,
      protocol: url.split('://')[0],
      hasHTTPS: url.startsWith('https://'),
      subdomainDepth: domain.split('.').length - 2,
      suspiciousTLDs: ['.tk', '.ml', '.ga', '.cf', '.xyz', '.top'],
      hasSuspiciousTLD: false,
      suspiciousPatterns: []
    };
    
    // Check for suspicious TLDs
    analysis.hasSuspiciousTLD = analysis.suspiciousTLDs.some(tld => domain.endsWith(tld));
    if (analysis.hasSuspiciousTLD) {
      analysis.suspiciousPatterns.push('suspicious_tld');
    }
    
    // Check for suspicious patterns
    if (analysis.subdomainDepth > 3) {
      analysis.suspiciousPatterns.push('deep_subdomain');
    }
    
    if (!analysis.hasHTTPS) {
      analysis.suspiciousPatterns.push('no_https');
    }
    
    // Check for numbers in domain
    const numberPattern = /\d{3,}/;
    if (numberPattern.test(domain)) {
      analysis.suspiciousPatterns.push('numbers_in_domain');
    }
    
    return analysis;
  } catch (error) {
    return {
      error: 'Invalid URL format',
      domain: null
    };
  }
}

// Calculate website risk score
function calculateWebsiteRiskScore(analysis) {
  let score = 10; // Base score
  
  if (analysis.suspiciousPatterns) {
    if (analysis.suspiciousPatterns.includes('no_https')) score += 30;
    if (analysis.suspiciousPatterns.includes('suspicious_tld')) score += 25;
    if (analysis.suspiciousPatterns.includes('deep_subdomain')) score += 15;
    if (analysis.suspiciousPatterns.includes('numbers_in_domain')) score += 10;
  }
  
  return Math.min(Math.max(score, 0), 100);
}

// Analyze transaction safety
async function analyzeTransactionSafety(transaction, userId = null) {
  try {
    console.log('💳 Analyzing transaction safety...');
    
    const analysis = {
      amount: transaction.amount,
      toAccount: transaction.toAccount,
      transactionType: transaction.type,
      riskFactors: [],
      riskScore: 0
    };
    
    // Check if destination account is known scam
    const knownScamAccount = await findScamAccount(transaction.toAccount);
    if (knownScamAccount) {
      analysis.riskFactors.push('known_scam_account');
      analysis.riskScore += 80;
    }
    
    // Analyze amount patterns
    if (transaction.amount > 100000) {
      analysis.riskFactors.push('high_amount');
      analysis.riskScore += 20;
    } else if (transaction.amount < 1) {
      analysis.riskFactors.push('suspicious_amount');
      analysis.riskScore += 15;
    }
    
    // Check for time patterns (e.g., unusual hours)
    const hour = new Date().getHours();
    if (hour < 6 || hour > 23) {
      analysis.riskFactors.push('unusual_time');
      analysis.riskScore += 10;
    }
    
    // Analyze frequency patterns (requires user history)
    const recentTransactions = await getRecentTransactionHistory(userId);
    if (recentTransactions.length > 5) {
      analysis.riskFactors.push('high_frequency');
      analysis.riskScore += 15;
    }
    
    const prediction = await savePrediction('transaction_safety', {
      userId,
      toAccount: transaction.toAccount,
      amount: transaction.amount
    }, {
      riskScore: analysis.riskScore,
      riskFactors: analysis.riskFactors,
      recentTransactionCount: recentTransactions.length
    }, analysis.riskScore / 100);
    
    return {
      riskScore: analysis.riskScore,
      riskLevel: getRiskLevel(analysis.riskScore),
      riskFactors: analysis.riskFactors,
      recommendations: generateTransactionRecommendations(analysis)
    };
    
  } catch (error) {
    console.error('Transaction safety analysis failed:', error);
    return {
      riskScore: 0,
      riskLevel: 'unknown',
      error: error.message
    };
  }
}

// Helper functions
function getRiskLevel(score) {
  if (score >= 80) return 'high';
  if (score >= 60) return 'medium';
  if (score >= 30) return 'low';
  return 'safe';
}

async function savePrediction(type, inputData, prediction, confidence) {
  try {
    return await prisma.aIPrediction.create({
      data: {
        predictionType: type,
        inputData,
        prediction,
        confidence,
        modelVersion: '1.0.0'
      }
    });
  } catch (error) {
    console.error('Failed to save AI prediction:', error);
    return null;
  }
}

async function findScamAccount(accountNumber) {
  try {
    return await prisma.financialAlert.findFirst({
      where: {
        account: accountNumber,
        isResolved: false
      }
    });
  } catch (error) {
    return null;
  }
}

async function getRecentTransactionHistory(userId, limit = 10) {
  try {
    if (!userId) return [];
    return await prisma.financialAlert.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit
    });
  } catch (error) {
    return [];
  }
}

function generateTransactionRecommendations(analysis) {
  const recommendations = [];
  
  if (analysis.riskFactors.includes('known_scam_account')) {
    recommendations.push('⚠️ This account has been reported for fraudulent activities');
  }
  
  if (analysis.riskFactors.includes('high_amount')) {
    recommendations.push('💰 Consider additional verification for this large transaction');
  }
  
  if (analysis.riskFactors.includes('unusual_time')) {
    recommendations.push('🕐 Transaction at unusual time - ensure you recognize this activity');
  }
  
  return recommendations;
}

// Export functions
module.exports = {
  initializeAI,
  analyzePhoneRisk,
  analyzeCallContent,
  analyzeWebsiteSafety,
  analyzeTransactionSafety
};