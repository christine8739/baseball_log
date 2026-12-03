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
