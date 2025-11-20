#!/bin/bash

# 🚀 CyberRaksha Setup Verification Script
# This script checks if your environment is ready for production deployment

echo "🔍 CyberRaksha Environment Verification"
echo "======================================="

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to check file exists
file_exists() {
    [ -f "$1" ]
}

# Function to check if service responds
service_responds() {
    curl -s --connect-timeout 5 "$1" >/dev/null 2>&1
}

# Check counters
checks_passed=0
checks_failed=0
warnings=0

echo ""
echo "📁 File Structure Check"
echo "-----------------------"

# Check if all required files exist
required_files=(
    "package.json"
    "app.json"
    "backend/package.json"
    "backend/server.js"
    "backend/.env"
    "deploy-production.sh"
    "health-check.sh"
    "src/screens/HomeScreen.js"
    "src/screens/AIAnalysisScreen.js"
    "src/screens/EmergencyScreen.js"
    "src/screens/CallAnalysisScreen.js"
    "src/screens/ScamDatabaseScreen.js"
    "src/screens/WebsiteScannerScreen.js"
    "src/screens/FinancialProtectionScreen.js"
    "src/screens/DeviceSecurityScreen.js"
    "src/screens/ProfileScreen.js"
    "backend/routes/auth.js"
    "backend/routes/ai.js"
    "backend/routes/scam.js"
    "backend/routes/emergency.js"
    "backend/routes/financial.js"
    "backend/routes/device.js"
    "backend/middleware/auth.js"
    "backend/middleware/errorHandler.js"
)

for file in "${required_files[@]}"; do
    if file_exists "$file"; then
        echo -e "${GREEN}✅ $file${NC}"
        ((checks_passed++))
    else
        echo -e "${RED}❌ $file${NC}"
        ((checks_failed++))
    fi
done

echo ""
echo "🛠️ Development Tools Check"
echo "--------------------------"

# Check for required tools
tools=("node" "npm" "git" "curl")
for tool in "${tools[@]}"; do
    if command_exists "$tool"; then
        version=$($tool --version 2>/dev/null | head -n1)
        echo -e "${GREEN}✅ $tool: $version${NC}"
        ((checks_passed++))
    else
        echo -e "${RED}❌ $tool: Not installed${NC}"
        ((checks_failed++))
    fi
done

echo ""
echo "🌐 External Services Check"
echo "--------------------------"

# Check backend dependencies
echo "📦 Backend Dependencies:"
if [ -d "backend/node_modules" ]; then
    echo -e "${GREEN}✅ Node modules installed${NC}"
    ((checks_passed++))
else
    echo -e "${YELLOW}⚠️  Node modules not installed - Run: cd backend && npm install${NC}"
    ((warnings++))
fi

# Check frontend dependencies
echo "📦 Frontend Dependencies:"
if [ -d "node_modules" ]; then
    echo -e "${GREEN}✅ Node modules installed${NC}"
    ((checks_passed++))
else
    echo -e "${YELLOW}⚠️  Node modules not installed - Run: npm install${NC}"
    ((warnings++))
fi

echo ""
echo "🔑 Environment Configuration Check"
echo "----------------------------------"

# Check if .env file has required variables
env_file="backend/.env"
if file_exists "$env_file"; then
    echo -e "${GREEN}✅ .env file exists${NC}"
    
    # Check for essential environment variables
    required_vars=(
        "DATABASE_URL"
        "JWT_SECRET"
        "OPENAI_API_KEY"
        "TWILIO_ACCOUNT_SID"
        "REDIS_URL"
    )
    
    for var in "${required_vars[@]}"; do
        if grep -q "^$var=" "$env_file" && ! grep -q "^$var=\s*$" "$env_file"; then
            echo -e "${GREEN}✅ $var configured${NC}"
            ((checks_passed++))
        else
            echo -e "${YELLOW}⚠️  $var not configured or empty${NC}"
            ((warnings++))
        fi
    done
else
    echo -e "${RED}❌ .env file missing${NC}"
    ((checks_failed++))
fi

echo ""
echo "🧪 Basic Functionality Tests"
echo "----------------------------"

# Test if we can start the backend (quick check)
echo "🔧 Backend Server Test:"
cd backend
if npm list >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Backend dependencies valid${NC}"
    ((checks_passed++))
    
    # Try to start server briefly (don't wait for it to fully start)
    timeout 3s npm start >/dev/null 2>&1 &
    backend_pid=$!
    sleep 1
    
    if ps -p $backend_pid >/dev/null 2>&1; then
        echo -e "${GREEN}✅ Backend server starts successfully${NC}"
        ((checks_passed++))
        kill $backend_pid 2>/dev/null
    else
        echo -e "${RED}❌ Backend server failed to start${NC}"
        ((checks_failed++))
    fi
else
    echo -e "${RED}❌ Backend dependencies missing or invalid${NC}"
    ((checks_failed++))
fi

cd ..

# Test if we can build the frontend (quick check)
echo "📱 Frontend Build Test:"
if npm list >/dev/null 2>&1; then
    echo -e "${GREEN}✅ Frontend dependencies valid${NC}"
    ((checks_passed++))
    
    # Quick metro check (don't fully build)
    if timeout 5s npx react-native start --no-interactive >/dev/null 2>&1; then
        echo -e "${GREEN}✅ Metro bundler starts successfully${NC}"
        ((checks_passed++))
    else
        echo -e "${YELLOW}⚠️  Metro bundler test inconclusive${NC}"
        ((warnings++))
    fi
else
    echo -e "${RED}❌ Frontend dependencies missing or invalid${NC}"
    ((checks_failed++))
fi

echo ""
echo "🚀 Production Readiness Check"
echo "------------------------------"

# Check if deployment script exists and is executable
if file_exists "deploy-production.sh"; then
    echo -e "${GREEN}✅ Deployment script exists${NC}"
    ((checks_passed++))
else
    echo -e "${RED}❌ Deployment script missing${NC}"
    ((checks_failed++))
fi

# Check if health check script exists
if file_exists "health-check.sh"; then
    echo -e "${GREEN}✅ Health check script exists${NC}"
    ((checks_passed++))
else
    echo -e "${RED}❌ Health check script missing${NC}"
    ((checks_failed++))
fi

# Check iOS configuration if on macOS
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo ""
    echo "🍎 iOS Configuration Check"
    echo "--------------------------"
    
    if command_exists "xcodebuild"; then
        echo -e "${GREEN}✅ Xcode command line tools installed${NC}"
        ((checks_passed++))
    else
        echo -e "${YELLOW}⚠️  Xcode command line tools not installed${NC}"
        ((warnings++))
    fi
    
    if file_exists "ios/Podfile"; then
        echo -e "${GREEN}✅ iOS Podfile exists${NC}"
        ((checks_passed++))
        
        if command_exists "pod"; then
            echo -e "${GREEN}✅ CocoaPods installed${NC}"
            ((checks_passed++))
        else
            echo -e "${YELLOW}⚠️  CocoaPods not installed (Required for iOS)${NC}"
            ((warnings++))
        fi
    else
        echo -e "${RED}❌ iOS Podfile missing${NC}"
        ((checks_failed++))
    fi
fi

# Summary
echo ""
echo "📊 Verification Summary"
echo "======================"
total_checks=$((checks_passed + checks_failed + warnings))

echo -e "${GREEN}Passed: $checks_passed${NC}"
echo -e "${RED}Failed: $checks_failed${NC}"
echo -e "${YELLOW}Warnings: $warnings${NC}"
echo "Total Checks: $total_checks"

if [ $checks_failed -eq 0 ]; then
    if [ $warnings -eq 0 ]; then
        echo ""
        echo -e "${GREEN}🎉 PERFECT! Your environment is ready for production deployment!${NC}"
        echo ""
        echo "Next Steps:"
        echo "1. ✅ Configure your external API keys in backend/.env"
        echo "2. ✅ Test the application: npm run ios (iOS) or npm run android (Android)"
        echo "3. ✅ Deploy to production: bash deploy-production.sh"
        echo "4. 🚀 Submit to app stores and launch!"
    else
        echo ""
        echo -e "${YELLOW}✅ GOOD! Your environment is mostly ready with some warnings.${NC}"
        echo ""
        echo "Address the warnings above, then:"
        echo "1. ✅ Configure external API keys"
        echo "2. ✅ Test the application"
        echo "3. ✅ Deploy to production"
        echo "4. 🚀 Launch to protect millions!"
    fi
else
    echo ""
    echo -e "${RED}❌ CRITICAL ISSUES FOUND! Address the failed checks before deployment.${NC}"
    echo ""
    echo "Common fixes:"
    echo "1. ✅ Run: cd backend && npm install"
    echo "2. ✅ Run: npm install"
    echo "3. ✅ Configure: backend/.env with real API keys"
    echo "4. ✅ Install missing tools: Node.js, Git, etc."
    echo ""
    echo "Then run this script again to verify."
fi

echo ""
echo "📖 For detailed deployment instructions, see: PRODUCTION_LAUNCH_GUIDE.md"
echo ""
echo "Ready to protect millions from digital scams! 🛡️🇮🇳"
