/* =============== 목업 API 서비스 =============== */

import { mockConfig } from './config.js';

/**
 * 목업 데이터 저장소
 */
const mockData = {
  // 다이어리 데이터
  diary: {
    '2024': {
      '12': [
        {
          date: '2024-12-29',
          emotion: 'anxious',
          summary: '과제가 겹치고 준비가 덜 되어 초조함을 느낌. 일을 쪼개지 못해 부담이 커졌음.',
          cause: '업무 과부하',
          advice: '작업을 작은 단위로 나누어 우선순위를 정해보세요.',
          negPct: 65,
          todos: [
            { text: '과제 요구사항 정리', done: false },
            { text: '자료 조사', done: false },
            { text: '초안 작성', done: false },
            { text: '제출 체크리스트', done: false }
          ]
        },
        {
          date: '2024-12-28',
          emotion: 'happy',
          summary: '친구들과 즐거운 시간을 보냈습니다.',
          cause: '사회적 활동',
          advice: '긍정적인 인간관계를 계속 유지하세요.',
          negPct: 15,
          todos: [
            { text: '감사 인사 전하기', done: true },
            { text: '다음 만남 계획하기', done: false }
          ]
        }
      ]
    }
  },
  
  // 채팅 세션
  chatSessions: new Map(),
  
  // 사용자 정보
  user: {
    id: 'user123',
    name: '테스트 사용자',
    email: 'test@example.com'
  }
};

/**
 * 목업 지연 시간 적용
 */
function delay(ms = mockConfig.delay) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * 목업 에러 생성 (랜덤)
 */
function shouldMockError() {
  return Math.random() < mockConfig.errorRate;
}

/**
 * 목업 API 서비스
 */
export const mockApiService = {
  /**
   * API 요청 처리
   */
  async request(endpoint, options = {}) {
    await delay();
    
    if (shouldMockError()) {
      throw new Error(`목업 에러: ${endpoint} 요청 실패`);
    }
    
    const method = options.method || 'GET';
    const url = endpoint;
    
    console.log(`[Mock API] ${method} ${url}`);
    
    // 라우팅
    if (endpoint.startsWith('/diary')) {
      return this.handleDiary(endpoint, options);
    } else if (endpoint.startsWith('/chat')) {
      return this.handleChat(endpoint, options);
    } else if (endpoint.startsWith('/auth')) {
      return this.handleAuth(endpoint, options);
    } else if (endpoint === '/health') {
      return { status: 'ok', timestamp: new Date().toISOString() };
    }
    
    throw new Error(`목업 엔드포인트를 찾을 수 없음: ${endpoint}`);
  },
  
  /**
   * 다이어리 API 목업
   */
  async handleDiary(endpoint, options) {
    const method = options.method || 'GET';
    
    // 월별 데이터 조회: /diary?year=2024&month=12
    if (method === 'GET' && endpoint.includes('?')) {
      const params = new URLSearchParams(endpoint.split('?')[1]);
      const year = params.get('year');
      const month = params.get('month');
      
      const entries = mockData.diary[year]?.[month] || [];
      return { entries };
    }
    
    // 일별 데이터 조회: /diary/2024-12-29
    if (method === 'GET' && endpoint.match(/\/diary\/\d{4}-\d{2}-\d{2}$/)) {
      const date = endpoint.split('/').pop();
      const [year, month] = date.split('-');
      
      const entries = mockData.diary[year]?.[month] || [];
      const entry = entries.find(e => e.date === date);
      
      if (!entry) {
        const error = new Error('Not Found');
        error.status = 404;
        throw error;
      }
      
      return entry;
    }
    
    // 일별 데이터 업데이트: PATCH /diary/2024-12-29
    if (method === 'PATCH' && endpoint.match(/\/diary\/\d{4}-\d{2}-\d{2}$/)) {
      const date = endpoint.split('/').pop();
      const updateData = JSON.parse(options.body);
      
      // 간단히 성공 응답 반환
      return { success: true, date, ...updateData };
    }
    
    throw new Error(`지원되지 않는 다이어리 엔드포인트: ${method} ${endpoint}`);
  },
  
  /**
   * 채팅 API 목업
   */
  async handleChat(endpoint, options) {
    const method = options.method || 'GET';
    
    // 채팅 세션 생성: POST /chat/sessions
    if (method === 'POST' && endpoint === '/chat/sessions') {
      const { date } = JSON.parse(options.body);
      const sessionId = `session_${Date.now()}`;
      
      mockData.chatSessions.set(sessionId, {
        id: sessionId,
        date,
        messages: [],
        createdAt: new Date().toISOString()
      });
      
      return {
        sessionId,
        greeting: '안녕하세요! 오늘의 감정에 대해 이야기해보세요.'
      };
    }
    
    // 메시지 전송: POST /chat/messages
    if (method === 'POST' && endpoint === '/chat/messages') {
      const { sessionId, text } = JSON.parse(options.body);
      
      if (!mockData.chatSessions.has(sessionId)) {
        throw new Error('세션을 찾을 수 없습니다.');
      }
      
      const session = mockData.chatSessions.get(sessionId);
      session.messages.push({ role: 'user', text, timestamp: new Date().toISOString() });
      
      // 간단한 봇 응답 생성
      const botReplies = [
        '그런 감정을 느끼셨군요. 더 자세히 말씀해주세요.',
        '이해합니다. 그때 어떤 생각이 드셨나요?',
        '힘드셨겠어요. 다른 상황에서는 어떠셨나요?',
        '좋은 경험이네요! 어떤 점이 특히 좋았나요?'
      ];
      
      const reply = botReplies[Math.floor(Math.random() * botReplies.length)];
      session.messages.push({ role: 'bot', text: reply, timestamp: new Date().toISOString() });
      
      return { reply };
    }
    
    // 세션 완료: POST /chat/sessions/{sessionId}/finalize
    if (method === 'POST' && endpoint.includes('/finalize')) {
      const sessionId = endpoint.split('/')[2];
      const { date } = JSON.parse(options.body);
      
      if (!mockData.chatSessions.has(sessionId)) {
        throw new Error('세션을 찾을 수 없습니다.');
      }
      
      // 분석 결과 생성
      return {
        date,
        emotion: 'anxious',
        summary: '대화를 통해 분석된 오늘의 감정 요약입니다.',
        cause: '대화에서 파악된 주요 원인',
        advice: '맞춤형 조언을 제공합니다.',
        negPct: 45,
        todos: [
          { text: '심호흡 하기', done: false },
          { text: '산책 10분', done: false },
          { text: '일기 쓰기', done: false }
        ]
      };
    }
    
    throw new Error(`지원되지 않는 채팅 엔드포인트: ${method} ${endpoint}`);
  },
  
  /**
   * 인증 API 목업
   */
  async handleAuth(endpoint, options) {
    const method = options.method || 'GET';
    
    // 로그인: POST /auth/login
    if (method === 'POST' && endpoint === '/auth/login') {
      const { username, password } = JSON.parse(options.body);
      
      // 간단한 인증 체크
      if (username === 'test' && password === 'test123') {
        return {
          success: true,
          user: mockData.user,
          token: 'mock_token_12345'
        };
      }
      
      throw new Error('로그인 정보가 올바르지 않습니다.');
    }
    
    // 로그아웃: POST /auth/logout
    if (method === 'POST' && endpoint === '/auth/logout') {
      return { success: true, message: '로그아웃 되었습니다.' };
    }
    
    // 회원가입: POST /auth/signup
    if (method === 'POST' && endpoint === '/auth/signup') {
      return { success: true, message: '회원가입이 완료되었습니다.' };
    }
    
    throw new Error(`지원되지 않는 인증 엔드포인트: ${method} ${endpoint}`);
  }
};

/**
 * 목업 데이터 초기화
 */
export function initMockData() {
  console.log('[Mock API] 목업 데이터 초기화됨');
}

/**
 * 목업 데이터 추가
 */
export function addMockDiaryEntry(entry) {
  const [year, month] = entry.date.split('-');
  
  if (!mockData.diary[year]) {
    mockData.diary[year] = {};
  }
  
  if (!mockData.diary[year][month]) {
    mockData.diary[year][month] = [];
  }
  
  mockData.diary[year][month].push(entry);
}
