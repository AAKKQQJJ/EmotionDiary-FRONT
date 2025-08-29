/* =============== 분석 모듈 =============== */

import { qs, qsa, escapeHtml, getTodayString, debounce } from './utils.js';
import { getEmotionMeta, getDefaultNegativePercentage } from './emotions.js';
import { getDayData, updateDayData, getErrorMessage } from './api.js';

/**
 * 분석 클래스
 */
export class Analysis {
  constructor() {
    this.resultElement = qs('.result-wrap');
    this.loadingElement = qs('#loading');
    
    // URL에서 날짜 파라미터 추출
    const urlParams = new URLSearchParams(window.location.search);
    this.date = urlParams.get('date') || getTodayString();
    
    if (!this.resultElement && !this.loadingElement) {
      console.warn('분석 페이지 필수 요소를 찾을 수 없습니다.');
      return;
    }
    
    this.init();
  }
  
  /**
   * 분석 초기화
   */
  async init() {
    await this.loadData();
  }
  
  /**
   * 데이터 로드
   */
  async loadData() {
    try {
      const dayData = await getDayData(this.date);
      
      if (!dayData) {
        this.showNoDataMessage();
        return;
      }
      
      this.renderAnalysis(dayData);
      
      // 결과 화면으로 전환
      window.location.hash = '#result';
      
    } catch (error) {
      console.error('분석 데이터 로드 실패:', error);
      this.showErrorMessage(getErrorMessage(error));
    }
  }
  
  /**
   * 데이터 없음 메시지 표시
   */
  showNoDataMessage() {
    if (this.loadingElement) {
      const titleElement = this.loadingElement.querySelector('h2');
      if (titleElement) {
        titleElement.textContent = '기록이 없어요';
      }
    }
  }
  
  /**
   * 에러 메시지 표시
   */
  showErrorMessage(message) {
    if (this.loadingElement) {
      const titleElement = this.loadingElement.querySelector('h2');
      if (titleElement) {
        titleElement.textContent = '불러오지 못했어요';
      }
      
      const descElement = this.loadingElement.querySelector('.muted');
      if (descElement) {
        descElement.textContent = message;
      }
    }
  }
  
  /**
   * 분석 결과 렌더링
   * @param {Object} dayData - 일별 데이터
   */
  renderAnalysis(dayData) {
    const emotionMeta = getEmotionMeta(dayData.emotion);
    
    // 요약 카드 렌더링
    this.renderSummaryCard(dayData, emotionMeta);
    
    // 투두리스트 카드 렌더링
    this.renderTodoCard(dayData);
    
    // 감정 카드 렌더링
    this.renderEmotionCard(dayData, emotionMeta);
  }
  
  /**
   * 요약 카드 렌더링
   */
  renderSummaryCard(dayData, emotionMeta) {
    const dateElement = qs('.col-main .card:nth-of-type(1) .card__head .date');
    const pillElement = qs('.col-main .card:nth-of-type(1) .card__head .pill');
    const summaryElement = qs('.col-main .card:nth-of-type(1) .summary');
    
    if (dateElement) {
      dateElement.textContent = dayData.date;
    }
    
    if (pillElement) {
      pillElement.style.setProperty('--c', emotionMeta.cssVar);
      pillElement.textContent = `${emotionMeta.emoji} ${emotionMeta.label}`;
      pillElement.setAttribute('aria-label', `${emotionMeta.label} 감정`);
    }
    
    if (summaryElement) {
      summaryElement.textContent = dayData.summary || '';
    }
  }
  
  /**
   * 투두리스트 카드 렌더링
   */
  renderTodoCard(dayData) {
    const todosList = qs('.col-main .card:nth-of-type(3) .todos');
    
    if (!todosList) return;
    
    todosList.innerHTML = '';
    
    (dayData.todos || []).forEach((todo, index) => {
      const todoItem = typeof todo === 'string' ? { text: todo, done: false } : todo;
      const listElement = document.createElement('li');
      
      listElement.innerHTML = `
        <label>
          <input type="checkbox" ${todoItem.done ? 'checked' : ''} 
                 aria-describedby="todo-${index}-desc" /> 
          ${escapeHtml(todoItem.text || '')}
          <span class="due" id="todo-${index}-desc">오늘</span>
        </label>
      `;
      
      todosList.appendChild(listElement);
    });
    
    // 투두 체크 상태 변경 이벤트 (디바운스 적용)
    todosList.addEventListener('change', 
      debounce(async () => {
        await this.saveTodoChanges(dayData.date);
      }, 350)
    );
  }
  
  /**
   * 감정 카드 렌더링
   */
  renderEmotionCard(dayData, emotionMeta) {
    const swatchElement = qs('.emotion-card .swatch');
    const emojiElement = qs('.emotion-card .swatch__emoji');
    const nameElement = qs('.emotion-card .emotion-name');
    const negBarElement = qs('.emotion-card .neg-bar');
    const negPctElement = qs('.emotion-card .neg-pct');
    
    if (swatchElement) {
      swatchElement.style.setProperty('--swatch', emotionMeta.cssVar);
    }
    
    if (emojiElement) {
      emojiElement.textContent = emotionMeta.emoji;
    }
    
    if (nameElement) {
      nameElement.textContent = emotionMeta.label;
    }
    
    // 부정적 감정 비율 설정
    const negativePercentage = typeof dayData.negPct === 'number' 
      ? dayData.negPct 
      : getDefaultNegativePercentage(emotionMeta);
    
    if (negBarElement) {
      const clampedPercentage = Math.max(0, Math.min(100, negativePercentage));
      negBarElement.style.setProperty('--neg', String(clampedPercentage));
      negBarElement.setAttribute('aria-label', `부정적 감정 ${clampedPercentage}%`);
    }
    
    if (negPctElement) {
      negPctElement.textContent = `${negativePercentage}%`;
    }
  }
  
  /**
   * 투두 변경사항 저장
   */
  async saveTodoChanges(date) {
    const todosList = qs('.col-main .card:nth-of-type(3) .todos');
    if (!todosList) return;
    
    const inputs = qsa('input[type="checkbox"]', todosList);
    const labels = qsa('label', todosList);
    
    const todos = inputs.map((input, index) => ({
      text: labels[index]?.textContent?.trim() || '',
      done: input.checked
    }));
    
    try {
      await updateDayData(date, { todos });
      console.log('투두 변경사항이 저장되었습니다.');
    } catch (error) {
      console.error('투두 저장 실패:', error);
    }
  }
}

// 분석 페이지에서만 초기화
if (qs('.result-wrap') || qs('#loading')) {
  new Analysis();
}
