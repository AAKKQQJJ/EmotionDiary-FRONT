/* =============== 개발 서버 설정 =============== */

/**
 * 간단한 개발 서버 (Node.js 환경)
 * WAS 서버가 준비되지 않은 경우 로컬 목업 서버로 사용
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const PORT = 3000;
const HOST = 'localhost';

// MIME 타입 매핑
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

// 목업 API 응답
const mockApiResponses = {
  '/api/health': {
    status: 'ok',
    timestamp: new Date().toISOString(),
    server: 'mock-dev-server'
  },
  
  '/api/diary': {
    entries: [
      {
        date: '2024-12-29',
        emotion: 'anxious',
        summary: '과제가 겹치고 준비가 덜 되어 초조함을 느낌.'
      }
    ]
  }
};

/**
 * 파일 서빙
 */
function serveFile(filePath, res) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('404 Not Found');
      return;
    }
    
    const ext = path.extname(filePath);
    const contentType = mimeTypes[ext] || 'application/octet-stream';
    
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

/**
 * API 요청 처리
 */
function handleApiRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  
  // CORS 헤더 추가
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  // OPTIONS 요청 처리
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }
  
  // 목업 응답 반환
  if (mockApiResponses[pathname]) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(mockApiResponses[pathname]));
    return;
  }
  
  // 기본 API 응답
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'API endpoint not found', path: pathname }));
}

/**
 * HTTP 서버 생성
 */
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url);
  let pathname = parsedUrl.pathname;
  
  console.log(`[Dev Server] ${req.method} ${pathname}`);
  
  // API 요청 처리
  if (pathname.startsWith('/api/')) {
    handleApiRequest(req, res);
    return;
  }
  
  // 정적 파일 서빙
  if (pathname === '/') {
    pathname = '/index.html';
  }
  
  const filePath = path.join(__dirname, pathname);
  
  // 파일 존재 확인
  fs.access(filePath, fs.constants.F_OK, (err) => {
    if (err) {
      // SPA를 위한 fallback - index.html 반환
      if (path.extname(pathname) === '') {
        serveFile(path.join(__dirname, 'index.html'), res);
      } else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('404 Not Found');
      }
    } else {
      serveFile(filePath, res);
    }
  });
});

/**
 * 서버 시작
 */
server.listen(PORT, HOST, () => {
  console.log(`🚀 개발 서버가 시작되었습니다!`);
  console.log(`📍 주소: http://${HOST}:${PORT}`);
  console.log(`📁 파일 위치: ${__dirname}`);
  console.log(`🔧 목업 API: http://${HOST}:${PORT}/api/`);
  console.log('');
  console.log('개발 서버 종료: Ctrl+C');
});

/**
 * 종료 처리
 */
process.on('SIGINT', () => {
  console.log('\n개발 서버를 종료합니다...');
  server.close(() => {
    console.log('서버가 정상적으로 종료되었습니다.');
    process.exit(0);
  });
});
