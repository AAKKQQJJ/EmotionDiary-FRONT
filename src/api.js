/* =============== API 모듈 =============== */

import { getConfig, getApiHeaders, mockConfig } from './config.js';
import { mockApiService } from './mock-api.js';

// 환경별 설정 로드
const config = getConfig();
const BASE_URL = config.apiBaseUrl;
const CREDENTIALS = "include"; // 세션 쿠키 사용

/**
 * API 요청 헬퍼 함수
 * @param {string} endpoint - API 엔드포인트
 * @param {Object} options - fetch 옵션
 * @returns {Promise} API 응답
 */
async function apiRequest(endpoint, options = {}) {
  // 목업 모드가 활성화된 경우 목업 데이터 반환
  if (mockConfig.enabled) {
    return mockApiService.request(endpoint, options);
  }

  const url = `${BASE_URL}${endpoint}`;
  const headers = { ...getApiHeaders(), ...options.headers };
  
  console.log(`[API] ${options.method || 'GET'} ${url}`);
  
  try {
    const response = await fetch(url, {
      credentials: CREDENTIALS,
      timeout: config.timeout,
      headers,
      ...options
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API 요청 실패: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    console.log(`[API] 응답 성공:`, data);
    return data;
    
  } catch (error) {
    console.error(`[API] 요청 실패:`, error);
    
    // 네트워크 에러인 경우 재시도 로직
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw new Error('네트워크 연결을 확인해주세요. WAS 서버에 접근할 수 없습니다.');
    }
    
    throw error;
  }
}

/* =============== 다이어리 API =============== */

/**
 * 월별 다이어리 데이터 조회
 * @param {number} year - 년도
 * @param {number} month - 월
 * @param {AbortSignal} signal - 요청 취소 신호
 * @returns {Promise<Object>} 월별 데이터
 */
export async function getMonthData(year, month, signal) {
  return apiRequest(`/diary?year=${year}&month=${month}`, { signal });
}

/**
 * 특정 날짜 다이어리 데이터 조회
 * @param {string} date - 날짜 (YYYY-MM-DD)
 * @param {AbortSignal} signal - 요청 취소 신호
 * @returns {Promise<Object|null>} 일별 데이터
 */
export async function getDayData(date, signal) {
  try {
    return await apiRequest(`/diary/${date}`, { signal });
  } catch (error) {
    if (error.message.includes('404')) {
      return null; // 데이터가 없는 경우
    }
    throw error;
  }
}

/**
 * 특정 날짜 다이어리 데이터 업데이트
 * @param {string} date - 날짜 (YYYY-MM-DD)
 * @param {Object} payload - 업데이트할 데이터
 * @returns {Promise<Object>} 업데이트된 데이터
 */
export async function updateDayData(date, payload) {
  return apiRequest(`/diary/${date}`, {
    method: "PATCH",
    body: JSON.stringify(payload)
  });
}

/* =============== 채팅 API =============== */

/**
 * 채팅 세션 생성
 * @param {string} date - 날짜 (YYYY-MM-DD)
 * @returns {Promise<Object>} 세션 정보
 */
export async function createChatSession(date) {
  return apiRequest("/chat/sessions", {
    method: "POST",
    body: JSON.stringify({ date })
  });
}

/**
 * 채팅 메시지 전송
 * @param {string} sessionId - 세션 ID
 * @param {string} text - 메시지 텍스트
 * @returns {Promise<Object>} 응답 메시지
 */
export async function sendChatMessage(sessionId, text) {
  return apiRequest("/chat/messages", {
    method: "POST",
    body: JSON.stringify({ sessionId, text })
  });
}

/**
 * 채팅 세션 완료 및 분석 결과 저장
 * @param {string} sessionId - 세션 ID
 * @param {string} date - 날짜 (YYYY-MM-DD)
 * @returns {Promise<Object>} 분석 결과
 */
export async function finalizeChatSession(sessionId, date) {
  return apiRequest(`/chat/sessions/${encodeURIComponent(sessionId)}/finalize`, {
    method: "POST",
    body: JSON.stringify({ date })
  });
}

/* =============== 인증 API =============== */

/**
 * 로그인
 * @param {string} username - 사용자명 또는 이메일
 * @param {string} password - 비밀번호
 * @returns {Promise<Object>} 로그인 결과
 */
export async function login(username, password) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ username, password })
  });
}

/**
 * 로그아웃
 * @returns {Promise<Object>} 로그아웃 결과
 */
export async function logout() {
  return apiRequest("/auth/logout", {
    method: "POST"
  });
}

/**
 * 회원가입
 * @param {Object} userData - 회원가입 데이터
 * @returns {Promise<Object>} 회원가입 결과
 */
export async function signup(userData) {
  return apiRequest("/auth/signup", {
    method: "POST",
    body: JSON.stringify(userData)
  });
}

/* =============== 에러 처리 =============== */

/**
 * API 에러 메시지를 사용자 친화적으로 변환
 * @param {Error} error - API 에러
 * @returns {string} 사용자 친화적 에러 메시지
 */
export function getErrorMessage(error) {
  if (error.message.includes('Failed to fetch')) {
    return '네트워크 연결을 확인해주세요.';
  }
  
  if (error.message.includes('401')) {
    return '로그인이 필요합니다.';
  }
  
  if (error.message.includes('403')) {
    return '권한이 없습니다.';
  }
  
  if (error.message.includes('404')) {
    return '요청한 데이터를 찾을 수 없습니다.';
  }
  
  if (error.message.includes('500')) {
    return '서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.';
  }
  
  return error.message || '알 수 없는 오류가 발생했습니다.';
}
