/* =========================================================
 * Emotion Diary - 통합 script.js (캘린더 + 분석 + 챗봇)
 *  - HTML/CSS 변경 없이 동작
 *  - 음성인식/감정분석은 서버가 수행
 *  - BASE만 실제 API 엔드포인트로 바꿔 쓰세요
 * ======================================================= */

/* =============== 공용 메타/유틸 =============== */
(function Common() {
  window.__ED__ = {
    META: {
      happy: {
        label: "행복",
        emoji: "🙂",
        cls: "emo-happy",
        var: "var(--emo-happy)",
      },
      calm: {
        label: "안정",
        emoji: "🟢",
        cls: "emo-calm",
        var: "var(--emo-calm)",
      },
      anger: {
        label: "분노",
        emoji: "😡",
        cls: "emo-anger",
        var: "var(--emo-anger)",
      },
      sad: {
        label: "슬픔",
        emoji: "😢",
        cls: "emo-sad",
        var: "var(--emo-sad)",
      },
      anxious: {
        label: "불안",
        emoji: "😟",
        cls: "emo-anxious",
        var: "var(--emo-anxious)",
      },
      tired: {
        label: "피곤",
        emoji: "🥱",
        cls: "emo-tired",
        var: "var(--emo-tired)",
      },
      neutral: {
        label: "중립",
        emoji: "😐",
        cls: "emo-neutral",
        var: "var(--emo-neutral)",
      },
    },
    esc: (s = "") =>
      s.replace(
        /[&<>"']/g,
        (m) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          }[m])
      ),
    qs: (s, r = document) => r.querySelector(s),
    qsa: (s, r = document) => Array.from(r.querySelectorAll(s)),
    todayStr: () => new Date().toISOString().slice(0, 10),
  };
})();

/* =============== EmotionAPI 어댑터 =============== */
(function API() {
  const BASE = "/api"; // ← 실제 서버 주소/프록시로 교체
  const CRED = "include"; // 세션쿠키면 include 유지
  const H = { "Content-Type": "application/json" };

  // 달력
  async function getMonth(year, month, signal) {
    const r = await fetch(`${BASE}/diary?year=${year}&month=${month}`, {
      credentials: CRED,
      headers: H,
      signal,
    });
    if (!r.ok) throw new Error("월 데이터 로드 실패");
    return r.json(); // { entries:[{date,emotion,summary,todos,advice}] }
  }
  async function getDay(date, signal) {
    const r = await fetch(`${BASE}/diary/${date}`, {
      credentials: CRED,
      headers: H,
      signal,
    });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error("일자 데이터 로드 실패");
    return r.json(); // {date, emotion, summary, cause?, todos, advice, negPct?}
  }
  async function patchDay(date, payload) {
    const r = await fetch(`${BASE}/diary/${date}`, {
      method: "PATCH",
      credentials: CRED,
      headers: H,
      body: JSON.stringify(payload),
    });
    if (!r.ok) throw new Error("일자 업데이트 실패");
    return r.json();
  }

  // 챗봇
  async function createChatSession(date) {
    const r = await fetch(`${BASE}/chat/sessions`, {
      method: "POST",
      credentials: CRED,
      headers: H,
      body: JSON.stringify({ date }),
    });
    if (!r.ok) throw new Error("세션 생성 실패");
    return r.json(); // {sessionId,greeting?}
  }
  async function postChatMessage(sessionId, text) {
    const r = await fetch(`${BASE}/chat/messages`, {
      method: "POST",
      credentials: CRED,
      headers: H,
      body: JSON.stringify({ sessionId, text }),
    });
    if (!r.ok) throw new Error("메시지 전송 실패");
    return r.json(); // {reply}
  }
  async function finalizeChat(sessionId, date) {
    const r = await fetch(
      `${BASE}/chat/sessions/${encodeURIComponent(sessionId)}/finalize`,
      {
        method: "POST",
        credentials: CRED,
        headers: H,
        body: JSON.stringify({ date }),
      }
    );
    if (!r.ok) throw new Error("최종 저장 실패");
    return r.json(); // {date, emotion, summary, todos, advice, negPct?}
  }

  window.EmotionAPI = {
    getMonth,
    getDay,
    patchDay,
    createChatSession,
    postChatMessage,
    finalizeChat,
  };
})();

/* =============== 캘린더 모듈 (변경 없음) =============== */
(function CalendarModule() {
  if (!document.querySelector(".calendar-wrap")) return;

  const { META, esc, qs, qsa } = window.__ED__;
  const grid = qs(".cal-grid");
  const aside = qs(".detail.card");
  const monthLabel = qs(".month-label");
  let aborter;

  function el(tag, cls, html) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function wipeEmotionClass(a) {
    Object.values(META).forEach((m) => a.classList.remove(m.cls));
  }
  function parseMonth() {
    const m = (monthLabel.textContent || "").match(/(\d{4})\D+(\d{1,2})/);
    const d = m ? new Date(+m[1], +m[2] - 1, 1) : new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1 };
  }
  function setLabel(y, m) {
    monthLabel.textContent = `${y}년 ${m}월`;
  }

  function buildGrid(y, m) {
    const first = new Date(y, m - 1, 1);
    const last = new Date(y, m, 0).getDate();
    const startW = first.getDay();
    const weekdays = ["일", "월", "화", "수", "목", "금", "토"];

    grid.innerHTML = "";
    weekdays.forEach((w) => grid.appendChild(el("div", "wday", w)));
    for (let i = 0; i < startW; i++) grid.appendChild(el("div", "blank", ""));
    for (let d = 1; d <= last; d++) {
      const dateStr = `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(
        2,
        "0"
      )}`;
      const a = el("a", "day", `<span class="num">${d}</span>`);
      a.href = `#d-${dateStr}`;
      a.dataset.date = dateStr;
      grid.appendChild(a);
    }
  }

  async function loadMonth(y, m) {
    aborter?.abort();
    aborter = new AbortController();
    buildGrid(y, m);
    setLabel(y, m);
    try {
      const { entries = [] } = await window.EmotionAPI.getMonth(
        y,
        m,
        aborter.signal
      );
      entries.forEach((ent) => {
        const a = qs(`a.day[data-date="${ent.date}"]`, grid);
        if (!a) return;
        wipeEmotionClass(a);
        a.classList.add((META[ent.emotion] || META.neutral).cls);
        if (!qs(".emo-dot", a)) a.appendChild(el("span", "emo-dot", ""));
      });
    } catch (e) {
      console.warn(e);
    }
  }

  async function showDetail(dateStr) {
    qsa(".detail .day-detail", aside).forEach((n) => n.remove());
    const art = el("article", "day-detail");
    art.id = `d-${dateStr}`;
    art.innerHTML = `<p class="summary">불러오는 중…</p>`;
    const empty = qs(".day-empty", aside);
    aside.insertBefore(art, empty || null);
    setTimeout(() => {
      location.hash = `#d-${dateStr}`;
    }, 0);
    try {
      const ent = await window.EmotionAPI.getDay(dateStr);
      if (!ent) {
        art.innerHTML = `<header class="day-detail__head"><div class="date">${dateStr}</div><div class="pill">기록 없음</div></header><p class="summary">이 날에는 기록이 없습니다.</p>`;
        return;
      }
      const meta = META[ent.emotion] || META.neutral;
      art.innerHTML = `
        <header class="day-detail__head">
          <div class="date">${ent.date}</div>
          <div class="pill" style="--c:${meta.var}">${meta.emoji} ${
        meta.label
      }</div>
        </header>
        <p class="summary">${esc(ent.summary || "")}</p>
        <h4>투두리스트</h4>
        <ul class="todos"></ul>
        ${ent.advice ? `<div class="advice">${esc(ent.advice)}</div>` : ""}`;
      const ul = qs("ul.todos", art);
      (ent.todos || []).forEach((t) => {
        const item = typeof t === "string" ? { text: t, done: false } : t;
        const li = document.createElement("li");
        li.innerHTML = `<label><input type="checkbox" ${
          item.done ? "checked" : ""
        }/> ${esc(item.text || "")}</label>`;
        ul.appendChild(li);
      });
    } catch (e) {
      console.warn(e);
      art.innerHTML = '<p class="summary">상세 정보를 불러오지 못했습니다.</p>';
    }
  }

  (function nav() {
    const prev = qs('.month-nav .nav-btn[aria-label="이전 달"]');
    const next = qs('.month-nav .nav-btn[aria-label="다음 달"]');
    function step(diff) {
      const cur = parseMonth();
      const d = new Date(cur.y, cur.m - 1 + diff, 1);
      loadMonth(d.getFullYear(), d.getMonth() + 1);
      location.hash = "#";
      document
        .querySelectorAll(".detail .day-detail")
        .forEach((n) => n.remove());
    }
    prev?.addEventListener("click", (e) => {
      e.preventDefault();
      step(-1);
    });
    next?.addEventListener("click", (e) => {
      e.preventDefault();
      step(+1);
    });
  })();

  window.addEventListener("hashchange", () => {
    const m = location.hash.match(/^#d-(\d{4}-\d{2}-\d{2})$/);
    if (m) showDetail(m[1]);
  });

  (function boot() {
    const now = new Date();
    loadMonth(now.getFullYear(), now.getMonth() + 1);
    const hm = location.hash.match(/^#d-(\d{4}-\d{2}-\d{2})$/);
    if (hm) showDetail(hm[1]);
  })();
})();

/* =============== 분석 페이지 모듈 =============== */
(function AnalysisModule() {
  const resultWrap = document.querySelector(".result-wrap");
  const loading = document.getElementById("loading");
  if (!resultWrap && !loading) return;

  const { META, esc, qs, todayStr } = window.__ED__;
  const date = new URL(location.href).searchParams.get("date") || todayStr();

  async function load() {
    try {
      const d = await window.EmotionAPI.getDay(date);
      if (!d) {
        loading && (loading.querySelector("h2").textContent = "기록이 없어요");
        return;
      }
      render(d);
      location.hash = "#result"; // 결과 화면으로 전환
    } catch (e) {
      console.warn(e);
      loading &&
        (loading.querySelector("h2").textContent = "불러오지 못했어요");
    }
  }

  function render(d) {
    const meta = META[d.emotion] || META.neutral;

    // 카드 #1 (요약)
    const dateEl = qs(".col-main .card:nth-of-type(1) .card__head .date");
    const pillEl = qs(".col-main .card:nth-of-type(1) .card__head .pill");
    const sumEl = qs(".col-main .card:nth-of-type(1) .summary");
    dateEl && (dateEl.textContent = d.date);
    if (pillEl) {
      pillEl.style.setProperty("--c", meta.var);
      pillEl.textContent = `${meta.emoji} ${meta.label}`;
    }
    sumEl && (sumEl.textContent = d.summary || "");

    // 카드 #2 (원인/조언)
    const causePill = qs(".col-main .card:nth-of-type(2) .cause-row .pill");
    const adviceEl = qs(".col-main .card:nth-of-type(2) .advice");
    causePill && (causePill.textContent = d.cause || "원인 미상");
    adviceEl && (adviceEl.textContent = d.advice || "");

    // 카드 #3 (투두)
    const todosUL = qs(".col-main .card:nth-of-type(3) .todos");
    if (todosUL) {
      todosUL.innerHTML = "";
      (d.todos || []).forEach((t) => {
        const item = typeof t === "string" ? { text: t, done: false } : t;
        const li = document.createElement("li");
        li.innerHTML = `<label><input type="checkbox" ${
          item.done ? "checked" : ""
        }/> ${esc(item.text || "")}</label>`;
        todosUL.appendChild(li);
      });
      // 체크 상태 변경 → 서버로 저장(디바운스)
      todosUL.addEventListener(
        "change",
        debounce(async () => {
          const labels = Array.from(todosUL.querySelectorAll("label"));
          const inputs = Array.from(
            todosUL.querySelectorAll('input[type="checkbox"]')
          );
          const todos = inputs.map((inp, i) => ({
            text: labels[i].textContent.trim(),
            done: inp.checked,
          }));
          try {
            await window.EmotionAPI.patchDay(d.date, { todos });
          } catch (e) {
            console.warn(e);
          }
        }, 350)
      );
    }

    // 우측 감정/네그바
    const swatch = qs(".emotion-card .swatch");
    const emoji = qs(".emotion-card .swatch__emoji");
    const name = qs(".emotion-card .emotion-name");
    const nbar = qs(".emotion-card .neg-bar");
    const npct = qs(".emotion-card .neg-pct");

    swatch && swatch.style.setProperty("--swatch", meta.var);
    emoji && (emoji.textContent = meta.emoji);
    name && (name.textContent = meta.label);

    const neg = typeof d.negPct === "number" ? d.negPct : defaultNeg(meta);
    if (nbar) {
      nbar.style.setProperty("--neg", String(Math.max(0, Math.min(100, neg))));
      nbar.setAttribute("aria-label", `부정적 감정 ${neg}%`);
    }
    npct && (npct.textContent = `${neg}%`);
  }

  function defaultNeg(meta) {
    // 서버가 negPct 안 줄 때 기본값
    const m = {
      "🙂 행복": 5,
      "🟢 안정": 8,
      "😐 중립": 20,
      "🥱 피곤": 35,
      "😟 불안": 45,
      "😢 슬픔": 55,
      "😡 분노": 65,
    };
    return m[`${meta.emoji} ${meta.label}`] ?? 20;
  }

  function debounce(fn, ms) {
    let t;
    return (...a) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...a), ms);
    };
  }

  load();
})();

/* =============== 챗봇 모듈 (텍스트만 API로 전송) =============== */
(function ChatModule() {
  const root = document.querySelector(".chat-wrap");
  if (!root) return;

  const { esc, qs, qsa, todayStr } = window.__ED__;
  const messagesEl = qs(".messages", root);
  const moreChips = qsa(".more-menu .chip", document);
  const endBtn = qs(".end-actions .btn--primary", document);
  const daySep = qs(".day-sep", root);
  const inputEl = qs(".input-bar input", document); // 있으면 사용
  const sendBtn = qs(".input-bar .send", document); // 있으면 사용

  const today = todayStr();
  daySep && (daySep.textContent = today);

  let sessionId = null;

  // 세션 시작
  (async function boot() {
    try {
      const { sessionId: sid, greeting } =
        await window.EmotionAPI.createChatSession(today);
      sessionId = sid;
      add(
        "bot",
        greeting ||
          "오늘 하루는 어땠나요? 가장 먼저 떠오르는 감정을 말해보세요."
      );
    } catch (e) {
      console.warn(e);
      add("bot", "세션을 시작하지 못했어요. 새로고침 후 다시 시도해주세요.");
    }
  })();

  // 말풍선
  function add(role, text) {
    const w = document.createElement("div");
    w.className = `bubble ${role === "bot" ? "bot" : "me"}`;
    w.innerHTML =
      role === "bot"
        ? `<div class="avatar">🤖</div><div class="content"><div class="name">감정일기</div><p>${esc(
            text
          )}</p></div>`
        : `<div class="content"><div class="name">나</div><p>${esc(
            text
          )}</p></div>`;
    messagesEl.appendChild(w);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  // 전송
  async function send(text) {
    const t = String(text || "").trim();
    if (!t) return;
    add("me", t);
    try {
      const { reply } = await window.EmotionAPI.postChatMessage(sessionId, t);
      add("bot", reply || "기록했어요.");
    } catch (e) {
      console.warn(e);
      add("bot", "메시지 전송 실패. 네트워크를 확인해주세요.");
    }
  }

  // 칩/입력 전송
  moreChips.forEach((b) =>
    b.addEventListener("click", () => send(b.textContent.trim()))
  );
  sendBtn?.addEventListener("click", () => {
    send(inputEl?.value);
    if (inputEl) inputEl.value = "";
  });
  inputEl?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      send(inputEl.value);
      inputEl.value = "";
    }
  });

  // 외부 음성 전사 훅(선택)
  window.ChatHooks = { onTranscript: (t) => send(t) };

  // 종료 → 서버 저장 → 캘린더 상세로 이동
  endBtn?.addEventListener("click", async (e) => {
    e.preventDefault(); // 모달의 a링크 기본 이동 막고, 저장 성공 후 이동
    try {
      const saved = await window.EmotionAPI.finalizeChat(sessionId, today);
      location.href = `calendar.html#d-${saved.date || today}`;
    } catch (err) {
      console.warn(err);
      add("bot", "저장에 실패했어요. 잠시 후 다시 시도해주세요.");
    }
  });
})();

const tabButtons = document.querySelectorAll(".tab-button");
const contentBoxes = document.querySelectorAll(".content-box");

tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    // 버튼 활성화 클래스 처리
    tabButtons.forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");

    // 내용 전환
    const targetId = button.getAttribute("data-target");
    contentBoxes.forEach((box) => {
      if (box.id === targetId) {
        box.classList.add("show");
      } else {
        box.classList.remove("show");
      }
    });
  }); // 이 줄까지가 button.addEventListener 의 끝
}); // 이
