const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');

// Mock financial data models - in production, these would be proper database models
let mockFinancialData = {
  fraudAlerts: [],
  transactions: [],
  settings: {
    realTimeMonitoring: true,
    smsAlerts: true,
    emailAlerts: true,
    transactionLimits: false,
    suspiciousActivityAlerts: true,
    biometricVerification: true,
    autoBlockSuspicious: false
  },
  stats: {
    protectedAmount: 156789012,
    fraudPrevented: 4567890,
    suspiciousTransactions: 23,
    accountsProtected: 156
  }
};

// Get fraud alerts
router.get('/fraud-alerts', auth, async (req, res) => {
  try {
    const alerts = mockFinancialData.fraudAlerts.filter(alert => 
      !alert.resolved && new Date(alert.timestamp) > new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    );
    
    res.json({
      success: true,
      data: alerts
    });
  } catch (error) {
    console.error('Error fetching fraud alerts:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get transaction history
router.get('/transactions', auth, async (req, res) => {
  try {
    const { limit = 50, offset = 0, type, flagged } = req.query;
    
    let transactions = mockFinancialData.transactions;
    
    // Filter by type
    if (type) {
      transactions = transactions.filter(t => t.type === type);
    }
    
    // Filter by flagged status
    if (flagged !== undefined) {
      transactions = transactions.filter(t => t.isFlagged === (flagged === 'true'));
    }
    
    // Sort by timestamp (newest first)
    transactions.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    // Apply pagination
    const paginatedTransactions = transactions.slice(parseInt(offset), parseInt(offset) + parseInt(limit));
    
    res.json({
      success: true,
      data: {
        transactions: paginatedTransactions,
        total: transactions.length,
        hasMore: transactions.length > parseInt(offset) + parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get financial protection settings
router.get('/settings', auth, async (req, res) => {
  try {
    res.json({
      success: true,
      data: mockFinancialData.settings
    });
  } catch (error) {
    console.error('Error fetching financial settings:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update financial protection settings
router.put('/settings', 
  auth,
  [
    body().custom((value) => {
      const allowedFields = [
        'realTimeMonitoring', 'smsAlerts', 'emailAlerts', 
        'transactionLimits', 'suspiciousActivityAlerts', 
        'biometricVerification', 'autoBlockSuspicious'
      ];
      const keys = Object.keys(value);
      const invalidKeys = keys.filter(key => !allowedFields.includes(key));
      if (invalidKeys.length > 0) {
        throw new Error(`Invalid fields: ${invalidKeys.join(', ')}`);
      }
      return true;
    })
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      // Update settings
      Object.keys(req.body).forEach(key => {
        mockFinancialData.settings[key] = req.body[key];
      });

      res.json({
        success: true,
        message: 'Financial protection settings updated successfully',
        data: mockFinancialData.settings
      });
    } catch (error) {
      console.error('Error updating financial settings:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// Get financial statistics
router.get('/stats', auth, async (req, res) => {
  try {
    res.json({
      success: true,
      data: mockFinancialData.stats
    });
  } catch (error) {
    console.error('Error fetching financial stats:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Report suspicious activity
router.post('/report-suspicious',
  auth,
  [
    body('transactionId').isString().withMessage('Transaction ID is required'),
    body('reason').trim().isLength({ min: 1 }).withMessage('Reason is required'),
    body('description').optional().trim(),
    body('amount').optional().isFloat({ min: 0 }).withMessage('Valid amount required'),
    body('merchant').optional().trim()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { transactionId, reason, description, amount, merchant } = req.body;
      
      // Create suspicious activity report
      const report = {
        id: `REPORT_${Date.now()}`,
        userId: req.user.id,
        transactionId,
        reason,
        description,
        amount,
        merchant,
        status: 'PENDING_REVIEW',
        timestamp: new Date().toISOString(),
        severity: amount > 100000 ? 'HIGH' : amount > 10000 ? 'MEDIUM' : 'LOW'
      };

      // Add to fraud alerts
      mockFinancialData.fraudAlerts.push({
        id: report.id,
        type: 'USER_REPORT',
        description: reason,
        amount,
        severity: report.severity,
        timestamp: report.timestamp,
        accountNumber: '****1234',
        resolved: false,
        source: 'USER_REPORT'
      });

      // TODO: Send to financial institutions and authorities
      // TODO: Update threat intelligence database

      res.json({
        success: true,
        message: 'Suspicious activity reported successfully',
        data: report
      });
    } catch (error) {
      console.error('Error reporting suspicious activity:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to report suspicious activity'
      });
    }
  }
);

// Block suspicious account
router.post('/block-account',
  auth,
  [
    body('accountNumber').isLength({ min: 8 }).withMessage('Valid account number required'),
    body('reason').trim().isLength({ min: 1 }).withMessage('Reason is required'),
    body('duration').optional().isIn(['TEMPORARY', 'PERMANENT']).withMessage('Valid duration required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { accountNumber, reason, duration = 'TEMPORARY' } = req.body;
      
      // Create account block record
      const blockRecord = {
        id: `BLOCK_${Date.now()}`,
        userId: req.user.id,
        accountNumber: accountNumber.replace(/.(?=.{4})/g, '*'), // Mask account number
        reason,
        duration,
        status: 'ACTIVE',
        timestamp: new Date().toISOString(),
        expiresAt: duration === 'TEMPORARY' ? 
          new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() : null
      };

      // TODO: Integrate with actual banking APIs to block account
      // TODO: Send notifications to account holders
      // TODO: Update financial institutions

      res.json({
        success: true,
        message: 'Account blocked successfully',
        data: blockRecord
      });
    } catch (error) {
      console.error('Error blocking account:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to block account'
      });
    }
  }
);

// Real-time transaction monitoring
router.post('/monitor-transaction',
  auth,
  [
    body('transactionId').isString().withMessage('Transaction ID is required'),
    body('amount').isFloat({ min: 0 }).withMessage('Valid amount required'),
    body('merchant').optional().trim(),
    body('location').optional().trim(),
    body('transactionType').isIn(['CREDIT', 'DEBIT', 'TRANSFER', 'UPI', 'CARD']).withMessage('Valid transaction type required')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { transactionId, amount, merchant, location, transactionType } = req.body;
      
      // AI-powered fraud detection analysis
      const riskFactors = [];
      let riskScore = 0;

      // Amount-based checks
      if (amount > 100000) {
        riskFactors.push('High-value transaction');
        riskScore += 30;
      } else if (amount > 50000) {
        riskFactors.push('Large transaction amount');
        riskScore += 15;
      }

      // Time-based checks (unusual timing)
      const hour = new Date().getHours();
      if (hour < 6 || hour > 22) {
        riskFactors.push('Unusual transaction time');
        riskScore += 10;
      }

      // Location-based checks
      if (location && location.includes('Unknown')) {
        riskFactors.push('Unverified location');
        riskScore += 20;
      }

      // Merchant risk assessment
      if (merchant && !['Amazon', 'Flipkart', 'Reliance', 'Tata', 'Infosys'].includes(merchant)) {
        riskFactors.push('Unknown merchant');
        riskScore += 10;
      }

      // Transaction pattern analysis
      const recentTransactions = mockFinancialData.transactions.filter(t => 
        new Date(t.timestamp) > new Date(Date.now() - 60 * 60 * 1000) // Last hour
      );
      
      if (recentTransactions.length > 5) {
        riskFactors.push('Rapid transaction pattern');
        riskScore += 25;
      }

      // Determine risk level
      const riskLevel = riskScore >= 50 ? 'HIGH' : 
                       riskScore >= 25 ? 'MEDIUM' : 'LOW';

      const analysis = {
        transactionId,
        riskScore,
        riskLevel,
        riskFactors,
        recommendations: [
          riskScore >= 50 ? 'Transaction blocked - Contact bank immediately' : '',
          riskScore >= 25 ? 'Additional verification required' : '',
          riskScore < 25 ? 'Transaction appears normal' : ''
        ].filter(r => r !== ''),
        confidence: Math.min(95, 60 + (riskScore * 0.8)),
        timestamp: new Date().toISOString()
      };

      // Add to transactions if not already exists
      const existingTransaction = mockFinancialData.transactions.find(t => t.id === transactionId);
      if (!existingTransaction) {
        mockFinancialData.transactions.push({
          id: transactionId,
          type: transactionType.toLowerCase(),
          amount,
          merchant,
          description: `${transactionType} transaction to ${merchant || 'Unknown'}`,
          timestamp: new Date().toISOString(),
          isFlagged: riskLevel !== 'LOW',
          riskLevel,
          location
        });
      }

      // Add to fraud alerts if high risk
      if (riskLevel === 'HIGH') {
        mockFinancialData.fraudAlerts.push({
          id: `ALERT_${Date.now()}`,
          type: 'SUSPICIOUS_TRANSACTION',
          description: `${transactionType} transaction flagged by AI: ${merchant || 'Unknown merchant'}`,
          amount,
          severity: 'HIGH',
          timestamp: new Date().toISOString(),
          accountNumber: '****1234',
          resolved: false,
          source: 'AI_MONITORING'
        });
      }

      res.json({
        success: true,
        data: analysis
      });

    } catch (error) {
      console.error('Error monitoring transaction:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to monitor transaction'
      });
    }
  }
);

// Banking security assessment
router.get('/bank-security-assessment', auth, async (req, res) => {
  try {
    const assessment = {
      overallScore: 78,
      categories: {
        accountSecurity: {
          score: 82,
          status: 'GOOD',
          issues: ['Enable two-factor authentication'],
          recommendations: [
            'Enable biometric login for mobile banking',
            'Set up transaction alerts',
            'Review account permissions regularly'
          ]
        },
        transactionMonitoring: {
          score: 75,
          status: 'GOOD',
          issues: [],
          recommendations: [
            'Enable real-time transaction monitoring',
            'Set up spending limits',
            'Review transaction history monthly'
          ]
        },
        fraudProtection: {
          score: 70,
          status: 'NEEDS_IMPROVEMENT',
          issues: ['No fraud alerts configured'],
          recommendations: [
            'Enable fraud protection features',
            'Set up suspicious activity alerts',
            'Contact bank for fraud protection upgrade'
          ]
        }
      },
      lastAssessment: new Date().toISOString(),
      recommendations: [
        'Enable all security features',
        'Set up emergency contacts',
        'Review and update security settings monthly',
        'Enable biometric authentication',
        'Set up transaction notifications'
      ]
    };

    res.json({
      success: true,
      data: assessment
    });

  } catch (error) {
    console.error('Error in bank security assessment:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to perform security assessment'
    });
  }
});

// Get phishing detection for financial communications
router.post('/check-phishing',
  auth,
  [
    body('messageType').isIn(['SMS', 'EMAIL', 'WHATSAPP', 'CALL']).withMessage('Valid message type required'),
    body('content').trim().isLength({ min: 1 }).withMessage('Content is required'),
    body('sender').optional().trim()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { messageType, content, sender } = req.body;
      
      const phishingIndicators = [];
      let phishingScore = 0;

      // Content analysis for common phishing patterns
      const urgentPhrases = ['urgent', 'immediately', 'final notice', 'verify now', 'expire today'];
      const threatPhrases = ['blocked', 'suspended', 'legal action', 'arrest', 'fine'];
      const requestPhrases = ['password', 'pin', 'cvv', 'otp', 'bank details', 'account number'];

      const lowerContent = content.toLowerCase();

      urgentPhrases.forEach(phrase => {
        if (lowerContent.includes(phrase)) {
          phishingIndicators.push('Urgent/pressuring language');
          phishingScore += 15;
        }
      });

      threatPhrases.forEach(phrase => {
        if (lowerContent.includes(phrase)) {
          phishingIndicators.push('Threatening language');
          phishingScore += 20;
        }
      });

      requestPhrases.forEach(phrase => {
        if (lowerContent.includes(phrase)) {
          phishingIndicators.push('Requests sensitive information');
          phishingScore += 25;
        }
      });

      // URL/suspicious link detection
      const urlPattern = /https?:\/\/[^\s]+/gi;
      const urls = content.match(urlPattern) || [];
      urls.forEach(url => {
        if (!url.includes('bank.com') && !url.includes('payment.com')) {
          phishingIndicators.push('Suspicious link detected');
          phishingScore += 20;
        }
      });

      // Sender analysis
      if (sender && !sender.includes('bank') && !sender.includes('12345')) {
        phishingIndicators.push('Unverified sender');
        phishingScore += 10;
      }

      const riskLevel = phishingScore >= 50 ? 'HIGH' : 
                       phishingScore >= 25 ? 'MEDIUM' : 'LOW';

      const analysis = {
        messageType,
        phishingScore,
        riskLevel,
        phishingIndicators,
        recommendations: [
          phishingScore >= 50 ? 'Do not interact with this message' : '',
          'Contact your bank directly using official channels',
          'Never share sensitive information via message',
          'Verify any urgent requests independently'
        ].filter(r => r !== ''),
        confidence: Math.min(95, 50 + (phishingScore * 0.8)),
        timestamp: new Date().toISOString()
      };

      res.json({
        success: true,
        data: analysis
      });

    } catch (error) {
      console.error('Error checking phishing:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to analyze message for phishing'
      });
    }
  }
);

module.exports = router;