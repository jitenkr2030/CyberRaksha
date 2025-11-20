# CyberRaksha - India's Digital Safety Shield

## 📱 Full-Stack Mobile Application with AI-Powered Scam Detection

**CyberRaksha** is a comprehensive mobile application designed to protect Indian users from digital scams, fraud attempts, and cyber threats. It features real-time AI analysis, emergency protection systems, and a comprehensive scam database.

## 🌟 Key Features

### 🧠 AI-Powered Protection
- **Real-time Call Analysis**: AI monitors calls for scam patterns
- **Voice Pattern Recognition**: Detects suspicious speech patterns
- **Risk Scoring**: Provides instant risk assessment for calls and messages
- **Pattern Learning**: AI continuously learns from new scam reports

### 🛡️ Digital Arrest Protection
- **Fake Police Detection**: Identifies impersonation attempts
- **Government ID Verification**: Verify legitimate authority figures
- **Emergency Response**: One-tap emergency protection mode
- **Real-time Guidance**: Step-by-step protection instructions

### 📊 Comprehensive Monitoring
- **Scam Database**: 3+ crore verified scam reports
- **Threat Intelligence**: Real-time threat updates
- **Device Security**: Spyware and malware detection
- **Financial Protection**: Transaction safety analysis

### 🚨 Emergency Features
- **Panic Button**: Instantly activates protection mode
- **Emergency Contacts**: Automated alert system
- **Helpline Integration**: Direct connection to authorities
- **Real-time Alerts**: Instant notification system

## 🏗️ Architecture Overview

### Frontend (React Native)
- **Platform**: Cross-platform mobile development
- **UI Framework**: React Native with custom components
- **Navigation**: React Navigation for seamless user experience
- **Real-time**: WebSocket integration for live updates
- **Background Services**: Continuous monitoring and protection

### Backend (Node.js + PostgreSQL)
- **API Framework**: Express.js with RESTful endpoints
- **Database**: PostgreSQL with Prisma ORM
- **AI Services**: Integrated AI models for scam detection
- **Real-time**: Socket.io for live communication
- **Security**: JWT authentication and rate limiting

### AI & Machine Learning
- **Natural Language Processing**: Analyzes call content and text
- **Pattern Recognition**: Identifies scam signatures
- **Risk Assessment**: Calculates threat levels
- **Continuous Learning**: Updates models with new data

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher)
- PostgreSQL (v13 or higher)
- React Native CLI
- Android Studio / Xcode (for mobile development)

### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd cyber-raksha-app/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Set up PostgreSQL database**
   ```bash
   # Create database
   createdb cyber_raksha_db
   
   # Run migrations
   npx prisma migrate dev
   
   # Seed initial data
   npm run seed
   ```

5. **Start the backend server**
   ```bash
   npm run dev
   ```
   Backend will be available at `http://localhost:5000`

### Frontend Setup

1. **Navigate to app directory**
   ```bash
   cd cyber-raksha-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start React Native Metro server**
   ```bash
   npm start
   ```

4. **Run on Android**
   ```bash
   npm run android
   ```

5. **Run on iOS**
   ```bash
   npm run ios
   ```

## 🔧 Configuration

### Environment Variables (Backend)

Create `.env` file in backend directory:

```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/cyber_raksha_db"

# JWT Security
JWT_SECRET="your-super-secret-jwt-key"

# Server
PORT=5000
NODE_ENV="development"

# External APIs
OPENAI_API_KEY="your-openai-api-key"
TWILIO_ACCOUNT_SID="your-twilio-sid"
TWILIO_AUTH_TOKEN="your-twilio-token"

# Notifications
FIREBASE_PROJECT_ID="your-firebase-project"
```

### Database Schema

The application uses the following main entities:
- **Users**: User accounts and profiles
- **ScamNumbers**: Verified scam phone numbers
- **ScamReports**: User-submitted scam reports
- **ThreatIntelligence**: Real-time threat data
- **SafetyReports**: User safety statistics
- **EmergencyContacts**: Emergency contact management

## 📱 Application Screens

### Home Dashboard
- **Safety Score**: Real-time safety rating
- **Quick Actions**: Rapid access to key features
- **Recent Threats**: Latest security alerts
- **Emergency Button**: Instant protection activation

### AI Analysis Center
- **Phone Analysis**: Check number safety
- **Website Scanner**: Verify website legitimacy
- **Call Content Analysis**: AI-powered transcript analysis
- **Risk Assessment**: Comprehensive threat evaluation

### Emergency Protection
- **Panic Mode**: Emergency protection activation
- **Helplines**: Direct access to authorities
- **Digital Arrest Guide**: Step-by-step protection guide
- **ID Verification**: Government ID authenticity check

### Scam Database
- **Search Functionality**: Find known scams
- **Real-time Updates**: Latest scam reports
- **Risk Indicators**: Visual threat levels
- **Community Reports**: User-generated content

## 🤖 AI Features

### Call Analysis
```javascript
// Example AI analysis
const analysis = await analyzeCallContent(transcript, phoneNumber);
// Returns:
// {
//   riskScore: 92,
//   riskLevel: "high",
//   scamType: "Digital Arrest",
//   confidence: 88,
//   findings: ["Aadhaar reference", "Police impersonation"]
// }
```

### Risk Scoring Algorithm
- **Base Score**: 20 points for unknown numbers
- **Pattern Analysis**: VoIP detection, number structure
- **Community Reports**: User verification history
- **AI Confidence**: Machine learning accuracy

### Threat Intelligence
- **Real-time Updates**: Hourly threat database updates
- **Pattern Recognition**: New scam signature detection
- **Geographic Analysis**: Regional threat mapping
- **Temporal Patterns**: Time-based threat analysis

## 🔒 Security Features

### Authentication
- **JWT Tokens**: Secure session management
- **Password Hashing**: bcrypt with 12 rounds
- **Rate Limiting**: API abuse prevention
- **Input Validation**: Joi schema validation

### Data Protection
- **Encryption**: Sensitive data encryption
- **Secure Storage**: Encrypted local storage
- **API Security**: HTTPS enforcement
- **CORS Protection**: Cross-origin request security

### Privacy Controls
- **Anonymous Reporting**: Optional anonymous scam reports
- **Data Minimization**: Only necessary data collection
- **User Consent**: Clear permission requests
- **Data Retention**: Automatic data cleanup

## 📊 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/change-password` - Change password

### Scam Analysis
- `POST /api/scams/check-phone` - Check phone number risk
- `POST /api/scams/report` - Report a new scam
- `GET /api/scams/search?q=query` - Search scam database
- `POST /api/scams/analyze-website` - Analyze website safety

### AI Analysis
- `POST /api/ai/analyze-call` - Analyze call content
- `GET /api/ai/insights` - Get AI insights
- `GET /api/ai/realtime-risk` - Real-time risk assessment

### Emergency
- `POST /api/emergency/panic-mode` - Activate panic mode
- `POST /api/emergency/send-alert` - Send emergency alert
- `POST /api/emergency/verify-id` - Verify government ID

## 🧪 Testing

### Backend Testing
```bash
cd backend
npm test
```

### Frontend Testing
```bash
cd cyber-raksha-app
npm test
```

### API Testing
```bash
# Using curl
curl -X POST http://localhost:5000/api/scams/check-phone \
  -H "Content-Type: application/json" \
  -d '{"phoneNumber": "9876543210"}'
```

## 🚀 Deployment

### Backend Deployment (AWS)
1. **Set up RDS PostgreSQL**
2. **Deploy with Docker**
3. **Configure Environment Variables**
4. **Set up Load Balancer**
5. **Enable Auto Scaling**

### Frontend Deployment
1. **Build Release APK/IPA**
2. **Publish to App Store/Play Store**
3. **Configure Push Notifications**
4. **Set up Analytics**

### CI/CD Pipeline
```yaml
# Example GitHub Actions workflow
name: Deploy CyberRaksha
on:
  push:
    branches: [main]
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - name: Deploy Backend
        run: ./deploy-backend.sh
      - name: Deploy Mobile App
        run: ./deploy-mobile.sh
```

## 📈 Monitoring & Analytics

### Performance Metrics
- **Response Times**: API performance monitoring
- **User Engagement**: App usage analytics
- **Threat Detection**: Scam detection accuracy
- **System Health**: Server monitoring

### Business Intelligence
- **User Growth**: Registration and active users
- **Feature Usage**: Most used features
- **Geographic Distribution**: User location analysis
- **Threat Trends**: Scam pattern evolution

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

### Development Guidelines
- Follow ESLint configuration
- Write unit tests for new features
- Update documentation
- Follow semantic versioning

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

### Documentation
- [API Documentation](./docs/api.md)
- [User Guide](./docs/user-guide.md)
- [Developer Guide](./docs/developer-guide.md)

### Community
- **Discord**: [CyberRaksha Community](https://discord.gg/cyberraksha)
- **GitHub Issues**: Report bugs and feature requests
- **Email**: support@cyberraksha.com

### Emergency Contact
- **Cyber Crime Helpline**: 1930
- **Police Emergency**: 100
- **General Emergency**: 112

## 🏆 Acknowledgments

- **National Cyber Crime Portal** for threat intelligence
- **Reserve Bank of India** for banking fraud patterns
- **Indian Police Forces** for scam reporting data
- **Open Source Community** for security tools and libraries

---

**Built with ❤️ for a safer digital India**

*CyberRaksha - Protecting millions from digital threats, one call at a time.*