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
  
  // 테스트 버튼 이벤트 설정
  setupTestButtons();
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

/**
 * 테스트 버튼 설정 
 */
async function setupTestButtons() {
  const logContainer = qs('#test-logs');
  
  // 로그 출력 함수
  function addLog(message, type = 'info') {
    if (!logContainer) return;
    
    const timestamp = new Date().toLocaleTimeString('ko-KR');
    const color = type === 'error' ? '#ff6b6b' : type === 'success' ? '#51cf66' : '#0f0';
    const logLine = document.createElement('div');
    logLine.className = 'log-line';
    logLine.style.color = color;
    logLine.innerHTML = `[${timestamp}] ${message}`;
    
    logContainer.appendChild(logLine);
    logContainer.scrollTop = logContainer.scrollHeight;
    
    console.log(`[TEST] ${message}`);
  }
  
  // Health Check 테스트
  const healthBtn = qs('#test-health');
  if (healthBtn) {
    healthBtn.addEventListener('click', async () => {
      addLog('🔍 Health Check 요청 시작...');
      
      try {
        const { getConfig } = await import('./config.js');
        const config = getConfig();
        const apiUrl = `${config.apiBaseUrl}/health`;
        
        addLog(`📡 요청 URL: ${apiUrl}`);
        
        const response = await fetch(apiUrl, {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' }
        });
        
        if (response.ok) {
          const data = await response.json();
          addLog(`✅ Health Check 성공: ${JSON.stringify(data)}`, 'success');
        } else {
          addLog(`❌ HTTP 오류: ${response.status} ${response.statusText}`, 'error');
        }
      } catch (error) {
        addLog(`💥 네트워크 오류: ${error.message}`, 'error');
      }
    });
  }
  
  // 일기 API 테스트
  const diaryBtn = qs('#test-diary');
  if (diaryBtn) {
    diaryBtn.addEventListener('click', async () => {
      addLog('📝 일기 API 테스트 시작...');
      
      try {
        const { getDiaryList } = await import('./api.js');
        addLog('📡 getDiaryList 호출 중...');
        
        const result = await getDiaryList();
        addLog(`✅ 일기 목록 조회 성공: ${JSON.stringify(result)}`, 'success');
      } catch (error) {
        addLog(`💥 일기 API 오류: ${error.message}`, 'error');
      }
    });
  }
  
  // 채팅 API 테스트
  const chatBtn = qs('#test-chat');
  if (chatBtn) {
    chatBtn.addEventListener('click', async () => {
      addLog('💬 채팅 API 테스트 시작...');
      
      try {
        const { createChatSession } = await import('./api.js');
        addLog('📡 createChatSession 호출 중...');
        
        const result = await createChatSession();
        addLog(`✅ 채팅 세션 생성 성공: ${JSON.stringify(result)}`, 'success');
      } catch (error) {
        addLog(`💥 채팅 API 오류: ${error.message}`, 'error');
      }
    });
  }
  
  // 로그 클리어
  const clearBtn = qs('#clear-logs');
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (logContainer) {
        logContainer.innerHTML = '<div class="log-line">[TEST] 로그가 클리어되었습니다!</div>';
      }
    });
  }
  
  addLog('🚀 테스트 버튼이 준비되었습니다!', 'success');
}

// 페이지 로드 완료 후 초기화
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializePage);
} else {
  initializePage();
}
