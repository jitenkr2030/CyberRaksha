#!/bin/bash

# CyberRaksha - Complete Setup and Deployment Script
# This script sets up the entire CyberRaksha application

set -e  # Exit on any error

echo "🚀 CyberRaksha - India's Digital Safety Shield"
echo "=============================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
check_node() {
    print_status "Checking Node.js installation..."
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js v18 or higher."
        exit 1
    fi
    
    NODE_VERSION=$(node --version | cut -d'v' -f2)
    REQUIRED_VERSION="18.0.0"
    
    if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" = "$REQUIRED_VERSION" ]; then
        print_success "Node.js version $NODE_VERSION is compatible"
    else
        print_error "Node.js version $NODE_VERSION is too old. Please upgrade to v18 or higher."
        exit 1
    fi
}

# Check if PostgreSQL is installed
check_postgres() {
    print_status "Checking PostgreSQL installation..."
    if ! command -v psql &> /dev/null; then
        print_warning "PostgreSQL is not installed. Please install PostgreSQL v13 or higher."
        print_status "Installation commands:"
        print_status "  Ubuntu/Debian: sudo apt install postgresql postgresql-contrib"
        print_status "  macOS: brew install postgresql"
        print_status "  Windows: Download from https://www.postgresql.org/download/"
        exit 1
    fi
    
    PG_VERSION=$(psql --version | awk '{print $3}' | cut -d' ' -f1)
    print_success "PostgreSQL version $PG_VERSION is installed"
}

# Setup database
setup_database() {
    print_status "Setting up database..."
    
    # Get database credentials
    read -p "Enter PostgreSQL username [postgres]: " DB_USER
    DB_USER=${DB_USER:-postgres}
    
    read -p "Enter database name [cyber_raksha_db]: " DB_NAME
    DB_NAME=${DB_NAME:-cyber_raksha_db}
    
    read -s -p "Enter PostgreSQL password: " DB_PASSWORD
    echo ""
    
    # Create database
    print_status "Creating database..."
    PGPASSWORD=$DB_PASSWORD createdb -h localhost -U $DB_USER -p 5432 $DB_NAME
    
    print_success "Database $DB_NAME created successfully"
}

# Setup backend
setup_backend() {
    print_status "Setting up backend..."
    
    cd backend
    
    # Install dependencies
    print_status "Installing backend dependencies..."
    npm install
    
    # Create environment file
    print_status "Creating environment configuration..."
    cp .env.example .env
    
    # Update environment variables
    sed -i.bak "s/postgresql:\/\/username:password@localhost:5432\/cyber_raksha_db/postgresql:\/\/$DB_USER:$DB_PASSWORD@localhost:5432\/$DB_NAME/" .env
    sed -i.bak "s/cyber-raksha-secret-key/$(openssl rand -base64 32)/" .env
    
    # Install Prisma
    print_status "Setting up Prisma..."
    npx prisma generate
    
    # Run migrations
    print_status "Running database migrations..."
    npx prisma migrate dev --name init
    
    # Seed database
    print_status "Seeding database with initial data..."
    npm run seed
    
    cd ..
    print_success "Backend setup completed"
}

# Setup frontend
setup_frontend() {
    print_status "Setting up frontend..."
    
    # Install dependencies
    print_status "Installing frontend dependencies..."
    npm install
    
    # Setup Android-specific dependencies if on Android
    if [[ "$OSTYPE" == "linux-gnu"* ]] || [[ "$OSTYPE" == "darwin"* ]]; then
        print_status "Installing additional Android dependencies..."
        cd android && ./gradlew wrapper --gradle-version=8.0.1 && cd ..
    fi
    
    print_success "Frontend setup completed"
}

# Build applications
build_backend() {
    print_status "Building backend..."
    cd backend
    
    # Build production version
    npm run build
    
    cd ..
    print_success "Backend build completed"
}

build_frontend() {
    print_status "Building frontend..."
    
    # Build for production
    npm run build:android
    
    print_success "Frontend build completed"
}

# Start development servers
start_dev() {
    print_status "Starting development servers..."
    
    # Start backend
    print_status "Starting backend server..."
    cd backend
    npm run dev &
    BACKEND_PID=$!
    cd ..
    
    # Wait for backend to start
    sleep 5
    
    # Test backend connection
    print_status "Testing backend connection..."
    if curl -s http://localhost:5000/health > /dev/null; then
        print_success "Backend is running on http://localhost:5000"
    else
        print_warning "Backend connection failed. Please check logs."
    fi
    
    # Start frontend
    print_status "Starting React Native Metro server..."
    npm start &
    FRONTEND_PID=$!
    
    print_success "Development servers started!"
    print_status "Backend API: http://localhost:5000"
    print_status "React Native Metro: http://localhost:8081"
    print_status ""
    print_status "Press Ctrl+C to stop all servers"
    
    # Wait for user interruption
    trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT
    wait
}

# Create production Docker setup
create_docker_setup() {
    print_status "Creating Docker setup for production..."
    
    # Create Dockerfile for backend
    cat > backend/Dockerfile << EOF
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npx prisma generate
RUN npm run build

EXPOSE 5000

CMD ["npm", "start"]
EOF

    # Create Dockerfile for frontend
    cat > Dockerfile << EOF
FROM node:18-alpine as builder

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build:android

FROM alpine:latest
WORKDIR /app
COPY --from=builder /app/android/app/build/outputs/apk/release/app-release.apk ./
EXPOSE 8081

CMD ["sh", "-c", "echo 'APK built and ready for distribution'"]
EOF

    # Create docker-compose.yml
    cat > docker-compose.yml << EOF
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    environment:
      POSTGRES_DB: cyber_raksha_db
      POSTGRES_USER: cyberraksha
      POSTGRES_PASSWORD: \${DB_PASSWORD}
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "5000:5000"
    environment:
      - DATABASE_URL=postgresql://cyberraksha:\${DB_PASSWORD}@postgres:5432/cyber_raksha_db
      - REDIS_URL=redis://redis:6379
      - JWT_SECRET=\${JWT_SECRET}
    depends_on:
      - postgres
      - redis

volumes:
  postgres_data:
  redis_data:
EOF

    print_success "Docker setup created successfully"
}

# Generate deployment scripts
create_deployment_scripts() {
    print_status "Creating deployment scripts..."
    
    # AWS deployment script
    cat > deploy-aws.sh << 'EOF'
#!/bin/bash
# AWS Deployment Script for CyberRaksha

echo "🚀 Deploying CyberRaksha to AWS..."

# Configure AWS CLI
aws configure set region ap-south-1

# Deploy backend to Elastic Beanstalk
echo "Deploying backend..."
cd backend
eb init cyber-raksha-backend --platform node.js
eb create cyber-raksha-backend-prod
eb deploy

# Deploy database (RDS)
echo "Setting up RDS PostgreSQL..."
aws rds create-db-instance \
    --db-instance-identifier cyberraksha-db \
    --db-instance-class db.t3.micro \
    --engine postgres \
    --master-username cyberraksha \
    --master-user-password $DB_PASSWORD \
    --allocated-storage 20 \
    --vpc-security-group-ids sg-xxxxxxxx

echo "AWS deployment initiated!"
EOF

    # Android deployment script
    cat > deploy-android.sh << 'EOF'
#!/bin/bash
# Android Deployment Script for CyberRaksha

echo "📱 Building Android APK..."

cd android
./gradlew assembleRelease

echo "APK built successfully!"
echo "Location: android/app/build/outputs/apk/release/app-release.apk"
EOF

    # Make scripts executable
    chmod +x deploy-aws.sh
    chmod +x deploy-android.sh
    
    print_success "Deployment scripts created successfully"
}

# Main menu
show_menu() {
    echo ""
    echo "CyberRaksha Setup Menu"
    echo "======================"
    echo "1. Full Setup (Database + Backend + Frontend)"
    echo "2. Backend Setup Only"
    echo "3. Frontend Setup Only"
    echo "4. Development Mode (Start servers)"
    echo "5. Production Build"
    echo "6. Docker Setup"
    echo "7. Deployment Scripts"
    echo "8. Exit"
    echo ""
    read -p "Choose an option [1-8]: " choice
    echo ""
    
    case $choice in
        1)
            check_node
            check_postgres
            setup_database
            setup_backend
            setup_frontend
            print_success "Full setup completed!"
            ;;
        2)
            setup_backend
            ;;
        3)
            setup_frontend
            ;;
        4)
            start_dev
            ;;
        5)
            build_backend
            build_frontend
            ;;
        6)
            create_docker_setup
            ;;
        7)
            create_deployment_scripts
            ;;
        8)
            print_status "Goodbye! Stay safe online! 🛡️"
            exit 0
            ;;
        *)
            print_error "Invalid option. Please choose 1-8."
            show_menu
            ;;
    esac
}

# Main execution
main() {
    print_status "Starting CyberRaksha setup..."
    
    # Check if we're in the right directory
    if [ ! -f "README.md" ] || ! grep -q "CyberRaksha" README.md; then
        print_error "Please run this script from the CyberRaksha root directory"
        exit 1
    fi
    
    # Check if package.json exists
    if [ ! -f "package.json" ]; then
        print_error "package.json not found. Please ensure you're in the correct directory."
        exit 1
    fi
    
    # Show menu
    while true; do
        show_menu
        echo ""
        read -p "Setup another option? (y/n): " continue_choice
        case $continue_choice in
            [Yy]* ) echo "" ;;
            [Nn]* ) 
                print_success "Setup completed! Thank you for using CyberRaksha! 🛡️"
                exit 0
                ;;
            * ) echo "Please answer y or n." ;;
        esac
    done
}

# Run main function
main