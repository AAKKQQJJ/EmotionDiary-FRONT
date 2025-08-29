/* =============== 채팅 모듈 =============== */

import { qs, qsa, escapeHtml, getTodayString } from './utils.js';
import { createChatSession, sendChatMessage, finalizeChatSession, getErrorMessage, sendVoiceMessage, getCurrentSessionId } from './api.js';
import { VoiceRecorder } from './voice-recorder.js';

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
    this.voiceRecorder = null;
    this.recordedAudios = []; // 녹음된 오디오 파일들
    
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
    this.setupVoiceRecorder();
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
   * 음성 녹음 설정
   */
  setupVoiceRecorder() {
    this.voiceRecorder = new VoiceRecorder();
    
    // 음성 녹음 콜백 설정
    this.voiceRecorder.setCallbacks({
      onRecordingStart: () => {
        console.log('🎤 녹음 시작됨');
        this.addSystemMessage('🎤 음성을 녹음하고 있습니다...');
      },
      
      onRecordingStop: () => {
        console.log('🛑 녹음 중지됨');
        this.addSystemMessage('🔄 음성을 처리하고 있습니다...');
      },
      
      onAudioReady: (audioInfo) => {
        console.log('✅ 오디오 준비됨:', audioInfo);
        this.handleRecordedAudio(audioInfo);
      },
      
      onError: (error) => {
        console.error('❌ 녹음 오류:', error);
        this.addSystemMessage(`❌ ${error}`);
      }
    });
  }
  
  /**
   * 채팅 세션 시작
   */
  async startSession() {
    try {
      console.log(`[Chat] 세션 시작 중... (날짜: ${this.today})`);
      
      const response = await createChatSession(this.today);
      this.sessionId = response.session_id || getCurrentSessionId();
      
      console.log(`[Chat] 세션 생성됨: ${this.sessionId}`);
      
      const welcomeMessage = response.message || 
        "안녕하세요! 오늘 하루는 어땠나요? 가장 먼저 떠오르는 감정을 말해보세요.";
      
      // 기존 메시지들 제거 (데모 메시지)
      this.clearDemoMessages();
      
      // 날짜 구분선 추가
      this.addDateSeparator();
      
      // 웰컴 메시지 추가
      this.addMessage('bot', welcomeMessage);
      
    } catch (error) {
      console.error('세션 시작 실패:', error);
      this.addMessage('bot', '세션을 시작하지 못했어요. 새로고침 후 다시 시도해주세요.');
    }
  }
  
  /**
   * 데모 메시지들 제거
   */
  clearDemoMessages() {
    const demoMessages = this.messagesElement.querySelectorAll('.bubble:not(.system)');
    demoMessages.forEach(msg => msg.remove());
  }
  
  /**
   * 날짜 구분선 추가
   */
  addDateSeparator() {
    const separator = document.createElement('div');
    separator.className = 'day-sep';
    separator.textContent = this.today;
    this.messagesElement.appendChild(separator);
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
   * 시스템 메시지 추가 (상태 알림용)
   * @param {string} text - 시스템 메시지
   */
  addSystemMessage(text) {
    // 기존 시스템 메시지 제거
    const existingSystem = qs('.bubble.system');
    if (existingSystem) {
      existingSystem.remove();
    }
    
    const messageElement = document.createElement('div');
    messageElement.className = 'bubble system';
    messageElement.innerHTML = `
      <div class="content">
        <p style="color: #666; font-style: italic;">${escapeHtml(text)}</p>
      </div>
    `;
    
    this.messagesElement.appendChild(messageElement);
    this.scrollToBottom();
    
    // 3초 후 자동 제거
    setTimeout(() => {
      if (messageElement.parentNode) {
        messageElement.remove();
      }
    }, 3000);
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
   * 녹음된 오디오 처리
   * @param {Object} audioInfo - 오디오 정보 객체
   */
  async handleRecordedAudio(audioInfo) {
    try {
      // 녹음된 오디오를 배열에 저장
      this.recordedAudios.push(audioInfo);
      
      // 오디오 메시지 추가 (플레이어 포함)
      this.addAudioMessage(audioInfo);
      
      // 시스템 메시지 제거
      const systemMsg = qs('.bubble.system');
      if (systemMsg) {
        systemMsg.remove();
      }
      
      // TODO: 음성을 텍스트로 변환하는 API 호출
      // 현재는 임시로 플레이스홀더 텍스트 사용
      const transcriptText = `[음성 메시지 ${this.recordedAudios.length}]`;
      
      // WAS 서버로 음성 파일과 함께 메시지 전송
      await this.sendAudioMessage(audioInfo, transcriptText);
      
    } catch (error) {
      console.error('오디오 처리 실패:', error);
      this.addSystemMessage('❌ 음성 메시지 처리 중 오류가 발생했습니다.');
    }
  }
  
  /**
   * 오디오 메시지를 채팅에 추가
   * @param {Object} audioInfo - 오디오 정보
   */
  addAudioMessage(audioInfo) {
    const messageElement = document.createElement('div');
    messageElement.className = 'bubble me audio-message';
    
    const duration = Math.round(audioInfo.duration || 0);
    const size = (audioInfo.size / 1024).toFixed(1);
    
    messageElement.innerHTML = `
      <div class="content">
        <div class="name">나</div>
        <div class="audio-player">
          <audio controls>
            <source src="${audioInfo.url}" type="audio/wav">
            브라우저에서 오디오를 지원하지 않습니다.
          </audio>
          <div class="audio-info">
            <span class="duration">⏱️ ${duration}초</span>
            <span class="size">📁 ${size}KB</span>
            <button class="download-btn" onclick="this.downloadAudio('${audioInfo.url}', 'voice-message-${Date.now()}.wav')">
              💾 다운로드
            </button>
          </div>
        </div>
      </div>
    `;
    
    this.messagesElement.appendChild(messageElement);
    this.scrollToBottom();
    
    // 다운로드 버튼 이벤트
    const downloadBtn = messageElement.querySelector('.download-btn');
    downloadBtn.addEventListener('click', () => {
      this.downloadAudio(audioInfo.url, `voice-message-${Date.now()}.wav`);
    });
    
    this.announceLiveMessage('user', `음성 메시지 ${duration}초`);
  }
  
  /**
   * 오디오 파일 다운로드
   * @param {string} url - 오디오 URL
   * @param {string} filename - 파일명
   */
  downloadAudio(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    console.log(`📥 오디오 다운로드: ${filename}`);
  }
  
  /**
   * 음성 메시지를 API 서버로 전송
   * @param {Object} audioInfo - 오디오 정보
   * @param {string} transcriptText - 텍스트 변환 결과 (플레이스홀더)
   */
  async sendAudioMessage(audioInfo, transcriptText) {
    if (!this.sessionId) {
      console.warn('활성 세션이 없습니다.');
      return;
    }
    
    try {
      console.log(`[Chat] 음성 메시지 전송 중... (세션: ${this.sessionId})`);
      
      // 실제 감정 챗봇 API의 음성 엔드포인트 호출
      const response = await sendVoiceMessage(audioInfo.blob, this.sessionId);
      
      console.log('[Chat] 음성 응답 받음:', response);
      
      // API 응답 처리
      if (response.status === 'success') {
        // 음성을 텍스트로 변환된 결과가 있다면 표시
        if (response.user_input && response.user_input !== transcriptText) {
          this.updateLastAudioMessage(response.user_input);
        }
        
        // 감정 정보 표시 (선택사항)
        if (response.detected_emotion) {
          this.showEmotionInfo(response.detected_emotion, response.emotion_confidence);
        }
        
        // 챗봇 응답 표시
        this.addMessage('bot', response.bot_response || '음성 메시지를 받았어요.');
      } else {
        throw new Error(response.message || '음성 처리 실패');
      }
      
    } catch (error) {
      console.error('음성 메시지 전송 실패:', error);
      const errorMessage = getErrorMessage(error);
      this.addMessage('bot', `죄송해요, ${errorMessage}`);
    }
  }
  
  /**
   * 마지막 오디오 메시지의 텍스트 업데이트
   * @param {string} actualText - 실제 변환된 텍스트
   */
  updateLastAudioMessage(actualText) {
    const audioMessages = this.messagesElement.querySelectorAll('.bubble.audio-message');
    const lastAudioMessage = audioMessages[audioMessages.length - 1];
    
    if (lastAudioMessage) {
      // 음성 메시지에 변환된 텍스트 추가
      const content = lastAudioMessage.querySelector('.content');
      const transcriptDiv = document.createElement('div');
      transcriptDiv.className = 'audio-transcript';
      transcriptDiv.innerHTML = `<strong>🎯 인식된 텍스트:</strong> "${escapeHtml(actualText)}"`;
      content.appendChild(transcriptDiv);
    }
  }
  
  /**
   * 감정 정보 표시
   * @param {string} emotion - 감지된 감정
   * @param {number} confidence - 신뢰도
   */
  showEmotionInfo(emotion, confidence) {
    const emotionMsg = `감정 분석: ${emotion} (${Math.round(confidence)}%)`;
    this.addSystemMessage(`🧠 ${emotionMsg}`);
    
    // 5초 후 자동 제거
    setTimeout(() => {
      const systemMsgs = this.messagesElement.querySelectorAll('.bubble.system');
      systemMsgs.forEach(msg => {
        if (msg.textContent.includes('감정 분석')) {
          msg.remove();
        }
      });
    }, 5000);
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
    // 음성 녹음기 정리
    if (this.voiceRecorder) {
      this.voiceRecorder.destroy();
      this.voiceRecorder = null;
    }
    
    // 녹음된 오디오 URL 해제
    this.recordedAudios.forEach(audio => {
      if (audio.url) {
        URL.revokeObjectURL(audio.url);
      }
    });
    this.recordedAudios = [];
    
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
