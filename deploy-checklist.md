# 🚀 웹서버 배포 체크리스트

## 📁 업로드할 파일/폴더

### ✅ 필수 파일들
```
📁 EmotionDiary-FRONT/
├── 📄 index.html          # 메인 페이지
├── 📄 login.html          # 로그인 페이지  
├── 📄 calendar.html       # 캘린더 페이지
├── 📄 chat.html          # 채팅 페이지
├── 📄 analysis.html      # 분석 페이지
├── 📁 css/               # 스타일시트 폴더 전체
├── 📁 src/               # JavaScript 모듈 폴더 전체
└── 📁 images/            # 이미지 리소스 폴더 전체
```

### ❌ 업로드하지 않을 파일들
```
- dev-server.js           # 개발 서버 (불필요)
- package.json            # Node.js 설정 (불필요)  
- WAS-SETUP.md           # 개발 가이드 (불필요)
- README.md              # 문서 (불필요)
- .git/                  # Git 폴더 (불필요)
- .vscode/               # VS Code 설정 (불필요)
```

## 🔧 배포 전 설정 확인

### 1. WAS 서버 주소 설정
📍 **중요**: `src/config.js`에서 WAS 서버 주소를 실제 서버로 변경하세요!

현재 설정:
- 개발: `http://localhost:8080/api`
- 운영: `https://api.emotiondiary.com/api`

### 2. 목업 모드 비활성화
운영환경에서는 목업 모드를 반드시 비활성화하세요:

```javascript
// src/config.js
export const mockConfig = {
  enabled: false,  // ← 이 값을 false로 설정
};
```

## 🌐 웹서버별 설정

### Apache 설정 (.htaccess)
```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^.*$ /index.html [L,QSA]

# CORS 헤더 (필요시)
Header always set Access-Control-Allow-Origin "*"
Header always set Access-Control-Allow-Methods "GET, POST, PUT, DELETE, PATCH, OPTIONS"
Header always set Access-Control-Allow-Headers "Content-Type, Authorization"
```

### Nginx 설정
```nginx
location / {
    try_files $uri $uri/ /index.html;
}

# CORS 헤더 (필요시)
add_header Access-Control-Allow-Origin *;
add_header Access-Control-Allow-Methods "GET, POST, PUT, DELETE, PATCH, OPTIONS";
add_header Access-Control-Allow-Headers "Content-Type, Authorization";
```

### IIS 설정 (web.config)
```xml
<?xml version="1.0" encoding="UTF-8"?>
<configuration>
  <system.webServer>
    <rewrite>
      <rules>
        <rule name="SPA">
          <match url=".*" />
          <conditions logicalGrouping="MatchAll">
            <add input="{REQUEST_FILENAME}" matchType="IsFile" negate="true" />
            <add input="{REQUEST_FILENAME}" matchType="IsDirectory" negate="true" />
          </conditions>
          <action type="Rewrite" url="/index.html" />
        </rule>
      </rules>
    </rewrite>
  </system.webServer>
</configuration>
```

## ✅ 배포 후 테스트

### 1. 페이지 접근 테스트
- ✅ `https://yourdomain.com/` (메인 페이지)
- ✅ `https://yourdomain.com/login.html` (로그인)
- ✅ `https://yourdomain.com/calendar.html` (캘린더)
- ✅ `https://yourdomain.com/chat.html` (채팅)
- ✅ `https://yourdomain.com/analysis.html` (분석)

### 2. API 통신 테스트
브라우저 개발자 도구(F12) → Console에서 확인:
- WAS 서버 연결 상태 메시지
- API 요청/응답 로그

### 3. 기능 테스트
- ✅ 탭 전환 (오늘/이달의 감정)
- ✅ 캘린더 네비게이션
- ✅ 채팅 인터페이스
- ✅ 반응형 레이아웃 (모바일/태블릿)

## 🚨 문제 해결

### CORS 에러가 발생하는 경우
1. WAS 서버에서 CORS 설정 추가
2. 웹서버에서 CORS 헤더 추가
3. `src/config.js`에서 CORS 설정 확인

### API 연결 실패하는 경우
1. WAS 서버가 실행 중인지 확인
2. `src/config.js`에서 API 주소 확인  
3. 방화벽 설정 확인
4. 네트워크 연결 상태 확인

### 페이지가 제대로 로드되지 않는 경우
1. 웹서버의 SPA 라우팅 설정 확인
2. 파일 업로드가 완전히 되었는지 확인
3. 브라우저 캐시 강제 새로고침 (Ctrl+F5)

## 📞 배포 완료 후 확인사항

- [ ] 모든 페이지가 정상 로드됨
- [ ] WAS 서버와 통신이 정상 작동함
- [ ] 모바일/태블릿에서도 정상 작동함
- [ ] 브라우저 호환성 확인 (Chrome, Firefox, Safari, Edge)
- [ ] 성능 테스트 완료
