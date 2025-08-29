/* =============== 캘린더 모듈 =============== */

import { qs, qsa, createElement, escapeHtml } from './utils.js';
import { getEmotionMeta, removeEmotionClasses } from './emotions.js';
import { getMonthData, getDayData } from './api.js';

/**
 * 캘린더 클래스
 */
export class Calendar {
  constructor() {
    this.gridElement = qs('.cal-grid');
    this.asideElement = qs('.detail.card');
    this.monthLabelElement = qs('.month-label');
    this.abortController = null;
    
    if (!this.gridElement || !this.asideElement || !this.monthLabelElement) {
      console.warn('캘린더 필수 요소를 찾을 수 없습니다.');
      return;
    }
    
    this.init();
  }
  
  /**
   * 캘린더 초기화
   */
  init() {
    this.setupNavigation();
    this.setupHashChange();
    this.loadCurrentMonth();
  }
  
  /**
   * 네비게이션 설정
   */
  setupNavigation() {
    const prevBtn = qs('.month-nav .nav-btn[aria-label="이전 달"]');
    const nextBtn = qs('.month-nav .nav-btn[aria-label="다음 달"]');
    
    prevBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      this.navigateMonth(-1);
    });
    
    nextBtn?.addEventListener('click', (e) => {
      e.preventDefault();
      this.navigateMonth(1);
    });
  }
  
  /**
   * 해시 변경 이벤트 설정
   */
  setupHashChange() {
    window.addEventListener('hashchange', () => {
      const match = location.hash.match(/^#d-(\d{4}-\d{2}-\d{2})$/);
      if (match) {
        this.showDayDetail(match[1]);
      }
    });
  }
  
  /**
   * 현재 월 로드
   */
  loadCurrentMonth() {
    const now = new Date();
    this.loadMonth(now.getFullYear(), now.getMonth() + 1);
    
    // 해시에서 날짜 확인
    const hashMatch = location.hash.match(/^#d-(\d{4}-\d{2}-\d{2})$/);
    if (hashMatch) {
      this.showDayDetail(hashMatch[1]);
    }
  }
  
  /**
   * 월 레이블에서 년월 파싱
   * @returns {Object} 년도와 월
   */
  parseCurrentMonth() {
    const text = this.monthLabelElement.textContent || '';
    const match = text.match(/(\d{4})\D+(\d{1,2})/);
    
    if (match) {
      return { 
        year: parseInt(match[1]), 
        month: parseInt(match[2]) 
      };
    }
    
    const now = new Date();
    return { 
      year: now.getFullYear(), 
      month: now.getMonth() + 1 
    };
  }
  
  /**
   * 월 레이블 설정
   * @param {number} year - 년도
   * @param {number} month - 월
   */
  setMonthLabel(year, month) {
    this.monthLabelElement.textContent = `${year}년 ${month}월`;
  }
  
  /**
   * 월 네비게이션
   * @param {number} direction - 방향 (-1: 이전, 1: 다음)
   */
  navigateMonth(direction) {
    const { year, month } = this.parseCurrentMonth();
    const date = new Date(year, month - 1 + direction, 1);
    
    this.loadMonth(date.getFullYear(), date.getMonth() + 1);
    
    // 해시 초기화 및 상세 패널 정리
    location.hash = '#';
    qsa('.detail .day-detail', this.asideElement).forEach(el => el.remove());
  }
  
  /**
   * 캘린더 그리드 구축
   * @param {number} year - 년도
   * @param {number} month - 월
   */
  buildGrid(year, month) {
    const firstDay = new Date(year, month - 1, 1);
    const lastDate = new Date(year, month, 0).getDate();
    const startWeekday = firstDay.getDay();
    const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
    
    this.gridElement.innerHTML = '';
    
    // 요일 헤더 추가
    weekdays.forEach(day => {
      this.gridElement.appendChild(createElement('div', 'wday', day));
    });
    
    // 빈 공간 추가 (첫째 날이 시작되는 요일까지)
    for (let i = 0; i < startWeekday; i++) {
      this.gridElement.appendChild(createElement('div', 'blank', ''));
    }
    
    // 날짜 추가
    for (let day = 1; day <= lastDate; day++) {
      const dateString = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayElement = createElement('a', 'day', `<span class="num">${day}</span>`);
      
      dayElement.href = `#d-${dateString}`;
      dayElement.dataset.date = dateString;
      
      this.gridElement.appendChild(dayElement);
    }
  }
  
  /**
   * 월 데이터 로드
   * @param {number} year - 년도
   * @param {number} month - 월
   */
  async loadMonth(year, month) {
    // 이전 요청 취소
    if (this.abortController) {
      this.abortController.abort();
    }
    
    this.abortController = new AbortController();
    
    // 그리드 구축 및 레이블 설정
    this.buildGrid(year, month);
    this.setMonthLabel(year, month);
    
    try {
      const { entries = [] } = await getMonthData(year, month, this.abortController.signal);
      
      entries.forEach(entry => {
        const dayElement = qs(`a.day[data-date="${entry.date}"]`, this.gridElement);
        if (!dayElement) return;
        
        // 기존 감정 클래스 제거
        removeEmotionClasses(dayElement);
        
        // 새로운 감정 클래스 추가
        const emotionMeta = getEmotionMeta(entry.emotion);
        dayElement.classList.add(emotionMeta.class);
        
        // 감정 점 추가
        if (!qs('.emo-dot', dayElement)) {
          dayElement.appendChild(createElement('span', 'emo-dot', ''));
        }
      });
      
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.warn('월 데이터 로드 실패:', error);
      }
    }
  }
  
  /**
   * 날짜 상세 정보 표시
   * @param {string} dateString - 날짜 문자열 (YYYY-MM-DD)
   */
  async showDayDetail(dateString) {
    // 기존 상세 정보 제거
    qsa('.detail .day-detail', this.asideElement).forEach(el => el.remove());
    
    // 로딩 상태 표시
    const detailElement = createElement('article', 'day-detail');
    detailElement.id = `d-${dateString}`;
    detailElement.innerHTML = '<p class="summary">불러오는 중…</p>';
    
    const emptyElement = qs('.day-empty', this.asideElement);
    this.asideElement.insertBefore(detailElement, emptyElement);
    
    // 해시 설정 (약간의 지연으로 스크롤 방지)
    setTimeout(() => {
      location.hash = `#d-${dateString}`;
    }, 0);
    
    try {
      const dayData = await getDayData(dateString);
      
      if (!dayData) {
        detailElement.innerHTML = `
          <header class="day-detail__head">
            <div class="date">${dateString}</div>
            <div class="pill">기록 없음</div>
          </header>
          <p class="summary">이 날에는 기록이 없습니다.</p>
        `;
        return;
      }
      
      const emotionMeta = getEmotionMeta(dayData.emotion);
      
      detailElement.innerHTML = `
        <header class="day-detail__head">
          <div class="date">${dayData.date}</div>
          <div class="pill" style="--c:${emotionMeta.cssVar}">
            ${emotionMeta.emoji} ${emotionMeta.label}
          </div>
        </header>
        <p class="summary">${escapeHtml(dayData.summary || '')}</p>
        <h4>투두리스트</h4>
        <ul class="todos"></ul>
        ${dayData.advice ? `<div class="advice">${escapeHtml(dayData.advice)}</div>` : ''}
      `;
      
      // 투두리스트 추가
      const todosList = qs('ul.todos', detailElement);
      (dayData.todos || []).forEach(todo => {
        const todoItem = typeof todo === 'string' ? { text: todo, done: false } : todo;
        const listItem = createElement('li');
        
        listItem.innerHTML = `
          <label>
            <input type="checkbox" ${todoItem.done ? 'checked' : ''}/> 
            ${escapeHtml(todoItem.text || '')}
          </label>
        `;
        
        todosList.appendChild(listItem);
      });
      
    } catch (error) {
      console.warn('날짜 상세 정보 로드 실패:', error);
      detailElement.innerHTML = '<p class="summary">상세 정보를 불러오지 못했습니다.</p>';
    }
  }
}

// 캘린더 페이지에서만 초기화
if (qs('.calendar-wrap')) {
  new Calendar();
}
