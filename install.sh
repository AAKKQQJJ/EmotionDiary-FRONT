#!/bin/bash

# =============== 감정일기 웹서버 자동 설치 스크립트 ===============

set -e  # 에러 발생 시 스크립트 중단

echo "🚀 감정일기 웹서버 설치를 시작합니다..."

# Node.js 버전 확인
check_nodejs() {
    echo "📋 Node.js 버전 확인 중..."
    if ! command -v node &> /dev/null; then
        echo "❌ Node.js가 설치되지 않았습니다."
        echo "   https://nodejs.org 에서 Node.js 18+ 를 설치해주세요."
        exit 1
    fi

    NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$NODE_VERSION" -lt 18 ]; then
        echo "❌ Node.js 18 이상이 필요합니다. 현재 버전: $(node -v)"
        exit 1
    fi
    
    echo "✅ Node.js 버전: $(node -v)"
}

# 패키지 설치
install_packages() {
    echo "📦 패키지 설치 중..."
    npm install
    echo "✅ 패키지 설치 완료"
}

# 환경 변수 설정
setup_environment() {
    echo "⚙️ 환경 변수 설정 중..."
    
    if [ ! -f .env ]; then
        cp env.example .env
        echo "📄 .env 파일이 생성되었습니다."
        echo "⚠️  .env 파일을 편집하여 WAS_HOST와 WAS_PORT를 설정해주세요."
    else
        echo "✅ .env 파일이 이미 존재합니다."
    fi
}

# 로그 디렉토리 생성
create_directories() {
    echo "📁 디렉토리 설정 중..."
    mkdir -p logs
    echo "✅ 로그 디렉토리 생성 완료"
}

# PM2 설치 확인
check_pm2() {
    echo "🔧 PM2 확인 중..."
    if ! command -v pm2 &> /dev/null; then
        echo "📦 PM2 설치 중..."
        npm install -g pm2
        echo "✅ PM2 설치 완료"
    else
        echo "✅ PM2가 이미 설치되어 있습니다: $(pm2 -v)"
    fi
}

# 권한 확인
check_permissions() {
    echo "🔐 권한 확인 중..."
    
    # 포트 80은 root 권한 필요
    PORT=${PORT:-80}
    if [ "$PORT" -eq 80 ] && [ "$EUID" -ne 0 ]; then
        echo "⚠️  포트 80을 사용하려면 root 권한이 필요합니다."
        echo "   다음 중 하나를 선택하세요:"
        echo "   1. sudo 로 스크립트 실행"
        echo "   2. 다른 포트 사용: PORT=3000 ./install.sh"
        echo "   3. PM2 사용: npm run pm2-start"
    fi
}

# WAS 서버 연결 테스트
test_was_connection() {
    echo "🔍 WAS 서버 연결 테스트 중..."
    
    # .env에서 WAS 설정 읽기
    if [ -f .env ]; then
        source .env
        WAS_URL="http://${WAS_HOST:-localhost}:${WAS_PORT:-8080}/api/health"
        
        echo "📡 테스트 URL: $WAS_URL"
        
        if curl -s -f "$WAS_URL" > /dev/null 2>&1; then
            echo "✅ WAS 서버 연결 성공"
        else
            echo "⚠️  WAS 서버 연결 실패: $WAS_URL"
            echo "   WAS 서버가 실행 중인지 확인해주세요."
        fi
    else
        echo "⚠️  .env 파일이 없어 WAS 연결 테스트를 건너뜁니다."
    fi
}

# 설치 완료 메시지
show_completion() {
    echo ""
    echo "🎉 설치가 완료되었습니다!"
    echo ""
    echo "📋 다음 단계:"
    echo "   1. .env 파일에서 WAS_HOST와 WAS_PORT 설정"
    echo "   2. 서버 실행:"
    echo "      • 개발용: npm run dev"
    echo "      • 프로덕션: npm run production"
    echo "      • PM2: npm run pm2-start"
    echo "   3. 브라우저에서 접속: http://localhost:\${PORT:-80}"
    echo ""
    echo "📚 자세한 내용은 DEPLOYMENT-GUIDE.md를 참고하세요."
    echo ""
}

# 메인 실행
main() {
    check_nodejs
    install_packages
    setup_environment
    create_directories
    check_pm2
    check_permissions
    test_was_connection
    show_completion
}

# 스크립트 실행
main "$@"
