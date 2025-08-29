/* =============== 감정 메타데이터 =============== */

/**
 * 감정 메타데이터 정의
 */
export const EMOTIONS = {
  happy: {
    label: "행복",
    emoji: "🙂",
    class: "emo-happy",
    cssVar: "var(--emo-happy)",
    color: "#ffd166"
  },
  calm: {
    label: "안정",
    emoji: "🟢",
    class: "emo-calm",
    cssVar: "var(--emo-calm)",
    color: "#81d3b8"
  },
  anger: {
    label: "분노",
    emoji: "😡",
    class: "emo-anger",
    cssVar: "var(--emo-anger)",
    color: "#ef476f"
  },
  sad: {
    label: "슬픔",
    emoji: "😢",
    class: "emo-sad",
    cssVar: "var(--emo-sad)",
    color: "#5da9e9"
  },
  anxious: {
    label: "불안",
    emoji: "😟",
    class: "emo-anxious",
    cssVar: "var(--emo-anxious)",
    color: "#ffa62b"
  },
  tired: {
    label: "피곤",
    emoji: "🥱",
    class: "emo-tired",
    cssVar: "var(--emo-tired)",
    color: "#b08bbb"
  },
  neutral: {
    label: "중립",
    emoji: "😐",
    class: "emo-neutral",
    cssVar: "var(--emo-neutral)",
    color: "#c7cedb"
  }
};

/**
 * 감정 키로 메타데이터 가져오기
 * @param {string} emotionKey - 감정 키
 * @returns {Object} 감정 메타데이터
 */
export function getEmotionMeta(emotionKey) {
  return EMOTIONS[emotionKey] || EMOTIONS.neutral;
}

/**
 * 모든 감정 목록 가져오기
 * @returns {Array} 감정 메타데이터 배열
 */
export function getAllEmotions() {
  return Object.entries(EMOTIONS).map(([key, meta]) => ({
    key,
    ...meta
  }));
}

/**
 * 감정에 따른 기본 부정적 감정 비율 계산
 * @param {Object} emotionMeta - 감정 메타데이터
 * @returns {number} 부정적 감정 비율 (0-100)
 */
export function getDefaultNegativePercentage(emotionMeta) {
  const negativeMap = {
    "🙂 행복": 5,
    "🟢 안정": 8,
    "😐 중립": 20,
    "🥱 피곤": 35,
    "😟 불안": 45,
    "😢 슬픔": 55,
    "😡 분노": 65,
  };
  
  const key = `${emotionMeta.emoji} ${emotionMeta.label}`;
  return negativeMap[key] ?? 20;
}

/**
 * 감정 클래스를 요소에서 제거
 * @param {Element} element - 대상 요소
 */
export function removeEmotionClasses(element) {
  Object.values(EMOTIONS).forEach((meta) => {
    element.classList.remove(meta.class);
  });
}

/**
 * 감정 범례 HTML 생성
 * @returns {string} 범례 HTML
 */
export function createEmotionLegendHTML() {
  return getAllEmotions()
    .map(emotion => `
      <li>
        <span class="dot" style="--c: ${emotion.cssVar}"></span>
        ${emotion.label}
      </li>
    `)
    .join('');
}
