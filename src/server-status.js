/* =============== 서버 상태 확인 모듈 =============== */

import { checkServerConnection, getConfig } from './config.js';
import { qs, createElement } from './utils.js';

/**
 * 서버 상태 표시 클래스
 */
export class ServerStatus {
  constructor() {
    this.statusElement = null;
    this.config = getConfig();
    this.checkInterval = null;
    
    this.init();
  }
  
  /**
   * 초기화
   */
  init() {
    this.createStatusElement();
    this.checkConnection();
    
    // 개발 환경에서만 주기적으로 상태 확인
    if (this.config.isDevelopment) {
      this.startPeriodicCheck();
    }
  }
  
  /**
   * 상태 표시 요소 생성
   */
  createStatusElement() {
    this.statusElement = createElement('div', 'server-status');
    this.statusElement.innerHTML = `
      <div class="status-indicator">
        <span class="status-dot"></span>
        <span class="status-text">서버 연결 확인 중...</span>
      </div>
      <div class="status-details"></div>
    `;
    
    // 개발 환경에서만 표시
    if (this.config.isDevelopment) {
      document.body.appendChild(this.statusElement);
      this.addStatusStyles();
    }
  }
  
  /**
   * 상태 표시 스타일 추가
   */
  addStatusStyles() {
    if (qs('#server-status-styles')) return;
    
    const styles = createElement('style');
    styles.id = 'server-status-styles';
    styles.textContent = `
      .server-status {
        position: fixed;
        top: 70px;
        right: 20px;
        background: rgba(255, 255, 255, 0.95);
        border: 1px solid #e5e7eb;
        border-radius: 8px;
        padding: 12px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        z-index: 1000;
        font-size: 12px;
        max-width: 250px;
        backdrop-filter: blur(10px);
      }
      
      .status-indicator {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }
      
      .status-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #6b7280;
        animation: pulse 2s infinite;
      }
      
      .status-dot.connected {
        background: #10b981;
      }
      
      .status-dot.disconnected {
        background: #ef4444;
      }
      
      .status-text {
        font-weight: 600;
        color: #374151;
      }
      
      .status-details {
        font-size: 11px;
        color: #6b7280;
        line-height: 1.4;
      }
      
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
      
      @media (max-width: 768px) {
        .server-status {
          top: auto;
          bottom: 20px;
          right: 20px;
          left: 20px;
          max-width: none;
        }
      }
    `;
    
    document.head.appendChild(styles);
  }
  
  /**
   * 서버 연결 상태 확인
   */
  async checkConnection() {
    if (!this.statusElement) return;
    
    try {
      const result = await checkServerConnection();
      this.updateStatus(result);
    } catch (error) {
      this.updateStatus({
        connected: false,
        status: 0,
        message: `연결 확인 실패: ${error.message}`
      });
    }
  }
  
  /**
   * 상태 표시 업데이트
   */
  updateStatus(result) {
    if (!this.statusElement) return;
    
    const dot = qs('.status-dot', this.statusElement);
    const text = qs('.status-text', this.statusElement);
    const details = qs('.status-details', this.statusElement);
    
    // 상태 점 색상 업데이트
    dot.className = `status-dot ${result.connected ? 'connected' : 'disconnected'}`;
    
    // 상태 텍스트 업데이트
    text.textContent = result.connected ? 'WAS 서버 연결됨' : 'WAS 서버 연결 실패';
    
    // 상세 정보 업데이트
    details.innerHTML = `
      <div>서버: ${this.config.apiBaseUrl}</div>
      <div>상태: ${result.status || 'N/A'}</div>
      <div>메시지: ${result.message}</div>
      <div>환경: ${this.config.environment}</div>
      <div>확인 시간: ${new Date().toLocaleTimeString()}</div>
    `;
    
    // 콘솔 로그
    console.log(`[Server Status] ${result.connected ? '✅' : '❌'} ${result.message}`);
  }
  
  /**
   * 주기적 상태 확인 시작
   */
  startPeriodicCheck() {
    // 30초마다 상태 확인
    this.checkInterval = setInterval(() => {
      this.checkConnection();
    }, 30000);
  }
  
  /**
   * 주기적 상태 확인 중지
   */
  stopPeriodicCheck() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }
  
  /**
   * 상태 표시 제거
   */
  destroy() {
    this.stopPeriodicCheck();
    
    if (this.statusElement && this.statusElement.parentNode) {
      this.statusElement.parentNode.removeChild(this.statusElement);
    }
    
    const styles = qs('#server-status-styles');
    if (styles && styles.parentNode) {
      styles.parentNode.removeChild(styles);
    }
  }
}

/**
 * 서버 상태 확인 초기화
 */
export function initServerStatus() {
  // 전역에서 한 번만 초기화
  if (window.serverStatus) {
    return window.serverStatus;
  }
  
  window.serverStatus = new ServerStatus();
  return window.serverStatus;
}
