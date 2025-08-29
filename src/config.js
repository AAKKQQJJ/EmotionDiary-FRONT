/* =============== 환경 설정 =============== */

/**
 * 환경별 API 설정
 */
const environments = {
  development: {
    apiBaseUrl: 'http://10.10.5.6:5000/api',  // ← 감정 챗봇 API 서버 (포트 5000)
    wsUrl: 'ws://10.10.5.6:5000/ws',
    timeout: 10000,
    enableCors: true,
    enableMocks: false // ← 실제 API 서버 사용하므로 false로 변경
  },
  
  staging: {
    apiBaseUrl: 'https://staging-api.emotiondiary.com/api',
    wsUrl: 'wss://staging-api.emotiondiary.com/ws',
    timeout: 15000,
    enableCors: true,
    enableMocks: false
  },
  
  production: {
    apiBaseUrl: 'https://api.emotiondiary.com/api',
    wsUrl: 'wss://api.emotiondiary.com/ws',
    timeout: 20000,
    enableCors: false,
    enableMocks: false
  }
};

/**
 * 현재 환경 감지
 * URL, 환경변수, 또는 기본값을 기준으로 환경을 결정
 */
function detectEnvironment() {
  const hostname = window.location.hostname;
  
  // 로컬 개발 환경
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname.includes('192.168.')) {
    return 'development';
  }
  
  // 스테이징 환경
  if (hostname.includes('staging') || hostname.includes('dev')) {
    return 'staging';
  }
  
  // 프로덕션 환경
  return 'production';
}

/**
 * 현재 환경에 맞는 설정 가져오기
 */
export function getConfig() {
  const currentEnv = detectEnvironment();
  const config = environments[currentEnv];
  
  console.log(`[Config] 현재 환경: ${currentEnv}`);
  console.log(`[Config] API Base URL: ${config.apiBaseUrl}`);
  
  return {
    ...config,
    environment: currentEnv,
    isProduction: currentEnv === 'production',
    isDevelopment: currentEnv === 'development'
  };
}

/**
 * 개발 환경에서 사용할 목업 데이터 설정
 */
export const mockConfig = {
  enabled: false, // 목업 사용 여부 (true로 설정하면 실제 API 대신 목업 데이터 사용)
  delay: 500, // 목업 응답 지연 시간 (ms)
  errorRate: 0.1 // 목업 에러 발생 비율 (0.1 = 10%)
};

/**
 * API 요청 헤더 설정
 */
export function getApiHeaders() {
  const config = getConfig();
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };
  
  // 개발 환경에서 CORS 헤더 추가
  if (config.isDevelopment) {
    headers['Access-Control-Allow-Origin'] = '*';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, PATCH, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization';
  }
  
  return headers;
}

/**
 * WAS 서버 연결 상태 확인
 */
export async function checkServerConnection() {
  const config = getConfig();
  
  try {
    const response = await fetch(`${config.apiBaseUrl}/health`, {
      method: 'GET',
      headers: getApiHeaders(),
      timeout: 5000
    });
    
    return {
      connected: response.ok,
      status: response.status,
      message: response.ok ? '서버 연결 성공' : '서버 응답 오류'
    };
  } catch (error) {
    console.error('[Config] 서버 연결 확인 실패:', error);
    return {
      connected: false,
      status: 0,
      message: `서버 연결 실패: ${error.message}`
    };
  }
}
