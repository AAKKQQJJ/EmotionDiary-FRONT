/* =============== 메인 앱 진입점 =============== */

import { qs } from './utils.js';
import { initServerStatus } from './server-status.js';
import { getConfig } from './config.js';

// 페이지별 모듈 동적 로딩
const initializePage = async () => {
  // 서버 상태 확인 초기화
  initServerStatus();
  
  const currentPage = getCurrentPage();
  const config = getConfig();
  
  console.log(`[Main] 페이지 초기화: ${currentPage}, 환경: ${config.environment}`);
  
  try {
    switch (currentPage) {
      case 'calendar':
        if (qs('.calendar-wrap')) {
          const { Calendar } = await import('./calendar.js');
          new Calendar();
        }
        break;
        
      case 'chat':
        if (qs('.chat-wrap')) {
          const { Chat } = await import('./chat.js');
          new Chat();
        }
        break;
        
      case 'analysis':
        if (qs('.result-wrap') || qs('#loading')) {
          const { Analysis } = await import('./analysis.js');
          new Analysis();
        }
        break;
        
      case 'index':
        // 메인 페이지 특별한 초기화가 필요한 경우
        initializeIndexPage();
        break;
        
      default:
        console.log('페이지 특별한 초기화가 필요하지 않습니다.');
    }
  } catch (error) {
    console.error('페이지 모듈 로딩 실패:', error);
  }
};

/**
 * 현재 페이지 식별
 */
function getCurrentPage() {
  const path = window.location.pathname;
  const filename = path.substring(path.lastIndexOf('/') + 1);
  
  if (filename === '' || filename === 'index.html') return 'index';
  if (filename.includes('calendar')) return 'calendar';
  if (filename.includes('chat')) return 'chat';
  if (filename.includes('analysis')) return 'analysis';
  if (filename.includes('login')) return 'login';
  
  return 'unknown';
}

/**
 * 메인 페이지 초기화
 */
function initializeIndexPage() {
  // 스크롤 버튼 부드러운 스크롤 처리
  const scrollBtn = qs('.hero__scroll');
  if (scrollBtn) {
    scrollBtn.addEventListener('click', (e) => {
      e.preventDefault();
      const target = qs(scrollBtn.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }
  
  // 탭 접근성 개선
  setupTabAccessibility();
}

/**
 * 탭 접근성 설정
 */
function setupTabAccessibility() {
  const tabButtons = document.querySelectorAll('.tab-btn');
  const panels = document.querySelectorAll('.panel');
  
  tabButtons.forEach((button, index) => {
    button.addEventListener('click', () => {
      // 모든 탭 버튼의 aria-selected 업데이트
      tabButtons.forEach((btn, i) => {
        btn.setAttribute('aria-selected', i === index ? 'true' : 'false');
      });
      
      // 패널 표시/숨김에 대한 스크린 리더 알림
      panels.forEach((panel, i) => {
        if (i === index) {
          panel.setAttribute('aria-hidden', 'false');
        } else {
          panel.setAttribute('aria-hidden', 'true');
        }
      });
    });
  });
}

// 전역 에러 핸들링
window.addEventListener('error', (event) => {
  console.error('전역 에러:', event.error);
  // 필요시 에러 리포팅 서비스로 전송
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('처리되지 않은 Promise 거부:', event.reason);
  // 필요시 에러 리포팅 서비스로 전송
});

// 페이지 로드 완료 후 초기화
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializePage);
} else {
  initializePage();
}
