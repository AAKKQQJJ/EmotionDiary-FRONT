# 🚀 감정일기 웹서버 배포 가이드

## 📋 **요구사항**

### **시스템 요구사항**
- **Node.js**: 18.x 이상
- **npm**: 8.x 이상
- **메모리**: 최소 1GB RAM
- **디스크**: 최소 2GB 여유 공간

### **네트워크 요구사항**
- **포트 80** (HTTP) 또는 **포트 443** (HTTPS) 오픈
- **WAS 서버와 내부 통신** 가능

## 🛠️ **설치 방법**

### **방법 1: Node.js 직접 실행**

```bash
# 1. 패키지 설치
npm install

# 2. 환경 변수 설정
cp env.example .env
nano .env  # WAS_HOST, WAS_PORT 등 수정

# 3. 서버 실행
npm run production
```

### **방법 2: PM2 사용 (권장)**

```bash
# 1. PM2 전역 설치
npm install -g pm2

# 2. 패키지 설치
npm install

# 3. PM2로 서버 시작
pm2 start ecosystem.config.js --env production

# 4. PM2 상태 확인
pm2 status
pm2 logs emotion-diary-web
```



## ⚙️ **환경 변수 설정**

```bash
# 필수 환경 변수
PORT=80                    # 웹서버 포트
WAS_HOST=10.0.1.100       # WAS 서버 Private IP
WAS_PORT=8080             # WAS 서버 포트
NODE_ENV=production       # 운영 환경

# 선택적 환경 변수
ALLOWED_ORIGINS=https://yourdomain.com
LOG_LEVEL=info
```

## 🔧 **웹서버 설정**

### **Nginx 설정 (선택사항)**
웹서버 앞에 Nginx를 두고 싶다면:

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### **방화벽 설정**
```bash
# Ubuntu/Debian
sudo ufw allow 80/tcp
sudo ufw enable

# CentOS/RHEL
sudo firewall-cmd --permanent --add-port=80/tcp
sudo firewall-cmd --reload
```

## 📊 **모니터링**

### **PM2 모니터링**
```bash
# 실시간 모니터링
pm2 monit

# 로그 확인
pm2 logs emotion-diary-web

# 재시작
pm2 restart emotion-diary-web
```



## 🚨 **문제 해결**

### **자주 발생하는 문제들**

1. **WAS 서버 연결 실패**
   ```bash
   # WAS 서버 연결 테스트
   curl http://10.0.1.100:8080/api/health
   ```

2. **포트 충돌**
   ```bash
   # 포트 사용 중인 프로세스 확인
   lsof -i :80
   sudo netstat -tulpn | grep :80
   ```

3. **권한 문제**
   ```bash
   # 80 포트는 root 권한 필요
   sudo npm run production
   # 또는 다른 포트 사용
   PORT=3000 npm run production
   ```

## 🔄 **업데이트 배포**

### **무중단 배포 (PM2)**
```bash
# 코드 업데이트 후
pm2 reload emotion-diary-web
```



## ✅ **배포 체크리스트**

- [ ] Node.js 18+ 설치 확인
- [ ] 패키지 의존성 설치 완료
- [ ] 환경 변수 올바르게 설정
- [ ] WAS 서버와 통신 테스트 완료
- [ ] 방화벽 포트 오픈 확인
- [ ] 웹서버 정상 실행 확인
- [ ] API 프록시 동작 테스트
- [ ] 프론트엔드 페이지 로드 확인
- [ ] 모니터링 설정 완료

## 🆘 **지원**

문제 발생 시:
1. 로그 파일 확인 (`./logs/`)
2. WAS 서버 상태 확인
3. 네트워크 연결 상태 확인
