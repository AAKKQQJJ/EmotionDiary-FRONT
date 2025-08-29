/* =============== 프로덕션 웹서버 (Express.js + 프록시) =============== */

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const path = require('path');
const { createProxyMiddleware } = require('http-proxy-middleware');
require('dotenv').config();

const app = express();

// 환경 변수
const PORT = process.env.PORT || 80;
const WAS_HOST = process.env.WAS_HOST || '10.0.1.100';  // WAS 서버 Private IP
const WAS_PORT = process.env.WAS_PORT || 8080;
const NODE_ENV = process.env.NODE_ENV || 'production';

console.log('🚀 감정일기 웹서버 시작 중...');
console.log(`📍 환경: ${NODE_ENV}`);
console.log(`🌐 포트: ${PORT}`);
console.log(`🔗 WAS 서버: ${WAS_HOST}:${WAS_PORT}`);

// =============== 보안 설정 ===============
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'", "https://kit.fontawesome.com"],
      imgSrc: ["'self'", "data:", "https:", "http:"],
      connectSrc: ["'self'", `http://${WAS_HOST}:${WAS_PORT}`, "ws:", "wss:"]
    }
  },
  crossOriginEmbedderPolicy: false
}));

// =============== CORS 설정 ===============
app.use(cors({
  origin: function(origin, callback) {
    // 개발 환경에서는 모든 도메인 허용
    if (NODE_ENV === 'development') {
      return callback(null, true);
    }
    
    // 프로덕션에서는 특정 도메인만 허용
    const allowedOrigins = [
      'https://yourdomain.com',
      'https://www.yourdomain.com',
      'http://localhost:3000',  // 개발용
    ];
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS 정책에 의해 차단되었습니다.'));
    }
  },
  credentials: true
}));

// =============== 압축 및 최적화 ===============
app.use(compression());

// =============== API 프록시 설정 ===============
const apiProxy = createProxyMiddleware({
  target: `http://${WAS_HOST}:${WAS_PORT}`,
  changeOrigin: true,
  pathRewrite: {
    '^/api': '/api'  // /api 경로 유지
  },
  onError: (err, req, res) => {
    console.error('🚨 프록시 에러:', err.message);
    res.status(502).json({
      error: 'WAS 서버 연결 실패',
      message: 'Backend server is unavailable',
      timestamp: new Date().toISOString()
    });
  },
  onProxyReq: (proxyReq, req, res) => {
    console.log(`🔄 API 프록시: ${req.method} ${req.path} -> ${WAS_HOST}:${WAS_PORT}${req.path}`);
  },
  onProxyRes: (proxyRes, req, res) => {
    console.log(`✅ API 응답: ${proxyRes.statusCode} ${req.path}`);
  }
});

// API 요청을 WAS 서버로 프록시
app.use('/api', apiProxy);

// =============== 웹소켓 프록시 (옵션) ===============
const wsProxy = createProxyMiddleware('/ws', {
  target: `ws://${WAS_HOST}:${WAS_PORT}`,
  ws: true,
  changeOrigin: true,
  onError: (err, req, socket) => {
    console.error('🚨 WebSocket 프록시 에러:', err.message);
  }
});
app.use(wsProxy);

// =============== 정적 파일 서빙 ===============
app.use(express.static(path.join(__dirname), {
  maxAge: NODE_ENV === 'production' ? '1d' : 0,  // 프로덕션에서는 1일 캐시
  etag: true,
  lastModified: true,
  setHeaders: (res, path) => {
    // HTML 파일은 캐시하지 않음
    if (path.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
    // JS/CSS 파일은 캐시
    else if (path.endsWith('.js') || path.endsWith('.css')) {
      res.setHeader('Cache-Control', 'public, max-age=86400'); // 1일
    }
  }
}));

// =============== SPA 라우팅 (HTML5 History API) ===============
app.get('*', (req, res) => {
  // API 요청이 아닌 경우 index.html 반환
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(__dirname, 'index.html'));
  }
});

// =============== 에러 핸들링 ===============
app.use((err, req, res, next) => {
  console.error('🚨 서버 에러:', err);
  
  if (err.message === 'CORS 정책에 의해 차단되었습니다.') {
    return res.status(403).json({
      error: 'CORS Error',
      message: err.message
    });
  }
  
  res.status(500).json({
    error: '서버 내부 오류',
    message: NODE_ENV === 'development' ? err.message : '서버 오류가 발생했습니다.',
    timestamp: new Date().toISOString()
  });
});

// =============== 서버 시작 ===============
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ 감정일기 웹서버가 포트 ${PORT}에서 실행 중입니다.`);
  console.log(`🌐 접속 URL: http://localhost:${PORT}`);
  console.log(`🔗 API 프록시: /api/* -> http://${WAS_HOST}:${WAS_PORT}/api/*`);
  console.log('🎉 서버 준비 완료!');
});

// =============== Graceful Shutdown ===============
process.on('SIGTERM', () => {
  console.log('🛑 SIGTERM 신호 수신, 서버 종료 중...');
  server.close(() => {
    console.log('✅ 서버가 안전하게 종료되었습니다.');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('🛑 SIGINT 신호 수신 (Ctrl+C), 서버 종료 중...');
  server.close(() => {
    console.log('✅ 서버가 안전하게 종료되었습니다.');
    process.exit(0);
  });
});

module.exports = app;
