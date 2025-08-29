/* =============== 감정 챗봇 API 모듈 =============== */

import { getConfig, getApiHeaders, mockConfig } from './config.js';
import { mockApiService } from './mock-api.js';

// 환경별 설정 로드
const config = getConfig();
const BASE_URL = config.apiBaseUrl;
const CREDENTIALS = "include"; // 세션 쿠키 사용

// 전역 세션 관리
let currentSessionId = null;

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

/* =============== 헬스체크 API =============== */

/**
 * 서버 상태 확인
 * @returns {Promise<Object>} 서버 상태 정보
 */
export async function checkHealth() {
  return apiRequest('/health');
}

/* =============== 세션 관리 API =============== */

/**
 * 새 채팅 세션 생성
 * @param {string} userName - 사용자 이름 (선택사항)
 * @returns {Promise<Object>} 세션 정보
 */
export async function createSession(userName = null) {
  const payload = userName ? { user_name: userName } : {};
  const response = await apiRequest('/session/create', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  
  // 세션 ID 저장
  if (response.session_id) {
    currentSessionId = response.session_id;
    console.log(`[API] 새 세션 생성됨: ${currentSessionId}`);
  }
  
  return response;
}

/**
 * 현재 세션 ID 반환
 * @returns {string|null} 현재 세션 ID
 */
export function getCurrentSessionId() {
  return currentSessionId;
}

/**
 * 세션 ID 설정
 * @param {string} sessionId - 설정할 세션 ID
 */
export function setCurrentSessionId(sessionId) {
  currentSessionId = sessionId;
  console.log(`[API] 세션 ID 설정됨: ${sessionId}`);
}

/**
 * 세션 초기화
 * @param {string} sessionId - 초기화할 세션 ID
 * @returns {Promise<Object>} 초기화 결과
 */
export async function resetSession(sessionId = currentSessionId) {
  return apiRequest('/session/reset', {
    method: 'POST',
    body: JSON.stringify({ session_id: sessionId })
  });
}

/**
 * 대화 히스토리 조회
 * @param {string} sessionId - 세션 ID
 * @returns {Promise<Object>} 대화 히스토리
 */
export async function getConversationHistory(sessionId = currentSessionId) {
  return apiRequest(`/session/history?session_id=${encodeURIComponent(sessionId)}`);
}

/* =============== 채팅 API =============== */

/**
 * 텍스트 채팅 메시지 전송
 * @param {string} message - 메시지 텍스트
 * @param {string} sessionId - 세션 ID (선택사항, 없으면 현재 세션 사용)
 * @returns {Promise<Object>} 챗봇 응답
 */
export async function sendTextMessage(message, sessionId = currentSessionId) {
  if (!sessionId) {
    throw new Error('세션이 설정되지 않았습니다. 먼저 세션을 생성해주세요.');
  }

  return apiRequest('/chat/text', {
    method: 'POST',
    body: JSON.stringify({
      message: message,
      session_id: sessionId
    })
  });
}

/**
 * 음성 채팅 메시지 전송
 * @param {Blob} audioBlob - 음성 파일 (WAV, MP3, OGG, WEBM, M4A)
 * @param {string} sessionId - 세션 ID (선택사항, 없으면 현재 세션 사용)
 * @returns {Promise<Object>} 챗봇 응답 (텍스트 변환 포함)
 */
export async function sendVoiceMessage(audioBlob, sessionId = currentSessionId) {
  if (!sessionId) {
    throw new Error('세션이 설정되지 않았습니다. 먼저 세션을 생성해주세요.');
  }

  // FormData로 멀티파트 전송
  const formData = new FormData();
  formData.append('audio', audioBlob, 'voice-message.wav');
  formData.append('session_id', sessionId);

  return apiRequest('/chat/voice', {
    method: 'POST',
    body: formData,
    headers: {} // FormData는 Content-Type을 자동 설정하므로 비워둠
  });
}

/* =============== 다이어리 생성 API =============== */

/**
 * 일기 요약 생성
 * @param {string} sessionId - 세션 ID (선택사항, 없으면 현재 세션 사용)
 * @returns {Promise<Object>} 생성된 일기 요약 및 감정 분석
 */
export async function generateDiary(sessionId = currentSessionId) {
  if (!sessionId) {
    throw new Error('세션이 설정되지 않았습니다. 먼저 대화를 진행해주세요.');
  }

  return apiRequest('/diary/generate', {
    method: 'POST',
    body: JSON.stringify({
      session_id: sessionId
    })
  });
}

/* =============== 감정 API =============== */

/**
 * 지원 감정 목록 조회
 * @returns {Promise<Object>} 감정 목록
 */
export async function getEmotionList() {
  return apiRequest('/emotions/list');
}

/* =============== 하위 호환성을 위한 래퍼 함수들 =============== */

/**
 * 채팅 세션 생성 (하위 호환성)
 * @param {string} date - 날짜 (YYYY-MM-DD) - 현재 API에서는 사용되지 않음
 * @returns {Promise<Object>} 세션 정보
 */
export async function createChatSession(date) {
  console.log(`[API] createChatSession 호출됨 (날짜: ${date})`);
  return createSession();
}

/**
 * 채팅 메시지 전송 (하위 호환성)
 * @param {string} sessionId - 세션 ID
 * @param {string} text - 메시지 텍스트
 * @returns {Promise<Object>} 응답 메시지
 */
export async function sendChatMessage(sessionId, text) {
  console.log(`[API] sendChatMessage 호출됨 (세션: ${sessionId})`);
  setCurrentSessionId(sessionId);
  
  const response = await sendTextMessage(text, sessionId);
  
  // 기존 형식으로 응답 변환
  return {
    reply: response.bot_response,
    emotion: response.detected_emotion,
    confidence: response.emotion_confidence,
    turnNumber: response.turn_number
  };
}

/**
 * 채팅 세션 완료 및 분석 결과 저장 (하위 호환성)
 * @param {string} sessionId - 세션 ID
 * @param {string} date - 날짜 (YYYY-MM-DD)
 * @returns {Promise<Object>} 분석 결과
 */
export async function finalizeChatSession(sessionId, date) {
  console.log(`[API] finalizeChatSession 호출됨 (세션: ${sessionId}, 날짜: ${date})`);
  setCurrentSessionId(sessionId);
  
  const diaryResult = await generateDiary(sessionId);
  
  // 기존 형식으로 응답 변환
  return {
    date: date,
    summary: diaryResult.diary.summary,
    emotion: diaryResult.diary.dominant_emotion,
    emotions: diaryResult.diary.emotion_analysis,
    advice: diaryResult.diary.advice,
    conversationCount: diaryResult.diary.conversation_count
  };
}

/* =============== 유틸리티 함수들 =============== */

/**
 * 다이어리 목록 조회 (하위 호환성)
 * @returns {Promise<Array>} 다이어리 목록
 */
export async function getDiaryList() {
  // 현재 API에서는 세션 히스토리로 대체
  if (!currentSessionId) {
    return [];
  }
  
  try {
    const history = await getConversationHistory(currentSessionId);
    return history.conversation_history || [];
  } catch (error) {
    console.warn('[API] 다이어리 목록 조회 실패:', error);
    return [];
  }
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
