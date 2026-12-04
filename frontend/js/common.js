/**
 * common.js — 여러 페이지에서 같이 쓰는 상수와 응원팀 저장
 */

/* ---------- KBO 구단 (DB 없이 프론트 상수로 관리) ---------- */
const TEAMS = [
  "LG 트윈스",
  "한화 이글스",
  "SSG 랜더스",
  "삼성 라이온즈",
  "NC 다이노스",
  "KT 위즈",
  "롯데 자이언츠",
  "KIA 타이거즈",
  "두산 베어스",
  "키움 히어로즈",
];

/* ---------- 내 응원팀 (브라우저 localStorage에 저장) ---------- */
const MY_TEAM_KEY = "ballog_my_team";

const MyTeam = {
  get() {
    try {
      const team = localStorage.getItem(MY_TEAM_KEY);
      return TEAMS.includes(team) ? team : null;
    } catch {
      return null;
    }
  },
  set(team) {
    try {
      localStorage.setItem(MY_TEAM_KEY, team);
    } catch {
      // 저장이 막힌 환경(시크릿 모드 등)이면 이번 방문 동안만 사용
    }
  },
};

/* ---------- 구단 대표색 (로고 대신 색으로 팀 표시) ----------
 * primary: 대표색 / on: 대표색 위에 올리는 글자색 (대비 확보용)
 * 값은 참고용 — 정확한 색은 각 구단 브랜드 가이드로 확인 후 바꿔도 됨
 */
const TEAM_COLORS = {
  "LG 트윈스":     { primary: "#C30452", on: "#ffffff" },
  "한화 이글스":   { primary: "#FF6600", on: "#18181b" },  // 밝은 주황 → 검은 글자
  "SSG 랜더스":    { primary: "#CE0E2D", on: "#ffffff" },
  "삼성 라이온즈": { primary: "#074CA1", on: "#ffffff" },
  "NC 다이노스":   { primary: "#315288", on: "#ffffff" },
  "KT 위즈":       { primary: "#000000", on: "#ffffff" },
  "롯데 자이언츠": { primary: "#041E42", on: "#ffffff" },
  "KIA 타이거즈":  { primary: "#EA0029", on: "#ffffff" },
  "두산 베어스":   { primary: "#131230", on: "#ffffff" },
  "키움 히어로즈": { primary: "#570514", on: "#ffffff" },
};

function teamColor(team) {
  return TEAM_COLORS[team] || { primary: "#18181b", on: "#ffffff" };
}

/** 내 응원팀 색을 페이지 전체 포인트 색(--color-primary)으로 적용 */
function applyTeamTheme(team) {
  const root = document.documentElement.style;
  if (!TEAM_COLORS[team]) {
    root.removeProperty("--color-primary");
    root.removeProperty("--color-on-primary");
    return;
  }
  const { primary, on } = teamColor(team);
  root.setProperty("--color-primary", primary);
  root.setProperty("--color-on-primary", on);
}

applyTeamTheme(MyTeam.get());
