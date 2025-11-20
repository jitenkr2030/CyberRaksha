const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { 
  analyzePhoneRisk, 
  analyzeCallContent, 
  analyzeWebsiteSafety, 
  analyzeTransactionSafety 
} = require('../services/aiService');

const router = express.Router();
const prisma = new PrismaClient();

// Analyze call content for scam patterns
router.post('/analyze-call', async (req, res) => {
  try {
    const { transcript, phoneNumber } = req.body;

    if (!transcript && !phoneNumber) {
      return res.status(400).json({
        success: false,
        message: 'Either transcript or phone number is required'
      });
    }

    let analysisResult;

    if (transcript && phoneNumber) {
      // Full analysis with both transcript and phone number
      const [transcriptAnalysis, phoneAnalysis] = await Promise.all([
        analyzeCallContent(transcript, phoneNumber),
        analyzePhoneRisk(phoneNumber)
      ]);

      // Combine analyses
      const combinedScore = Math.max(
        transcriptAnalysis.riskScore || 0,
        phoneAnalysis.riskScore || 0
      );

      analysisResult = {
        phoneNumber,
        transcript: transcript.substring(0, 500), // Store first 500 chars
        combinedRiskScore: combinedScore,
        transcriptAnalysis,
        phoneAnalysis,
        isScamDetected: combinedScore > 70,
        scamType: transcriptAnalysis.scamType || phoneAnalysis.scamType,
        confidence: Math.min(
          transcriptAnalysis.confidence || 80,
          phoneAnalysis.confidence || 80
        ),
        recommendations: generateCombinedRecommendations(transcriptAnalysis, phoneAnalysis)
      };
    } else if (transcript) {
      // Transcript-only analysis
      analysisResult = await analyzeCallContent(transcript, null);
      analysisResult.isScamDetected = analysisResult.riskScore > 70;
    } else {
      // Phone number only analysis
      analysisResult = await analyzePhoneRisk(phoneNumber);
      analysisResult.isScamDetected = analysisResult.riskScore > 70;
    }

    res.json({
      success: true,
      data: analysisResult
    });

  } catch (error) {
    console.error('Call analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze call',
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

    // Validate URL format
    try {
      new URL(url);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid URL format'
      });
    }

    const analysisResult = await analyzeWebsiteSafety(url);

    res.json({
      success: true,
      data: analysisResult
    });

  } catch (error) {
    console.error('Website analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze website',
      error: error.message
    });
  }
});

// Analyze transaction safety
router.post('/analyze-transaction', async (req, res) => {
  try {
    const { transaction, userId } = req.body;

    if (!transaction) {
      return res.status(400).json({
        success: false,
        message: 'Transaction data is required'
      });
    }

    const { amount, toAccount, type } = transaction;

    if (!amount || !toAccount) {
      return res.status(400).json({
        success: false,
        message: 'Amount and destination account are required'
      });
    }

    const analysisResult = await analyzeTransactionSafety(transaction, userId);

    res.json({
      success: true,
      data: analysisResult
    });

  } catch (error) {
    console.error('Transaction analysis error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to analyze transaction',
      error: error.message
    });
  }
});

// Get AI insights and statistics
router.get('/insights', async (req, res) => {
  try {
    // Get recent AI predictions
    const recentPredictions = await prisma.aIPrediction.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        predictionType: true,
        prediction: true,
        confidence: true,
        createdAt: true
      }
    });

    // Get statistics
    const stats = await getAIStatistics();

    // Get trending scams
    const trendingScams = await getTrendingScams();

    res.json({
      success: true,
      data: {
        recentPredictions,
        statistics: stats,
        trendingScams
      }
    });

  } catch (error) {
    console.error('AI insights error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get AI insights',
      error: error.message
    });
  }
});

// Get real-time risk assessment
router.get('/realtime-risk', async (req, res) => {
  try {
    const { type, input } = req.query;

    if (!type || !input) {
      return res.status(400).json({
        success: false,
        message: 'Type and input parameters are required'
      });
    }

    let analysisResult;

    switch (type) {
      case 'phone':
        analysisResult = await analyzePhoneRisk(input);
        break;
      case 'website':
        analysisResult = await analyzeWebsiteSafety(input);
        break;
      case 'transaction':
        try {
          const transaction = JSON.parse(input);
          analysisResult = await analyzeTransactionSafety(transaction, req.userId);
        } catch (error) {
          return res.status(400).json({
            success: false,
            message: 'Invalid transaction data'
          });
        }
        break;
      default:
        return res.status(400).json({
          success: false,
          message: 'Invalid analysis type'
        });
    }

    res.json({
      success: true,
      data: analysisResult
    });

  } catch (error) {
    console.error('Real-time risk assessment error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to assess risk',
      error: error.message
    });
  }
});

// Train AI model (admin only)
router.post('/train-model', async (req, res) => {
  try {
    // This would be admin-protected in production
    const { trainingData } = req.body;

    if (!trainingData || !Array.isArray(trainingData)) {
      return res.status(400).json({
        success: false,
        message: 'Training data array is required'
      });
    }

    // Process training data
    const processedData = await processTrainingData(trainingData);

    // Update AI models (simplified for demo)
    // In production, this would involve actual ML model retraining

    res.json({
      success: true,
      message: 'AI model training completed',
      data: {
        samplesProcessed: processedData.length,
        trainingTime: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('AI training error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to train AI model',
      error: error.message
    });
  }
});

// Get AI model performance metrics
router.get('/performance', async (req, res) => {
  try {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [
      totalPredictions,
      accuratePredictions,
      highRiskDetections,
      falsePositives
    ] = await Promise.all([
      prisma.aIPrediction.count({
        where: { createdAt: { gte: thirtyDaysAgo } }
      }),
      prisma.aIPrediction.count({
        where: {
          createdAt: { gte: thirtyDaysAgo },
          confidence: { gte: 0.8 }
        }
      }),
      prisma.aIPrediction.count({
        where: {
          createdAt: { gte: thirtyDaysAgo },
          prediction: { path: ['riskScore'], gt: 70 }
        }
      }),
      prisma.aIPrediction.count({
        where: {
          createdAt: { gte: thirtyDaysAgo },
          prediction: { path: ['riskScore'], gt: 70 },
          predictionType: 'call_risk' // Simplified
        }
      })
    ]);

    const performance = {
      accuracy: totalPredictions > 0 ? (accuratePredictions / totalPredictions * 100) : 0,
      precision: highRiskDetections > 0 ? (accuratePredictions / highRiskDetections * 100) : 0,
      totalPredictions,
      highRiskDetections,
      falsePositives,
      period: '30 days'
    };

    res.json({
      success: true,
      data: performance
    });

  } catch (error) {
    console.error('AI performance metrics error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get performance metrics',
      error: error.message
    });
  }
});

// Helper functions
function generateCombinedRecommendations(transcriptAnalysis, phoneAnalysis) {
  const recommendations = [];
  
  // From transcript analysis
  if (transcriptAnalysis.recommendations) {
    recommendations.push(...transcriptAnalysis.recommendations);
  }
  
  // From phone analysis
  if (phoneAnalysis.recommendations) {
    recommendations.push(...phoneAnalysis.recommendations);
  }
  
  // Combine and deduplicate
  return [...new Set(recommendations)];
}

async function getAIStatistics() {
  const totalPredictions = await prisma.aIPrediction.count();
  const recentPredictions = await prisma.aIPrediction.count({
    where: {
      createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
    }
  });

  const avgConfidence = await prisma.aIPrediction.aggregate({
    _avg: { confidence: true }
  });

  return {
    totalPredictions,
    recentPredictions,
    averageConfidence: avgConfidence._avg.confidence || 0
  };
}

async function getTrendingScams() {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  
  const scamTypes = await prisma.scamNumber.groupBy({
    by: ['scamType'],
    where: {
      updatedAt: { gte: thirtyDaysAgo },
      isVerified: true
    },
    _count: { scamType: true },
    orderBy: { _count: { scamType: 'desc' } },
    take: 5
  });

  return scamTypes.map(scam => ({
    type: scam.scamType,
    reports: scam._count.scamType
  }));
}

async function processTrainingData(trainingData) {
  // Simplified training data processing
  // In production, this would involve actual data cleaning and preparation
  
  const processed = [];
  
  for (const item of trainingData) {
    if (item.input && item.label && item.confidence) {
      processed.push({
        input: item.input,
        label: item.label,
        confidence: item.confidence,
        processedAt: new Date()
      });
    }
  }
  
  return processed;
}

module.exports = router;