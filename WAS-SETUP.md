# WAS 서버 연동 가이드

이 문서는 감정일기 프론트엔드와 WAS 서버 간의 API 통신 설정 방법을 설명합니다.

## 🔧 현재 설정 상태

### 환경별 API 엔드포인트
- **개발환경**: `http://localhost:8080/api`
- **스테이징**: `https://staging-api.emotiondiary.com/api`
- **운영환경**: `https://api.emotiondiary.com/api`

### 자동 환경 감지
프론트엔드는 현재 도메인을 기반으로 자동으로 환경을 감지합니다:
- `localhost`, `127.0.0.1`, `192.168.*` → 개발환경
- `staging`, `dev` 포함 도메인 → 스테이징환경
- 그 외 → 운영환경

## 🚀 개발 환경 설정

### 1. 목업 모드 사용 (WAS 서버 없이 개발)

```javascript
// src/config.js에서 목업 설정
export const mockConfig = {
  enabled: true,    // 목업 사용 활성화
  delay: 500,       // 응답 지연 시간
  errorRate: 0.1    // 에러 발생 비율
};
```

### 2. 로컬 개발 서버 실행

```bash
# Node.js 개발 서버 (추천)
npm run dev

# 또는 Python 서버
npm run serve

# 또는 PHP 서버
npm run serve-php
```

### 3. WAS 서버 상태 확인

```bash
# WAS 서버 Health Check
npm run test-api

# 또는 직접 확인
curl -X GET http://localhost:8080/api/health
```

## 🔗 WAS 서버 연동

### 1. WAS 서버 요구사항

#### Health Check 엔드포인트
```
GET /api/health
Response: {
  "status": "ok",
  "timestamp": "2024-12-29T10:00:00Z"
}
```

#### CORS 설정 (개발환경)
```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
```

### 2. 필수 API 엔드포인트

#### 다이어리 API
```
GET /api/diary?year=2024&month=12     # 월별 데이터 조회
GET /api/diary/{date}                 # 일별 데이터 조회
PATCH /api/diary/{date}               # 일별 데이터 업데이트
```

#### 채팅 API
```
POST /api/chat/sessions               # 채팅 세션 생성
POST /api/chat/messages               # 메시지 전송
POST /api/chat/sessions/{id}/finalize # 세션 완료
```

#### 인증 API
```
POST /api/auth/login                  # 로그인
POST /api/auth/logout                 # 로그아웃
POST /api/auth/signup                 # 회원가입
```

### 3. 데이터 형식

#### 다이어리 엔트리
```json
{
  "date": "2024-12-29",
  "emotion": "anxious",
  "summary": "오늘의 감정 요약",
  "cause": "감정의 원인",
  "advice": "맞춤형 조언",
  "negPct": 65,
  "todos": [
    {
      "text": "할 일 내용",
      "done": false
    }
  ]
}
```

#### 채팅 세션 생성
```json
// Request
{
  "date": "2024-12-29"
}

// Response
{
  "sessionId": "session_12345",
  "greeting": "안녕하세요! 오늘은 어떠셨나요?"
}
```

## ⚙️ 설정 변경

### 1. API 서버 주소 변경

`src/config.js` 파일에서 환경별 설정을 수정:

```javascript
const environments = {
  development: {
    apiBaseUrl: 'http://YOUR_WAS_SERVER:8080/api',  // 여기 수정
    // ...
  }
};
```

### 2. 목업 모드 활성화/비활성화

```javascript
// 목업 모드 활성화 (WAS 서버 없이 개발)
export const mockConfig = {
  enabled: true,
  // ...
};

// 실제 WAS 서버 사용
export const mockConfig = {
  enabled: false,
  // ...
};
```

### 3. 개발 환경에서 서버 상태 모니터링

개발 환경에서는 우측 상단에 서버 연결 상태가 실시간으로 표시됩니다:
- 🟢 초록색: WAS 서버 연결됨
- 🔴 빨간색: WAS 서버 연결 실패

## 🐛 문제 해결

### 1. CORS 에러
```
Access to fetch at 'http://localhost:8080/api/...' from origin 'http://localhost:3000' 
has been blocked by CORS policy
```

**해결방법**: WAS 서버에서 CORS 설정 추가
```java
// Spring Boot 예시
@CrossOrigin(origins = "*")
```

### 2. 네트워크 에러
```
TypeError: Failed to fetch
```

**해결방법**: 
1. WAS 서버가 실행 중인지 확인
2. 방화벽 설정 확인
3. API 주소가 올바른지 확인

### 3. 인증 문제
```
401 Unauthorized
```

**해결방법**: 
1. 세션/토큰 설정 확인
2. credentials: 'include' 설정 확인

## 📝 배포 가이드

### 1. 정적 파일 배포
```bash
# 빌드 (필요시)
npm run build

# 웹 서버에 업로드
# - index.html, css/, src/, images/ 폴더 전체
```

### 2. 환경별 설정
- **개발**: 목업 모드 또는 로컬 WAS 서버
- **스테이징**: 스테이징 WAS 서버
- **운영**: 운영 WAS 서버

### 3. 웹서버 설정 (Apache/Nginx)
SPA 라우팅을 위한 설정:
```nginx
# Nginx 예시
location / {
    try_files $uri $uri/ /index.html;
}
```

## 🔍 디버깅

### 1. 브라우저 개발자 도구
- Network 탭에서 API 요청/응답 확인
- Console 탭에서 에러 메시지 확인

### 2. 로그 확인
```javascript
// config.js에서 로그 레벨 설정
console.log('[API] 요청:', url);
console.log('[API] 응답:', data);
```

### 3. 서버 상태 확인
개발 환경에서 우측 상단 상태 표시기를 통해 실시간 모니터링

## 📞 지원

문제가 지속되면 다음을 확인하고 문의하세요:
1. 브라우저 개발자 도구의 에러 메시지
2. WAS 서버 로그
3. 네트워크 환경 (방화벽, 프록시 등)
