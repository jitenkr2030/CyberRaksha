const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function seedDatabase() {
  try {
    console.log('🌱 Starting database seeding...');

    // Clear existing data
    await clearExistingData();

    // Seed scam numbers
    await seedScamNumbers();
    
    // Seed scam websites
    await seedScamWebsites();
    
    // Seed threat intelligence
    await seedThreatIntelligence();
    
    // Seed government IDs
    await seedGovernmentIds();
    
    // Seed sample users
    await seedUsers();
    
    // Seed emergency contacts
    await seedEmergencyContacts();

    console.log('✅ Database seeding completed successfully!');
    
  } catch (error) {
    console.error('❌ Database seeding failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

async function clearExistingData() {
  console.log('🧹 Clearing existing data...');
  
  // Delete in order to respect foreign key constraints
  await prisma.financialAlert.deleteMany({});
  await prisma.deviceSafetyReport.deleteMany({});
  await prisma.safetyReport.deleteMany({});
  await prisma.aIPrediction.deleteMany({});
  await prisma.blockedNumber.deleteMany({});
  await prisma.protectedNumber.deleteMany({});
  await prisma.emergencyContact.deleteMany({});
  await prisma.userSettings.deleteMany({});
  await prisma.websiteReport.deleteMany({});
  await prisma.scamReport.deleteMany({});
  await prisma.scamWebsite.deleteMany({});
  await prisma.scamNumber.deleteMany({});
  await prisma.threatIntelligence.deleteMany({});
  await prisma.governmentId.deleteMany({});
  await prisma.user.deleteMany({});
  
  console.log('✅ Existing data cleared');
}

async function seedScamNumbers() {
  console.log('📱 Seeding scam numbers...');
  
  const scamNumbers = [
    {
      phoneNumber: '+919876543210',
      name: 'Fake Police Mumbai',
      riskScore: 95,
      scamType: 'Digital Arrest',
      description: 'Fake police calling claiming Aadhaar card blocked for illegal activities',
      reportsCount: 23,
      isVerified: true,
      region: 'Mumbai'
    },
    {
      phoneNumber: '+919988776655',
      name: 'Loan Recovery Scam',
      riskScore: 88,
      scamType: 'Loan Recovery',
      description: 'Aggressive loan recovery agents using intimidation tactics',
      reportsCount: 15,
      isVerified: true,
      region: 'Delhi'
    },
    {
      phoneNumber: '+919123456789',
      name: 'Bank Fraud Call Center',
      riskScore: 92,
      scamType: 'Bank Fraud',
      description: 'Fake bank officials asking for OTPs and bank details',
      reportsCount: 31,
      isVerified: true,
      region: 'Bangalore'
    },
    {
      phoneNumber: '+919876543211',
      name: 'CBI Impersonator',
      riskScore: 90,
      scamType: 'Digital Arrest',
      description: 'Person claiming to be CBI officer investigating money laundering',
      reportsCount: 18,
      isVerified: true,
      region: 'Chennai'
    },
    {
      phoneNumber: '+919988776656',
      name: 'Investment Scam',
      riskScore: 85,
      scamType: 'Investment Fraud',
      description: 'Promising guaranteed returns on fake investment schemes',
      reportsCount: 12,
      isVerified: true,
      region: 'Pune'
    },
    {
      phoneNumber: '+919876543212',
      name: 'Tech Support Scam',
      riskScore: 78,
      scamType: 'Tech Support',
      description: 'Fake tech support claiming computer has virus',
      reportsCount: 9,
      isVerified: true,
      region: 'Hyderabad'
    },
    {
      phoneNumber: '+919988776657',
      name: 'KYC Update Scam',
      riskScore: 82,
      scamType: 'KYC Fraud',
      description: 'Banks asking for KYC updates via phone calls',
      reportsCount: 14,
      isVerified: true,
      region: 'Kolkata'
    },
    {
      phoneNumber: '+919876543213',
      name: 'Electricity Bill Scam',
      riskScore: 75,
      scamType: 'Utility Fraud',
      description: 'Fake electricity department threatening disconnection',
      reportsCount: 8,
      isVerified: true,
      region: 'Ahmedabad'
    }
  ];

  for (const scamNumber of scamNumbers) {
    await prisma.scamNumber.upsert({
      where: { phoneNumber: scamNumber.phoneNumber },
      update: scamNumber,
      create: scamNumber
    });
  }

  console.log(`✅ Seeded ${scamNumbers.length} scam numbers`);
}

async function seedScamWebsites() {
  console.log('🌐 Seeding scam websites...');
  
  const scamWebsites = [
    {
      url: 'https://fake-sbi-security.com',
      domain: 'fake-sbi-security.com',
      title: 'SBI Security Alert',
      description: 'Fake State Bank security portal asking for login credentials',
      riskScore: 95,
      scamType: 'Bank Phishing',
      isPhishing: true,
      isBlocked: true
    },
    {
      url: 'https://verify-aadhaar-fraud.net',
      domain: 'verify-aadhaar-fraud.net',
      title: 'Aadhaar Verification Portal',
      description: 'Fake Aadhaar verification service collecting personal data',
      riskScore: 92,
      scamType: 'Identity Theft',
      isPhishing: true,
      isBlocked: true
    },
    {
      url: 'https://loan-instant-approval.com',
      domain: 'loan-instant-approval.com',
      title: 'Instant Loan Approval',
      description: 'Fake loan service with too-good-to-be-true terms',
      riskScore: 88,
      scamType: 'Loan Fraud',
      isPhishing: true,
      isBlocked: true
    },
    {
      url: 'https://invest-guaranteed-returns.biz',
      domain: 'invest-guaranteed-returns.biz',
      title: 'Guaranteed Investment Returns',
      description: 'Ponzi scheme promising guaranteed high returns',
      riskScore: 90,
      scamType: 'Investment Fraud',
      isPhishing: true,
      isBlocked: true
    },
    {
      url: 'https://government-subsidy-claim.in',
      domain: 'government-subsidy-claim.in',
      title: 'Government Subsidy Claim',
      description: 'Fake government subsidy portal collecting bank details',
      riskScore: 85,
      scamType: 'Government Impersonation',
      isPhishing: true,
      isBlocked: true
    }
  ];

  for (const website of scamWebsites) {
    await prisma.scamWebsite.upsert({
      where: { url: website.url },
      update: website,
      create: website
    });
  }

  console.log(`✅ Seeded ${scamWebsites.length} scam websites`);
}

async function seedThreatIntelligence() {
  console.log('🛡️ Seeding threat intelligence...');
  
  const threats = [
    {
      threatType: 'malware',
      indicators: {
        fileHashes: [
          'a1b2c3d4e5f6789012345678901234567890abcd',
          'ef1234567890abcdef1234567890abcdef1234'
        ],
        domains: ['malware-c2.com', 'fake-update-server.net'],
        phoneNumbers: ['9000000000', '9000000001']
      },
      description: 'Banking Trojan targeting Indian financial apps',
      severity: 'high',
      isActive: true
    },
    {
      threatType: 'phishing',
      indicators: {
        domains: ['fake-npci.org', 'upi-fraud.net', 'banking-phish.in'],
        urls: [
          'https://fake-npci.org/verify',
          'https://upi-fraud.net/login',
          'https://banking-phish.in/secure-login'
        ]
      },
      description: 'UPI phishing campaign targeting mobile banking users',
      severity: 'medium',
      isActive: true
    },
    {
      threatType: 'social_engineering',
      indicators: {
        phoneNumbers: ['9876543210', '9876543211', '9876543212'],
        keywords: ['digital arrest', 'aadhaar blocked', 'money laundering']
      },
      description: 'Digital arrest social engineering attacks',
      severity: 'high',
      isActive: true
    },
    {
      threatType: 'call_center_fraud',
      indicators: {
        phoneNumbers: ['9000001000', '9000001001', '9000001002'],
        regions: ['Mumbai', 'Delhi', 'Bangalore']
      },
      description: 'Call center fraud operations impersonating banks',
      severity: 'medium',
      isActive: true
    },
    {
      threatType: 'mobile_malware',
      indicators: {
        appPackages: ['com.fake.banking', 'com.suspicious.update'],
        domains: ['malware-apk.com', 'fake-playstore.net']
      },
      description: 'Malicious Android apps disguised as banking tools',
      severity: 'high',
      isActive: true
    }
  ];

  for (const threat of threats) {
    await prisma.threatIntelligence.upsert({
      where: { threatType: threat.threatType },
      update: threat,
      create: threat
    });
  }

  console.log(`✅ Seeded ${threats.length} threat intelligence entries`);
}

async function seedGovernmentIds() {
  console.log('🏛️ Seeding government IDs...');
  
  const governmentIds = [
    {
      idType: 'police',
      idNumber: 'MH2023001',
      name: 'Inspector Rajesh Kumar',
      organization: 'Mumbai Police Cyber Cell',
      isVerified: true,
      verificationDate: new Date('2023-01-15')
    },
    {
      idType: 'police',
      idNumber: 'DL2023045',
      name: 'Inspector Priya Sharma',
      organization: 'Delhi Cyber Police Station',
      isVerified: true,
      verificationDate: new Date('2023-02-20')
    },
    {
      idType: 'cbi',
      idNumber: 'CBI2023008',
      name: 'Senior Investigator Amit Singh',
      organization: 'Central Bureau of Investigation',
      isVerified: true,
      verificationDate: new Date('2023-03-10')
    },
    {
      idType: 'income_tax',
      idNumber: 'IT2023056',
      name: 'Officer Sunita Verma',
      organization: 'Income Tax Department',
      isVerified: true,
      verificationDate: new Date('2023-04-05')
    },
    {
      idType: 'bank',
      idNumber: 'SB2023089',
      name: 'Relationship Manager Raj Patel',
      organization: 'State Bank of India',
      isVerified: true,
      verificationDate: new Date('2023-05-12')
    },
    {
      idType: 'gst',
      idNumber: 'GST2023023',
      name: 'Inspector Vikash Gupta',
      organization: 'GST Department',
      isVerified: true,
      verificationDate: new Date('2023-06-18')
    }
  ];

  for (const govId of governmentIds) {
    await prisma.governmentId.upsert({
      where: { idNumber: govId.idNumber },
      update: govId,
      create: govId
    });
  }

  console.log(`✅ Seeded ${governmentIds.length} government IDs`);
}

async function seedUsers() {
  console.log('👥 Seeding sample users...');
  
  const hashedPassword = await bcrypt.hash('password123', 12);
  
  const users = [
    {
      email: 'admin@cyberraksha.com',
      phone: '9876543210',
      password: hashedPassword,
      firstName: 'Admin',
      lastName: 'User',
      isVerified: true
    },
    {
      email: 'demo@cyberraksha.com',
      phone: '9876543211',
      password: hashedPassword,
      firstName: 'Demo',
      lastName: 'User',
      isVerified: true
    },
    {
      email: 'test@cyberraksha.com',
      phone: '9876543212',
      password: hashedPassword,
      firstName: 'Test',
      lastName: 'User',
      isVerified: true
    }
  ];

  for (const user of users) {
    const createdUser = await prisma.user.upsert({
      where: { email: user.email },
      update: user,
      create: user
    });

    // Create default settings
    await prisma.userSettings.upsert({
      where: { userId: createdUser.id },
      update: {},
      create: {
        userId: createdUser.id,
        enableScamAlerts: true,
        enableEmergencyMode: true,
        enableCallRecording: false,
        autoBlockUnknown: false,
        enableVoiceAI: true,
        language: 'en',
        privacyMode: false
      }
    });
  }

  console.log(`✅ Seeded ${users.length} users`);
}

async function seedEmergencyContacts() {
  console.log('📞 Seeding emergency contacts...');
  
  // Get the first user for emergency contacts
  const user = await prisma.user.findFirst();
  
  if (!user) {
    console.log('⚠️ No users found, skipping emergency contacts');
    return;
  }

  const emergencyContacts = [
    {
      userId: user.id,
      name: 'Mumbai Police Station',
      phone: '100',
      email: 'police@mumbai.gov.in',
      relation: 'Emergency Services'
    },
    {
      userId: user.id,
      name: 'Cyber Crime Helpline',
      phone: '1930',
      email: 'help@cybers cell.gov.in',
      relation: 'Cyber Crime Support'
    },
    {
      userId: user.id,
      name: 'Emergency Contact 1',
      phone: '9988776655',
      email: 'emergency1@example.com',
      relation: 'Family'
    },
    {
      userId: user.id,
      name: 'Emergency Contact 2',
      phone: '9988776656',
      email: 'emergency2@example.com',
      relation: 'Friend'
    }
  ];

  for (const contact of emergencyContacts) {
    await prisma.emergencyContact.create({
      data: contact
    });
  }

  console.log(`✅ Seeded ${emergencyContacts.length} emergency contacts`);
}

// Run the seeding
if (require.main === module) {
  seedDatabase()
    .then(() => {
      console.log('🎉 Database seeding completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Database seeding failed:', error);
      process.exit(1);
    });
}

module.exports = { seedDatabase };