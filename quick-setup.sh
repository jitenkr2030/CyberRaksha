#!/bin/bash

# 🚀 CyberRaksha Quick Setup Script
# This script installs all dependencies and gets you ready to test

echo "🚀 CyberRaksha Quick Setup"
echo "=========================="
echo ""

# Color codes
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

# Function to print status
print_status() {
    echo -e "${GREEN}✅ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

print_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    print_error "package.json not found. Please run this script from the CyberRaksha app root directory."
    exit 1
fi

print_status "Found CyberRaksha application structure"
echo ""

# Install backend dependencies
echo "🔧 Installing Backend Dependencies..."
echo "====================================="
cd backend

if npm install; then
    print_status "Backend dependencies installed successfully"
else
    print_error "Failed to install backend dependencies"
    exit 1
fi

cd ..
echo ""

# Install frontend dependencies
echo "📱 Installing Frontend Dependencies..."
echo "======================================"

if npm install; then
    print_status "Frontend dependencies installed successfully"
else
    print_error "Failed to install frontend dependencies"
    exit 1
fi

echo ""

# iOS setup (macOS only)
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "🍎 iOS Setup (macOS detected)"
    echo "============================="
    
    if command -v xcodebuild >/dev/null 2>&1; then
        if command -v pod >/dev/null 2>&1; then
            print_status "CocoaPods is already installed"
        else
            print_warning "CocoaPods not found. Installing..."
            sudo gem install cocoapods
            
            if command -v pod >/dev/null 2>&1; then
                print_status "CocoaPods installed successfully"
            else
                print_warning "Failed to install CocoaPods. iOS development may require manual setup."
            fi
        fi
        
        if [ -f "ios/Podfile" ]; then
            echo "Installing iOS dependencies..."
            cd ios
            if pod install; then
                print_status "iOS dependencies installed successfully"
            else
                print_warning "Failed to install iOS dependencies"
            fi
            cd ..
        else
            print_warning "iOS Podfile not found"
        fi
    else
        print_warning "Xcode not found. iOS development requires Xcode command line tools."
    fi
    echo ""
fi

# Android setup check
echo "🤖 Android Setup Check"
echo "======================"
if command -v java >/dev/null 2>&1; then
    print_status "Java is installed"
else
    print_warning "Java not found. Android development requires Java 11+"
fi

if [ -d "android" ]; then
    print_status "Android directory found"
else
    print_error "Android directory not found"
fi

echo ""

# Database setup reminder
echo "🗄️  Database Setup Reminder"
echo "==========================="
print_warning "Before testing, you'll need to:"
echo "1. Set up PostgreSQL database"
echo "2. Update DATABASE_URL in backend/.env"
echo "3. Run: cd backend && npm run migrate"
echo "4. Run: cd backend && npm run seed"
echo ""

# Environment check
echo "🔑 Environment Check"
echo "===================="
if [ -f "backend/.env" ]; then
    print_status ".env file exists"
    
    # Check for essential API keys
    essential_keys=("OPENAI_API_KEY" "TWILIO_ACCOUNT_SID" "REDIS_URL")
    missing_keys=()
    
    for key in "${essential_keys[@]}"; do
        if grep -q "^$key=" backend/.env && ! grep -q "^$key=\s*$" backend/.env; then
            print_status "$key is configured"
        else
            missing_keys+=("$key")
        fi
    done
    
    if [ ${#missing_keys[@]} -gt 0 ]; then
        echo ""
        print_warning "Missing or empty API keys:"
        for key in "${missing_keys[@]}"; do
            echo "  - $key"
        done
        echo ""
        echo "Get these keys from:"
        echo "• OpenAI: https://platform.openai.com/api-keys"
        echo "• Twilio: https://www.twilio.com/console"
        echo "• Redis: https://redis.com/try-free/"
    fi
else
    print_error ".env file not found"
fi

echo ""

# Test run
echo "🧪 Testing Installation"
echo "======================="

# Test backend
echo "Testing backend..."
cd backend
if npm list >/dev/null 2>&1; then
    print_status "Backend dependencies are valid"
else
    print_error "Backend dependencies are invalid"
fi

cd ..

# Test frontend
echo "Testing frontend..."
if npm list >/dev/null 2>&1; then
    print_status "Frontend dependencies are valid"
else
    print_error "Frontend dependencies are invalid"
fi

echo ""

# Success message
echo "🎉 Setup Complete!"
echo "=================="
echo ""
echo "Next steps to test your app:"
echo ""
echo "1️⃣  Start the backend:"
echo "   cd backend && npm run dev"
echo ""
echo "2️⃣  Start the mobile app (in another terminal):"
echo "   npm start"
echo ""
echo "3️⃣  Test on device:"
echo "   npm run ios      # iOS simulator"
echo "   npm run android  # Android emulator"
echo ""
echo "4️⃣  When ready for production:"
echo "   bash deploy-production.sh"
echo ""
echo "📖 Full deployment guide: PRODUCTION_LAUNCH_GUIDE.md"
echo "🔍 Run setup check: bash verify-setup.sh"
echo ""
print_status "CyberRaksha is ready to protect millions! 🛡️🇮🇳"
