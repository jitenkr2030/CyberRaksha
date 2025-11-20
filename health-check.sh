#!/bin/bash

# CyberRaksha Health Check Script
# This script checks the health of the deployed CyberRaksha application

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

print_status() {
    echo -e "${BLUE}[CHECK]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[OK]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

print_error() {
    echo -e "${RED}[FAIL]${NC} $1"
}

# Default configuration
BACKEND_URL=${BACKEND_URL:-"http://localhost:5000"}
HEALTH_ENDPOINT="/health"
API_BASE="$BACKEND_URL/api"

# Check backend service status
check_backend_service() {
    print_status "Checking backend service..."
    
    if systemctl is-active --quiet cyberraksha-backend; then
        print_success "Backend service is running"
    else
        print_error "Backend service is not running"
        return 1
    fi
}

# Check database connectivity
check_database() {
    print_status "Checking database connectivity..."
    
    if psql -c "SELECT 1;" > /dev/null 2>&1; then
        print_success "Database connection is healthy"
    else
        print_warning "Cannot connect to database (may be normal if using external DB)"
    fi
}

# Check Redis connectivity
check_redis() {
    print_status "Checking Redis connectivity..."
    
    if redis-cli ping > /dev/null 2>&1; then
        print_success "Redis connection is healthy"
    else
        print_warning "Redis is not available (optional for basic functionality)"
    fi
}

# Check HTTP endpoints
check_http_endpoints() {
    print_status "Checking HTTP endpoints..."
    
    # Check health endpoint
    if curl -s -f "$BACKEND_URL$HEALTH_ENDPOINT" > /dev/null; then
        print_success "Health endpoint is responding"
        curl -s "$BACKEND_URL$HEALTH_ENDPOINT" | jq . 2>/dev/null || echo "Health check response received"
    else
        print_error "Health endpoint is not responding"
        return 1
    fi
    
    # Check API endpoints
    API_ENDPOINTS=("/api/auth/test" "/api/scams/test" "/api/ai/test")
    
    for endpoint in "${API_ENDPOINTS[@]}"; do
        if curl -s -f "$API_BASE$(echo $endpoint | sed 's/test//')" > /dev/null 2>&1; then
            print_success "API endpoint $(echo $endpoint | sed 's/test//') is accessible"
        else
            print_warning "API endpoint $(echo $endpoint | sed 's/test//') may not be accessible"
        fi
    done
}

# Check SSL certificate
check_ssl() {
    print_status "Checking SSL certificate..."
    
    if command -v openssl > /dev/null; then
        # Try to check SSL certificate for the domain
        DOMAIN=$(hostname -f)
        if [ "$DOMAIN" != "localhost" ] && [ "$DOMAIN" != "sandbox" ]; then
            if openssl s_client -connect "$DOMAIN:443" -servername "$DOMAIN" < /dev/null 2>/dev/null | grep -q "Verify return code: 0"; then
                print_success "SSL certificate is valid"
            else
                print_warning "SSL certificate may not be properly configured"
            fi
        else
            print_warning "SSL check skipped (using localhost)"
        fi
    else
        print_warning "OpenSSL not available for SSL checking"
    fi
}

# Check disk space
check_disk_space() {
    print_status "Checking disk space..."
    
    USAGE=$(df / | tail -1 | awk '{print $5}' | sed 's/%//')
    if [ "$USAGE" -lt 80 ]; then
        print_success "Disk space is adequate ($USAGE% used)"
    elif [ "$USAGE" -lt 90 ]; then
        print_warning "Disk space is getting low ($USAGE% used)"
    else
        print_error "Disk space is critically low ($USAGE% used)"
    fi
}

# Check memory usage
check_memory() {
    print_status "Checking memory usage..."
    
    if command -v free > /dev/null; then
        MEMORY_USAGE=$(free | grep Mem | awk '{printf "%.1f", $3/$2 * 100.0}')
        if (( $(echo "$MEMORY_USAGE < 80" | bc -l) )); then
            print_success "Memory usage is normal ($MEMORY_USAGE%)"
        elif (( $(echo "$MEMORY_USAGE < 90" | bc -l) )); then
            print_warning "Memory usage is high ($MEMORY_USAGE%)"
        else
            print_error "Memory usage is critical ($MEMORY_USAGE%)"
        fi
    else
        print_warning "Cannot check memory usage"
    fi
}

# Check Nginx status (if installed)
check_nginx() {
    if systemctl list-units --type=service | grep -q nginx.service; then
        print_status "Checking Nginx..."
        if systemctl is-active --quiet nginx; then
            print_success "Nginx is running"
        else
            print_error "Nginx is not running"
            return 1
        fi
    else
        print_status "Nginx is not installed (optional)"
    fi
}

# Check logs for errors
check_logs() {
    print_status "Checking recent error logs..."
    
    if journalctl -u cyberraksha-backend --since "1 hour ago" --priority=err | grep -q "Error"; then
        print_error "Recent errors found in backend logs"
        print_status "Recent error log entries:"
        journalctl -u cyberraksha-backend --since "1 hour ago" --priority=err | tail -5
    else
        print_success "No recent errors in backend logs"
    fi
}

# Generate health report
generate_health_report() {
    local report_file="health-report-$(date +%Y%m%d-%H%M%S).txt"
    
    print_status "Generating health report..."
    
    {
        echo "================================================"
        echo "CyberRaksha Health Report"
        echo "Generated: $(date)"
        echo "================================================"
        echo
        echo "SYSTEM INFORMATION:"
        echo "OS: $(uname -a)"
        echo "Uptime: $(uptime)"
        echo "Disk Usage: $(df -h / | tail -1 | awk '{print $5 " of " $2 " used"}')"
        echo "Memory Usage: $(free -h | grep Mem | awk '{print $3 " of " $2 " used"}')"
        echo
        echo "SERVICES STATUS:"
        echo "Backend Service: $(systemctl is-active cyberraksha-backend)"
        echo "Database: $(if psql -c 'SELECT 1;' > /dev/null 2>&1; then echo 'Connected'; else echo 'Not Available'; fi)"
        echo "Redis: $(if redis-cli ping > /dev/null 2>&1; then echo 'Connected'; else echo 'Not Available'; fi)"
        echo "Nginx: $(if systemctl is-active --quiet nginx; then echo 'Running'; else echo 'Not Available'; fi)"
        echo
        echo "BACKEND ENDPOINTS:"
        curl -s "$BACKEND_URL$HEALTH_ENDPOINT" | jq . 2>/dev/null || curl -s "$BACKEND_URL$HEALTH_ENDPOINT"
        echo
        echo "RECENT ERRORS:"
        journalctl -u cyberraksha-backend --since "1 hour ago" --priority=err 2>/dev/null || echo "No error logs available"
        echo
        echo "================================================"
    } > "$report_file"
    
    print_success "Health report saved to $report_file"
}

# Main health check function
main() {
    echo "================================================"
    echo "  CyberRaksha Health Check"
    echo "  System Status Monitoring"
    echo "================================================"
    echo
    
    local failed_checks=0
    
    # Run all checks
    check_backend_service || ((failed_checks++))
    check_database || true  # Non-critical
    check_redis || true     # Non-critical
    check_http_endpoints || ((failed_checks++))
    check_ssl || true       # Non-critical
    check_disk_space || true
    check_memory || true
    check_nginx || true     # Non-critical
    check_logs || true      # Non-critical
    
    echo
    echo "================================================"
    
    if [ $failed_checks -eq 0 ]; then
        print_success "All critical health checks passed!"
        echo "✅ CyberRaksha is running healthy and ready to protect users"
    else
        print_error "$failed_checks critical health check(s) failed"
        echo "⚠️  Please review the issues above and take corrective action"
    fi
    
    generate_health_report
    
    echo "================================================"
    echo "For detailed information, check the generated health report"
    echo "For real-time monitoring: sudo journalctl -u cyberraksha-backend -f"
    echo "================================================"
    
    return $failed_checks
}

# Handle command line arguments
case "${1:-check}" in
    "check"|"")
        main
        ;;
    "status")
        systemctl status cyberraksha-backend
        ;;
    "logs")
        journalctl -u cyberraksha-backend -f
        ;;
    "restart")
        sudo systemctl restart cyberraksha-backend
        print_success "Backend service restarted"
        ;;
    "stop")
        sudo systemctl stop cyberraksha-backend
        print_success "Backend service stopped"
        ;;
    "start")
        sudo systemctl start cyberraksha-backend
        print_success "Backend service started"
        ;;
    "help"|"-h"|"--help")
        echo "CyberRaksha Health Check Script"
        echo
        echo "Usage: $0 [command]"
        echo
        echo "Commands:"
        echo "  check    Run full health check (default)"
        echo "  status   Show service status"
        echo "  logs     Show real-time logs"
        echo "  restart  Restart backend service"
        echo "  stop     Stop backend service"
        echo "  start    Start backend service"
        echo "  help     Show this help message"
        echo
        ;;
    *)
        print_error "Unknown command: $1"
        echo "Use '$0 help' for usage information"
        exit 1
        ;;
esac