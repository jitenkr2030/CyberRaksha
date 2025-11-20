const { PrismaClient } = require('@prisma/client');
const cron = require('node-cron');
const axios = require('axios');
const crypto = require('crypto');

const prisma = new PrismaClient();

// Start scam monitoring services
function startScamMonitoring() {
  console.log('🔍 Starting scam monitoring services...');
  
  // Update scam number database every hour
  cron.schedule('0 * * * *', async () => {
    console.log('🔄 Updating scam number database...');
    await updateScamDatabase();
  });
  
  // Update threat intelligence every 30 minutes
  cron.schedule('*/30 * * * *', async () => {
    console.log('🛡️ Updating threat intelligence...');
    await updateThreatIntelligence();
  });
  
  // Generate daily safety reports at midnight
  cron.schedule('0 0 * * *', async () => {
    console.log('📊 Generating daily safety reports...');
    await generateDailySafetyReports();
  });
  
  // Clean old data weekly (Sunday at 2 AM)
  cron.schedule('0 2 * * 0', async () => {
    console.log('🧹 Cleaning old data...');
    await cleanupOldData();
  });
  
  // Send real-time alerts every minute
  cron.schedule('* * * * *', async () => {
    await processRealTimeAlerts();
  });
  
  console.log('✅ Scam monitoring services started');
}

// Update scam database with latest information
async function updateScamDatabase() {
  try {
    // Fetch latest scam reports from various sources
    const newScams = await fetchLatestScamReports();
    
    for (const scam of newScams) {
      await prisma.scamNumber.upsert({
        where: { phoneNumber: scam.phoneNumber },
        update: {
          riskScore: scam.riskScore,
          scamType: scam.scamType,
          description: scam.description,
          reportsCount: scam.reportsCount,
          isVerified: scam.reportsCount > 5,
          updatedAt: new Date()
        },
        create: {
          phoneNumber: scam.phoneNumber,
          riskScore: scam.riskScore,
          scamType: scam.scamType,
          description: scam.description,
          reportsCount: scam.reportsCount,
          isVerified: scam.reportsCount > 5,
          region: scam.region
        }
      });
    }
    
    console.log(`📊 Updated scam database with ${newScams.length} new/updated entries`);
  } catch (error) {
    console.error('❌ Failed to update scam database:', error);
  }
}

// Fetch latest scam reports from multiple sources
async function fetchLatestScamReports() {
  const scams = [];
  
  try {
    // Simulate fetching from various sources
    // In production, this would connect to real APIs
    
    // Sample data for demonstration
    const sampleScams = [
      {
        phoneNumber: '9876543210',
        riskScore: 95,
        scamType: 'Digital Arrest',
        description: 'Fake police calling claiming Aadhaar card blocked',
        reportsCount: 23,
        region: 'Mumbai'
      },
      {
        phoneNumber: '9988776655',
        riskScore: 88,
        scamType: 'Loan Recovery',
        description: 'Aggressive loan recovery agents',
        reportsCount: 15,
        region: 'Delhi'
      },
      {
        phoneNumber: '9123456789',
        riskScore: 92,
        scamType: 'Bank Fraud',
        description: 'Fake bank officials asking for OTPs',
        reportsCount: 31,
        region: 'Bangalore'
      }
    ];
    
    // Add real-time updates from user reports
    const recentReports = await prisma.scamReport.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
        }
      },
      include: {
        scamNumber: true
      }
    });
    
    for (const report of recentReports) {
      const existingScam = scams.find(s => s.phoneNumber === report.scamNumber?.phoneNumber);
      if (!existingScam && report.scamNumber) {
        scams.push({
          phoneNumber: report.scamNumber.phoneNumber,
          riskScore: Math.min((report.scamNumber.riskScore || 50) + (report.confidence / 2), 100),
          scamType: report.scamType,
          description: report.description,
          reportsCount: report.scamNumber.reportsCount + 1,
          region: report.scamNumber.region
        });
      }
    }
    
    // Combine with sample data
    scams.push(...sampleScams);
    
    return scams;
  } catch (error) {
    console.error('Failed to fetch latest scam reports:', error);
    return [];
  }
}

// Update threat intelligence from multiple sources
async function updateThreatIntelligence() {
  try {
    // Simulate threat intelligence updates
    // In production, this would connect to cybersecurity APIs
    
    const threats = [
      {
        threatType: 'malware',
        indicators: {
          fileHashes: ['a1b2c3d4e5f6g7h8i9j0', 'k1l2m3n4o5p6q7r8s9t0'],
          domains: ['suspicious-site.com', 'fake-bank.net'],
          phoneNumbers: ['9000000000', '9000000001']
        },
        description: 'New banking trojan targeting Indian users',
        severity: 'high',
        isActive: true
      },
      {
        threatType: 'phishing',
        indicators: {
          domains: ['fake-npci.org', 'upi-fraud.net'],
          urls: ['https://fake-npci.org/verify', 'https://upi-fraud.net/login']
        },
        description: 'Phishing campaign targeting UPI users',
        severity: 'medium',
        isActive: true
      }
    ];
    
    for (const threat of threats) {
      await prisma.threatIntelligence.upsert({
        where: {
          threatType: threat.threatType
        },
        update: {
          indicators: threat.indicators,
          description: threat.description,
          severity: threat.severity,
          isActive: threat.isActive,
          lastSeen: new Date()
        },
        create: {
          threatType: threat.threatType,
          indicators: threat.indicators,
          description: threat.description,
          severity: threat.severity,
          isActive: threat.isActive
        }
      });
    }
    
    console.log(`🛡️ Updated threat intelligence with ${threats.length} new threats`);
  } catch (error) {
    console.error('❌ Failed to update threat intelligence:', error);
  }
}

// Generate daily safety reports for all users
async function generateDailySafetyReports() {
  try {
    const users = await prisma.user.findMany({
      include: {
        scamReports: {
          where: {
            createdAt: {
              gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
            }
          }
        },
        deviceSafetyReports: {
          where: {
            createdAt: {
              gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
            }
          }
        },
        financialAlerts: {
          where: {
            createdAt: {
              gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
            }
          }
        }
      }
    });
    
    for (const user of users) {
      const totalThreatsBlocked = 
        user.scamReports.length + 
        user.deviceSafetyReports.length + 
        user.financialAlerts.length;
      
      const safetyScore = Math.max(100 - (totalThreatsBlocked * 2), 50); // Simple calculation
      
      const report = await prisma.safetyReport.create({
        data: {
          userId: user.id,
          reportType: 'daily',
          totalThreatsBlocked,
          scamCallsBlocked: user.scamReports.length,
          phishingSitesBlocked: user.deviceSafetyReports.filter(r => r.threatType === 'phishing').length,
          safetyScore,
          recommendations: generateSafetyRecommendations(totalThreatsBlocked, user)
        }
      });
      
      console.log(`📊 Generated daily safety report for user ${user.id}`);
    }
    
    console.log(`📈 Generated daily safety reports for ${users.length} users`);
  } catch (error) {
    console.error('❌ Failed to generate daily safety reports:', error);
  }
}

// Generate safety recommendations
function generateSafetyRecommendations(threatsBlocked, user) {
  const recommendations = [];
  
  if (threatsBlocked === 0) {
    recommendations.push('✅ Your digital safety is excellent! Keep up the good work.');
  } else if (threatsBlocked <= 2) {
    recommendations.push('🛡️ Minor threats detected. Continue following security best practices.');
  } else if (threatsBlocked <= 5) {
    recommendations.push('⚠️ Multiple threats detected. Consider updating your security settings.');
  } else {
    recommendations.push('🚨 High number of threats detected. Please review your device security immediately.');
  }
  
  // Add specific recommendations based on threat types
  if (user.deviceSafetyReports.some(r => r.threatType === 'spyware')) {
    recommendations.push('🔍 Consider running a full device scan for spyware.');
  }
  
  if (user.financialAlerts.length > 0) {
    recommendations.push('💰 Review recent financial transactions for any unauthorized activity.');
  }
  
  return recommendations.join(' ');
}

// Clean old data to maintain database performance
async function cleanupOldData() {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const ninetyDaysAgo = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    
    // Clean old AI predictions (keep only last 90 days)
    const deletedPredictions = await prisma.aIPrediction.deleteMany({
      where: {
        createdAt: {
          lt: ninetyDaysAgo
        }
      }
    });
    
    // Clean old device safety reports (keep only last 30 days)
    const deletedDeviceReports = await prisma.deviceSafetyReport.deleteMany({
      where: {
        createdAt: {
          lt: thirtyDaysAgo
        }
      }
    });
    
    console.log(`🧹 Cleaned up old data: ${deletedPredictions.count} predictions, ${deletedDeviceReports.count} device reports`);
  } catch (error) {
    console.error('❌ Failed to clean old data:', error);
  }
}

// Process real-time alerts and notifications
async function processRealTimeAlerts() {
  try {
    // Check for critical threats that need immediate attention
    const criticalThreats = await prisma.deviceSafetyReport.findMany({
      where: {
        threatLevel: 'critical',
        createdAt: {
          gte: new Date(Date.now() - 5 * 60 * 1000) // Last 5 minutes
        }
      },
      include: {
        user: true
      }
    });
    
    // Send emergency notifications
    for (const threat of criticalThreats) {
      await sendEmergencyAlert(threat.user.id, {
        type: 'critical_threat',
        title: 'Critical Security Threat Detected',
        message: `${threat.threatType} detected on your device: ${threat.threatDescription}`,
        threatLevel: threat.threatLevel
      });
    }
    
    // Process new scam reports
    const recentReports = await prisma.scamReport.findMany({
      where: {
        createdAt: {
          gte: new Date(Date.now() - 5 * 60 * 1000) // Last 5 minutes
        },
        confidence: {
          gte: 80 // High confidence reports only
        }
      },
      include: {
        user: {
          select: {
            id: true,
            settings: true
          }
        }
      }
    });
    
    // Alert users about new high-risk numbers
    for (const report of recentReports) {
      const nearbyUsers = await prisma.user.findMany({
        where: {
          id: {
            not: report.userId
          },
          settings: {
            enableScamAlerts: true
          }
        },
        take: 100 // Limit to prevent overload
      });
      
      for (const user of nearbyUsers) {
        await sendScamAlert(user.id, {
          phoneNumber: report.reporterPhone,
          scamType: report.scamType,
          confidence: report.confidence,
          location: report.location
        });
      }
    }
    
  } catch (error) {
    console.error('❌ Failed to process real-time alerts:', error);
  }
}

// Send emergency alert to user
async function sendEmergencyAlert(userId, alert) {
  try {
    // In production, this would send push notifications, SMS, etc.
    console.log(`🚨 Emergency alert sent to user ${userId}: ${alert.title}`);
    
    // Also create a database record
    await prisma.deviceSafetyReport.create({
      data: {
        userId,
        threatType: alert.type,
        threatLevel: 'high',
        threatDescription: alert.message,
        actionTaken: 'Emergency alert sent'
      }
    });
    
  } catch (error) {
    console.error('Failed to send emergency alert:', error);
  }
}

// Send scam alert to user
async function sendScamAlert(userId, scamAlert) {
  try {
    console.log(`🔔 Scam alert sent to user ${userId}: ${scamAlert.scamType} from ${scamAlert.phoneNumber}`);
    
    // In production, this would integrate with push notification service
    
  } catch (error) {
    console.error('Failed to send scam alert:', error);
  }
}

// Get real-time scam statistics
async function getRealTimeScamStats() {
  try {
    const now = new Date();
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const lastHour = new Date(now.getTime() - 60 * 60 * 1000);
    
    const [
      reports24h,
      reports1h,
      activeThreats,
      verifiedScams
    ] = await Promise.all([
      prisma.scamReport.count({
        where: { createdAt: { gte: last24Hours } }
      }),
      prisma.scamReport.count({
        where: { createdAt: { gte: lastHour } }
      }),
      prisma.threatIntelligence.count({
        where: { isActive: true, severity: { in: ['high', 'critical'] } }
      }),
      prisma.scamNumber.count({
        where: { isVerified: true }
      })
    ]);
    
    return {
      reports24Hours: reports24h,
      reports1Hour: reports1h,
      activeThreats,
      verifiedScams,
      lastUpdated: now.toISOString()
    };
  } catch (error) {
    console.error('Failed to get real-time scam stats:', error);
    return null;
  }
}

// Export functions
module.exports = {
  startScamMonitoring,
  updateScamDatabase,
  updateThreatIntelligence,
  getRealTimeScamStats
};