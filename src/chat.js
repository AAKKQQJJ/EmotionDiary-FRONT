/* =============== 채팅 모듈 =============== */

import { qs, qsa, escapeHtml, getTodayString } from './utils.js';
import { createChatSession, sendChatMessage, finalizeChatSession, getErrorMessage } from './api.js';

/**
 * 채팅 클래스
 */
export class Chat {
  constructor() {
    this.messagesElement = qs('.messages');
    this.daySepElement = qs('.day-sep');
    this.endButton = qs('.end-actions .btn--primary');
    this.moreChips = qsa('.more-menu .chip');
    
    this.sessionId = null;
    this.today = getTodayString();
    
    if (!this.messagesElement) {
      console.warn('채팅 필수 요소를 찾을 수 없습니다.');
      return;
    }
    
    this.init();
  }
  
  /**
   * 채팅 초기화
   */
  async init() {
    this.setupDateDisplay();
    this.setupEventListeners();
    await this.startSession();
  }
  
  /**
   * 날짜 표시 설정
   */
  setupDateDisplay() {
    if (this.daySepElement) {
      this.daySepElement.textContent = this.today;
    }
  }
  
  /**
   * 이벤트 리스너 설정
   */
  setupEventListeners() {
    // 미리 정의된 메시지 칩 클릭
    this.moreChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const message = chip.textContent.trim();
        if (message) {
          this.sendMessage(message);
        }
      });
    });
    
    // 종료 버튼 클릭
    this.endButton?.addEventListener('click', async (e) => {
      e.preventDefault();
      await this.endSession();
    });
    
    // 외부 음성 인식 훅 설정 (선택사항)
    window.ChatHooks = {
      onTranscript: (text) => this.sendMessage(text)
    };
  }
  
  /**
   * 채팅 세션 시작
   */
  async startSession() {
    try {
      const { sessionId, greeting } = await createChatSession(this.today);
      this.sessionId = sessionId;
      
      const welcomeMessage = greeting || 
        "오늘 하루는 어땠나요? 가장 먼저 떠오르는 감정을 말해보세요.";
      
      this.addMessage('bot', welcomeMessage);
      
    } catch (error) {
      console.error('세션 시작 실패:', error);
      this.addMessage('bot', '세션을 시작하지 못했어요. 새로고침 후 다시 시도해주세요.');
    }
  }
  
  /**
   * 메시지 추가
   * @param {string} role - 'bot' 또는 'user'
   * @param {string} text - 메시지 텍스트
   */
  addMessage(role, text) {
    const messageElement = document.createElement('div');
    messageElement.className = `bubble ${role === 'bot' ? 'bot' : 'me'}`;
    
    if (role === 'bot') {
      messageElement.innerHTML = `
        <div class="avatar" role="img" aria-label="챗봇">🤖</div>
        <div class="content">
          <div class="name">감정일기</div>
          <p>${escapeHtml(text)}</p>
        </div>
      `;
    } else {
      messageElement.innerHTML = `
        <div class="content">
          <div class="name">나</div>
          <p>${escapeHtml(text)}</p>
        </div>
      `;
    }
    
    this.messagesElement.appendChild(messageElement);
    this.scrollToBottom();
    
    // 스크린 리더를 위한 라이브 영역 업데이트
    this.announceLiveMessage(role, text);
  }
  
  /**
   * 스크린 리더를 위한 라이브 메시지 알림
   * @param {string} role - 메시지 역할
   * @param {string} text - 메시지 텍스트
   */
  announceLiveMessage(role, text) {
    // 라이브 영역이 없으면 생성
    let liveRegion = qs('#chat-live-region');
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = 'chat-live-region';
      liveRegion.setAttribute('aria-live', 'polite');
      liveRegion.setAttribute('aria-atomic', 'true');
      liveRegion.className = 'sr-only';
      document.body.appendChild(liveRegion);
    }
    
    const speaker = role === 'bot' ? '챗봇' : '사용자';
    liveRegion.textContent = `${speaker}: ${text}`;
  }
  
  /**
   * 메시지 전송
   * @param {string} text - 전송할 메시지
   */
  async sendMessage(text) {
    const trimmedText = text.trim();
    if (!trimmedText || !this.sessionId) {
      return;
    }
    
    // 사용자 메시지 추가
    this.addMessage('user', trimmedText);
    
    try {
      const { reply } = await sendChatMessage(this.sessionId, trimmedText);
      this.addMessage('bot', reply || '기록했어요.');
      
    } catch (error) {
      console.error('메시지 전송 실패:', error);
      const errorMessage = getErrorMessage(error);
      this.addMessage('bot', `죄송해요, ${errorMessage}`);
    }
  }
  
  /**
   * 채팅 세션 종료
   */
  async endSession() {
    if (!this.sessionId) {
      console.warn('활성 세션이 없습니다.');
      return;
    }
    
    try {
      const result = await finalizeChatSession(this.sessionId, this.today);
      
      // 분석 결과 페이지로 이동
      const targetDate = result.date || this.today;
      window.location.href = `analysis.html?date=${targetDate}`;
      
    } catch (error) {
      console.error('세션 종료 실패:', error);
      const errorMessage = getErrorMessage(error);
      this.addMessage('bot', `저장에 실패했어요. ${errorMessage}`);
    }
  }
  
  /**
   * 메시지 영역 하단으로 스크롤
   */
  scrollToBottom() {
    this.messagesElement.scrollTop = this.messagesElement.scrollHeight;
  }
  
  /**
   * 채팅 상태 정리
   */
  destroy() {
    // 이벤트 리스너 제거 등 정리 작업
    if (window.ChatHooks) {
      delete window.ChatHooks;
    }
  }
}

// 채팅 페이지에서만 초기화
if (qs('.chat-wrap')) {
  new Chat();
}
