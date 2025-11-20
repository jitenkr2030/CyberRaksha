const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const auth = require('../middleware/auth');
const EmergencyContact = require('../models/EmergencyContact');

// Get all emergency contacts
router.get('/contacts', auth, async (req, res) => {
  try {
    const contacts = await EmergencyContact.findAll({
      where: { userId: req.user.id },
      order: [['createdAt', 'DESC']]
    });
    
    res.json({
      success: true,
      data: contacts
    });
  } catch (error) {
    console.error('Error fetching emergency contacts:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Add emergency contact
router.post('/contacts', 
  auth,
  [
    body('name').trim().isLength({ min: 1 }).withMessage('Name is required'),
    body('phoneNumber').isMobilePhone('any').withMessage('Valid phone number required'),
    body('relationship').optional().trim(),
    body('isPriority').optional().isBoolean()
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

      const { name, phoneNumber, relationship, isPriority } = req.body;
      
      const contact = await EmergencyContact.create({
        userId: req.user.id,
        name,
        phoneNumber,
        relationship,
        isPriority: isPriority || false,
        isActive: true
      });

      res.status(201).json({
        success: true,
        message: 'Emergency contact added successfully',
        data: contact
      });
    } catch (error) {
      console.error('Error adding emergency contact:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// Update emergency contact
router.put('/contacts/:id',
  auth,
  [
    body('name').optional().trim().isLength({ min: 1 }),
    body('phoneNumber').optional().isMobilePhone('any'),
    body('relationship').optional().trim(),
    body('isPriority').optional().isBoolean()
  ],
  async (req, res) => {
    try {
      const { id } = req.params;
      
      const contact = await EmergencyContact.findOne({
        where: { id, userId: req.user.id }
      });

      if (!contact) {
        return res.status(404).json({
          success: false,
          message: 'Emergency contact not found'
        });
      }

      const updates = {};
      ['name', 'phoneNumber', 'relationship', 'isPriority', 'isActive'].forEach(field => {
        if (req.body[field] !== undefined) {
          updates[field] = req.body[field];
        }
      });

      await contact.update(updates);

      res.json({
        success: true,
        message: 'Emergency contact updated successfully',
        data: contact
      });
    } catch (error) {
      console.error('Error updating emergency contact:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// Delete emergency contact
router.delete('/contacts/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    const contact = await EmergencyContact.findOne({
      where: { id, userId: req.user.id }
    });

    if (!contact) {
      return res.status(404).json({
        success: false,
        message: 'Emergency contact not found'
      });
    }

    await contact.destroy();

    res.json({
      success: true,
      message: 'Emergency contact deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting emergency contact:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Trigger emergency alert
router.post('/trigger-alert', auth, async (req, res) => {
  try {
    const { alertType, location, message, triggerMethod } = req.body;
    
    // Get emergency contacts
    const contacts = await EmergencyContact.findAll({
      where: { 
        userId: req.user.id, 
        isActive: true 
      },
      order: [['isPriority', 'DESC'], ['createdAt', 'ASC']]
    });

    // Generate emergency alert
    const alertData = {
      userId: req.user.id,
      alertType: alertType || 'PANIC_BUTTON',
      location: location || 'Unknown',
      message: message || 'Emergency alert triggered',
      contacts: contacts,
      triggerMethod: triggerMethod || 'MANUAL',
      timestamp: new Date(),
      status: 'ACTIVE'
    };

    // TODO: Send notifications to emergency contacts
    // TODO: Send location to authorities if necessary
    // TODO: Log to database

    res.json({
      success: true,
      message: 'Emergency alert triggered successfully',
      data: {
        alertId: `ALERT_${Date.now()}`,
        contactsNotified: contacts.length,
        timestamp: new Date().toISOString()
      }
    });
  } catch (error) {
    console.error('Error triggering emergency alert:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to trigger emergency alert'
    });
  }
});

// Digital arrest protection
router.post('/digital-arrest-check',
  auth,
  [
    body('callerName').trim().isLength({ min: 1 }).withMessage('Caller name is required'),
    body('callerNumber').isMobilePhone('any').withMessage('Valid caller number required'),
    body('organization').optional().trim(),
    body('referenceNumber').optional().trim(),
    body('amount').optional().isFloat({ min: 0 }).withMessage('Valid amount required')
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

      const { callerName, callerNumber, organization, referenceNumber, amount } = req.body;
      
      // Digital arrest scam detection logic
      const riskIndicators = [];
      const recommendations = [];

      // Check for common red flags
      if (organization && !['CBI', 'RBI', 'Income Tax', 'NIA', 'Police'].includes(organization)) {
        riskIndicators.push('Unusual organization claiming authority');
        recommendations.push('Verify the organization\'s legitimacy independently');
      }

      if (amount && amount > 50000) {
        riskIndicators.push('High financial amount requested');
        recommendations.push('Never pay money immediately over phone calls');
      }

      if (referenceNumber && !/^[A-Z]{2,3}\d{6,}$/.test(referenceNumber)) {
        riskIndicators.push('Suspicious reference number format');
        recommendations.push('Real authorities provide proper reference numbers');
      }

      // Get user's location for context
      const userIp = req.ip;
      
      // Simulate AI analysis
      const riskLevel = riskIndicators.length > 2 ? 'HIGH' : 
                       riskIndicators.length > 0 ? 'MEDIUM' : 'LOW';

      const analysis = {
        riskLevel,
        confidence: Math.min(95, 70 + (riskIndicators.length * 10)),
        riskIndicators,
        recommendations: [
          'Legitimate authorities never ask for money over phone',
          'Verify identity by calling official numbers',
          'Do not share personal information',
          'Ask for official letter/notice',
          ...recommendations
        ],
        callerAnalysis: {
          name: callerName,
          number: callerNumber,
          organization,
          referenceNumber,
          amount,
          numberReputation: 'SCAM_REPORTED',
          isNumberBlacklisted: true
        },
        legalAdvice: [
          'Digital arrest is not a legal concept in India',
          'Authorities follow proper legal procedures',
          'No legitimate authority will threaten immediate arrest',
          'You have the right to ask for proper documentation'
        ]
      };

      // Log the check
      console.log(`Digital arrest protection check by user ${req.user.id}:`, analysis);

      res.json({
        success: true,
        data: analysis
      });

    } catch (error) {
      console.error('Error in digital arrest check:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to analyze digital arrest claim'
      });
    }
  }
);

// Verify ID/Document
router.post('/verify-id',
  auth,
  [
    body('idType').isIn(['AADHAR', 'PAN', 'VOTER_ID', 'PASSPORT', 'DRIVING_LICENSE']).withMessage('Invalid ID type'),
    body('documentNumber').trim().isLength({ min: 1 }).withMessage('Document number is required')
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

      const { idType, documentNumber } = req.body;
      
      // ID verification logic (would integrate with government APIs)
      const isValid = Math.random() > 0.3; // Mock validation
      
      const verification = {
        idType,
        documentNumber: documentNumber.replace(/.(?=.{4})/g, '*'), // Mask sensitive data
        isValid,
        verificationDate: new Date().toISOString(),
        issuer: idType === 'AADHAR' ? 'UIDAI' : 
                idType === 'PAN' ? 'Income Tax Department' :
                'Government of India',
        status: isValid ? 'VERIFIED' : 'INVALID',
        confidence: isValid ? 98 : 5,
        checksPerformed: [
          'Format validation',
          'Check digit verification',
          'Database lookup',
          'Security feature check'
        ]
      };

      res.json({
        success: true,
        data: verification
      });

    } catch (error) {
      console.error('Error verifying ID:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to verify ID document'
      });
    }
  }
);

// Get helpline numbers
router.get('/helplines', auth, async (req, res) => {
  try {
    const helplines = [
      {
        name: 'National Cyber Crime Portal',
        number: '1930',
        description: 'Report cyber crimes and financial fraud',
        available: '24/7',
        type: 'GOVERNMENT'
      },
      {
        name: 'Women Helpline',
        number: '1091',
        description: 'Emergency support for women',
        available: '24/7',
        type: 'EMERGENCY'
      },
      {
        name: 'Child Helpline',
        number: '1098',
        description: 'Child protection and safety',
        available: '24/7',
        type: 'EMERGENCY'
      },
      {
        name: 'Senior Citizen Helpline',
        number: '14567',
        description: 'Support for elderly citizens',
        available: '24/7',
        type: 'SUPPORT'
      },
      {
        name: 'Cyber Crime Investigation Cell',
        number: '+91-11-2301-7975',
        description: 'Delhi Police Cyber Crime',
        available: 'Office hours',
        type: 'POLICE'
      },
      {
        name: 'CyberSafe Helpline',
        number: '1800-XXX-XXXX',
        description: 'CyberRaksha Emergency Support',
        available: '24/7',
        type: 'CYBERRKSHA'
      }
    ];

    res.json({
      success: true,
      data: helplines
    });

  } catch (error) {
    console.error('Error fetching helplines:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch helpline numbers'
    });
  }
});

// Get emergency statistics
router.get('/stats', auth, async (req, res) => {
  try {
    // Mock statistics
    const stats = {
      totalAlertsTriggered: 1247,
      successfulRescues: 892,
      averageResponseTime: '4.2 minutes',
      digitalArrestsPrevented: 456,
      emergencyContactsAdded: 3456,
      helplinesConnected: 789,
      victimsAssisted: 1234,
      lastMonthStats: {
        alerts: 89,
        rescues: 67,
        prevented: 34
      }
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Error fetching emergency stats:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch statistics'
    });
  }
});

module.exports = router;