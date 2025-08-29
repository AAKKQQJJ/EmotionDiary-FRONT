/* =============== 공통 유틸리티 함수 =============== */

/**
 * HTML 문자열 이스케이프
 * @param {string} str - 이스케이프할 문자열
 * @returns {string} 이스케이프된 문자열
 */
export function escapeHtml(str = "") {
  return str.replace(
    /[&<>"']/g,
    (match) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[match])
  );
}

/**
 * DOM 요소 선택 (단일)
 * @param {string} selector - CSS 선택자
 * @param {Element} root - 검색 시작 요소 (기본값: document)
 * @returns {Element|null} 선택된 요소
 */
export function qs(selector, root = document) {
  return root.querySelector(selector);
}

/**
 * DOM 요소 선택 (복수)
 * @param {string} selector - CSS 선택자
 * @param {Element} root - 검색 시작 요소 (기본값: document)
 * @returns {Element[]} 선택된 요소들의 배열
 */
export function qsa(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

/**
 * 오늘 날짜를 YYYY-MM-DD 형식으로 반환
 * @returns {string} 오늘 날짜
 */
export function getTodayString() {
  return new Date().toISOString().slice(0, 10);
}

/**
 * 디바운스 함수
 * @param {Function} fn - 실행할 함수
 * @param {number} ms - 지연 시간(밀리초)
 * @returns {Function} 디바운스된 함수
 */
export function debounce(fn, ms) {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn(...args), ms);
  };
}

/**
 * DOM 요소 생성 헬퍼
 * @param {string} tag - 태그명
 * @param {string} className - 클래스명
 * @param {string} innerHTML - 내부 HTML
 * @returns {Element} 생성된 요소
 */
export function createElement(tag, className, innerHTML) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (innerHTML != null) element.innerHTML = innerHTML;
  return element;
}

/**
 * 날짜 형식화 (YYYY-MM-DD -> YYYY년 M월 D일)
 * @param {string} dateString - YYYY-MM-DD 형식의 날짜
 * @returns {string} 형식화된 날짜
 */
export function formatDate(dateString) {
  const date = new Date(dateString);
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
}

/**
 * 로딩 상태 관리
 * @param {Element} element - 로딩을 표시할 요소
 * @param {boolean} isLoading - 로딩 상태
 */
export function setLoadingState(element, isLoading) {
  if (isLoading) {
    element.classList.add('loading');
    element.setAttribute('aria-busy', 'true');
  } else {
    element.classList.remove('loading');
    element.removeAttribute('aria-busy');
  }
}

/**
 * 에러 메시지 표시
 * @param {string} message - 에러 메시지
 * @param {Element} container - 메시지를 표시할 컨테이너
 */
export function showError(message, container) {
  const errorElement = createElement('div', 'error-message', escapeHtml(message));
  container.appendChild(errorElement);
  
  // 5초 후 자동 제거
  setTimeout(() => {
    if (errorElement.parentNode) {
      errorElement.parentNode.removeChild(errorElement);
    }
  }, 5000);
}
