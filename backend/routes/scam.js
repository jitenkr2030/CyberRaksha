const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { analyzePhoneRisk } = require('../services/aiService');

const router = express.Router();
const prisma = new PrismaClient();

// Search scam numbers
router.get('/search', async (req, res) => {
  try {
    const { q, limit = 20, page = 1 } = req.query;
    
    const skip = (page - 1) * limit;
    
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const scams = await prisma.scamNumber.findMany({
      where: {
        OR: [
          { phoneNumber: { contains: q } },
          { scamType: { contains: q } },
          { description: { contains: q } }
        ],
        isVerified: true
      },
      orderBy: { riskScore: 'desc' },
      skip: parseInt(skip),
      take: parseInt(limit),
      select: {
        id: true,
        phoneNumber: true,
        scamType: true,
        riskScore: true,
        description: true,
        reportsCount: true,
        region: true,
        updatedAt: true
      }
    });

    const totalCount = await prisma.scamNumber.count({
      where: {
        OR: [
          { phoneNumber: { contains: q } },
          { scamType: { contains: q } },
          { description: { contains: q } }
        ],
        isVerified: true
      }
    });

    res.json({
      success: true,
      data: {
        scams,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / limit),
          totalCount,
          hasMore: (page * limit) < totalCount
        }
      }
    });

  } catch (error) {
    console.error('Search scam numbers error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to search scam numbers',
      error: error.message
    });
  }
});

// Report a new scam
router.post('/report', async (req, res) => {
  try {
    const { 
      phoneNumber, 
      scamType, 
      description, 
      location, 
      confidence = 50,
      isAnonymous = false 
    } = req.body;

    if (!phoneNumber || !scamType) {
      return res.status(400).json({
        success: false,
        message: 'Phone number and scam type are required'
      });
    }

    // Check if user is authenticated (optional for anonymous reports)
    let userId = null;
    if (req.headers.authorization) {
      try {
        const token = req.headers.authorization.substring(7);
        const decoded = require('jsonwebtoken').verify(
          token, 
          process.env.JWT_SECRET || 'cyber-raksha-secret-key'
        );
        userId = decoded.userId;
      } catch (error) {
        console.log('Invalid token for scam report');
      }
    }

    // Find or create scam number record
    let scamNumber = await prisma.scamNumber.findUnique({
      where: { phoneNumber }
    });

    if (!scamNumber) {
      scamNumber = await prisma.scamNumber.create({
        data: {
          phoneNumber,
          riskScore: 30, // Default risk score
          scamType,
          description: description || '',
          reportsCount: 1,
          isVerified: false
        }
      });
    } else {
      // Update existing scam number
      const updatedRiskScore = Math.min(
        scamNumber.riskScore + (confidence / 5), // Increase risk based on confidence
        100
      );
      
      scamNumber = await prisma.scamNumber.update({
        where: { phoneNumber },
        data: {
          riskScore: updatedRiskScore,
          scamType: scamType, // Update with latest report
          description: description || scamNumber.description,
          reportsCount: scamNumber.reportsCount + 1,
          isVerified: scamNumber.reportsCount + 1 >= 5, // Mark as verified after 5 reports
          updatedAt: new Date()
        }
      });
    }

    // Create scam report record
    const report = await prisma.scamReport.create({
      data: {
        userId,
        scamNumberId: scamNumber.id,
        reporterPhone: isAnonymous ? 'anonymous' : phoneNumber,
        scamType,
        description: description || '',
        location,
        isAnonymous,
        confidence: parseInt(confidence),
        evidence: {} // Could store screenshots, recordings, etc.
      }
    });

    // Run AI analysis on the phone number
    try {
      const aiAnalysis = await analyzePhoneRisk(phoneNumber, userId);
      
      // Update scam number with AI analysis if it's more accurate
      if (aiAnalysis.riskScore > scamNumber.riskScore) {
        await prisma.scamNumber.update({
          where: { phoneNumber },
          data: {
            riskScore: aiAnalysis.riskScore,
            updatedAt: new Date()
          }
        });
      }
    } catch (error) {
      console.error('AI analysis failed for new report:', error);
    }

    res.status(201).json({
      success: true,
      message: 'Scam reported successfully',
      data: {
        report: {
          id: report.id,
          phoneNumber,
          scamType,
          confidence,
          timestamp: report.createdAt
        },
        scamNumber: {
          phoneNumber: scamNumber.phoneNumber,
          riskScore: scamNumber.riskScore,
          totalReports: scamNumber.reportsCount,
          isVerified: scamNumber.isVerified
        }
      }
    });

  } catch (error) {
    console.error('Report scam error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to report scam',
      error: error.message
    });
  }
});

// Get recent scam reports
router.get('/recent', async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const reports = await prisma.scamReport.findMany({
      orderBy: { createdAt: 'desc' },
      take: parseInt(limit),
      include: {
        scamNumber: {
          select: {
            phoneNumber: true,
            scamType: true,
            riskScore: true,
            region: true
          }
        }
      }
    });

    const formattedReports = reports.map(report => ({
      id: report.id,
      phoneNumber: report.scamNumber?.phoneNumber,
      scamType: report.scamType,
      description: report.description,
      location: report.location,
      riskScore: report.scamNumber?.riskScore || 0,
      region: report.scamNumber?.region,
      confidence: report.confidence,
      timestamp: report.createdAt,
      isAnonymous: report.isAnonymous
    }));

    res.json({
      success: true,
      data: formattedReports
    });

  } catch (error) {
    console.error('Get recent reports error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get recent reports',
      error: error.message
    });
  }
});

// Check phone number risk
router.post('/check-phone', async (req, res) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'Phone number is required'
      });
    }

    // Clean phone number (remove country code if present)
    const cleanNumber = phoneNumber.replace(/\D/g, '');
    const fullNumber = cleanNumber.length === 10 ? `+91${cleanNumber}` : phoneNumber;

    // Check against known scam numbers
    const knownScam = await prisma.scamNumber.findUnique({
      where: { phoneNumber: fullNumber }
    });

    let analysis;
    if (knownScam) {
      analysis = {
        phoneNumber: fullNumber,
        riskScore: knownScam.riskScore,
        riskLevel: getRiskLevel(knownScam.riskScore),
        scamType: knownScam.scamType,
        description: knownScam.description,
        reportsCount: knownScam.reportsCount,
        isVerified: knownScam.isVerified,
        isKnownScam: true,
        confidence: Math.min(knownScam.reportsCount * 10, 100)
      };
    } else {
      // Run AI analysis for unknown numbers
      try {
        const aiAnalysis = await analyzePhoneRisk(fullNumber);
        analysis = {
          phoneNumber: fullNumber,
          ...aiAnalysis,
          isKnownScam: false
        };
      } catch (error) {
        // Fallback analysis based on number patterns
        analysis = {
          phoneNumber: fullNumber,
          riskScore: analyzePhonePattern(cleanNumber),
          riskLevel: 'unknown',
          scamType: 'unverified',
          isKnownScam: false,
          confidence: 50
        };
      }
    }

    res.json({
      success: true,
      data: analysis
    });

  } catch (error) {
    console.error('Check phone risk error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to check phone number risk',
      error: error.message
    });
  }
});

// Analyze website safety
router.post('/analyze-website', async (req, res) => {
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({
        success: false,
        message: 'URL is required'
      });
    }

    // Validate URL
    try {
      new URL(url);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid URL format'
      });
    }

    // Check against known scam websites
    const knownScam = await prisma.scamWebsite.findFirst({
      where: {
        OR: [
          { url },
          { domain: new URL(url).hostname }
        ]
      }
    });

    let analysis;
    if (knownScam) {
      analysis = {
        url,
        riskScore: knownScam.riskScore,
        riskLevel: getRiskLevel(knownScam.riskScore),
        scamType: knownScam.scamType,
        isPhishing: knownScam.isPhishing,
        isKnownThreat: true,
        confidence: 95
      };
    } else {
      // Simple pattern-based analysis for unknown websites
      const domain = new URL(url).hostname;
      const analysisResult = analyzeWebsitePattern(domain);
      
      analysis = {
        url,
        ...analysisResult,
        isKnownThreat: false,
        confidence: 60
      };
    }

    res.json({
      success: true,
      data: analysis
    });

  } catch (error) {
    console.error('Analyze website error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze website',
      error: error.message
    });
  }
});

// Get scam statistics
router.get('/stats', async (req, res) => {
  try {
    const [
      totalScams,
      recentScams,
      topScamTypes,
      verifiedScams,
      reportsLast24h
    ] = await Promise.all([
      prisma.scamNumber.count(),
      prisma.scamNumber.count({
        where: {
          updatedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) }
        }
      }),
      prisma.scamNumber.groupBy({
        by: ['scamType'],
        _count: { scamType: true },
        orderBy: { _count: { scamType: 'desc' } },
        take: 5
      }),
      prisma.scamNumber.count({ where: { isVerified: true } }),
      prisma.scamReport.count({
        where: {
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
        }
      })
    ]);

    const stats = {
      totalScams,
      recentScams,
      verifiedScams,
      reportsLast24h,
      topScamTypes: topScamTypes.map(type => ({
        type: type.scamType,
        count: type._count.scamType
      })),
      updatedAt: new Date().toISOString()
    };

    res.json({
      success: true,
      data: stats
    });

  } catch (error) {
    console.error('Get scam stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get scam statistics',
      error: error.message
    });
  }
});

// Helper functions
function getRiskLevel(score) {
  if (score >= 80) return 'high';
  if (score >= 60) return 'medium';
  if (score >= 30) return 'low';
  return 'safe';
}

function analyzePhonePattern(phoneNumber) {
  let riskScore = 20; // Base score
  
  // Check length
  if (phoneNumber.length !== 10) {
    riskScore += 20;
  }
  
  // Check for VoIP prefixes
  if (phoneNumber.startsWith('012') || phoneNumber.startsWith('180')) {
    riskScore += 30;
  }
  
  // Check for repetitive digits
  if (/(\d)\1{3,}/.test(phoneNumber)) {
    riskScore += 25;
  }
  
  // Check for suspicious patterns
  if (['9999', '8888', '7777'].some(pattern => phoneNumber.startsWith(pattern))) {
    riskScore += 15;
  }
  
  return {
    riskScore: Math.min(riskScore, 100),
    riskLevel: getRiskLevel(riskScore),
    scamType: 'pattern_based',
    findings: [
      riskScore > 50 ? 'Suspicious number patterns detected' : 'No obvious risk patterns'
    ]
  };
}

function analyzeWebsitePattern(domain) {
  let riskScore = 10; // Base score
  
  const findings = ['Basic website structure analyzed'];
  
  // Check HTTPS
  // This would be done in the frontend since we only have the domain
  
  // Check for suspicious TLDs
  const suspiciousTLDs = ['.tk', '.ml', '.ga', '.cf', '.xyz', '.top'];
  if (suspiciousTLDs.some(tld => domain.endsWith(tld))) {
    riskScore += 25;
    findings.push('Suspicious top-level domain detected');
  }
  
  // Check subdomain depth
  const parts = domain.split('.');
  if (parts.length > 3) {
    riskScore += 15;
    findings.push('Deep subdomain structure detected');
  }
  
  // Check for numbers in domain
  if (/\d{3,}/.test(domain)) {
    riskScore += 10;
    findings.push('Numbers in domain name');
  }
  
  return {
    riskScore: Math.min(riskScore, 100),
    riskLevel: getRiskLevel(riskScore),
    scamType: riskScore > 50 ? 'suspicious' : 'legitimate',
    findings
  };
}

module.exports = router;