/**
 * form.js — 기록 추가 페이지
 *  - 구단·구장 select 옵션 채우기 (DB 없이 프론트 상수로 관리)
 *  - 구장은 응원팀·상대팀의 홈구장만 보여줌 (팀을 안 고르면 전체)
 *  - 점수 입력 시 결과(승/패/무) 미리보기
 *  - 응원팀 = 상대팀이면 저장 버튼 비활성화
 *  - 입력값 검증 후 POST /api/games
 *  - 응원팀은 선택해 둔 내 팀(없으면 가장 최근 기록의 팀)으로 미리 선택
 */

/* ---------- 상수: 구장 (구단 TEAMS는 common.js) ---------- */
const STADIUMS = [
  "잠실야구장",
  "고척스카이돔",
  "인천SSG랜더스필드",
  "수원KT위즈파크",
  "대전한화생명볼파크",
  "대구삼성라이온즈파크",
  "광주기아챔피언스필드",
  "창원NC파크",
  "사직야구장",
  "포항야구장",
  "울산문수야구장",
  "청주야구장",
];

/* 구단별 홈구장 (제2구장 포함) */
const HOME_STADIUMS = {
  "LG 트윈스":     ["잠실야구장"],
  "두산 베어스":   ["잠실야구장"],
  "키움 히어로즈": ["고척스카이돔"],
  "SSG 랜더스":    ["인천SSG랜더스필드"],
  "KT 위즈":       ["수원KT위즈파크"],
  "한화 이글스":   ["대전한화생명볼파크", "청주야구장"],
  "삼성 라이온즈": ["대구삼성라이온즈파크", "포항야구장"],
  "KIA 타이거즈":  ["광주기아챔피언스필드"],
  "NC 다이노스":   ["창원NC파크"],
  "롯데 자이언츠": ["사직야구장", "울산문수야구장"],
};

const RESULT_LABEL = { WIN: "승", LOSE: "패", DRAW: "무" };
const RESULT_CLASS = { WIN: "win", LOSE: "lose", DRAW: "draw" };

const form = document.getElementById("game-form");
const el = {
  date: document.getElementById("game_date"),
  myTeam: document.getElementById("my_team"),
  oppTeam: document.getElementById("opponent_team"),
  stadium: document.getElementById("stadium"),
  myScore: document.getElementById("my_score"),
  oppScore: document.getElementById("opponent_score"),
  memo: document.getElementById("memo"),
  result: document.getElementById("result-preview"),
  saveBtn: document.getElementById("save-btn"),
  formError: document.getElementById("form-error"),
};

let submitting = false;

/* ---------- 초기화 ---------- */
function fillOptions(select, items) {
  items.forEach((name) => select.add(new Option(name, name)));
}

function todayString() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/* ---------- 값 읽기 ---------- */
/** 0 이상 정수면 숫자, 아니면 null */
function parseScore(input) {
  const raw = input.value.trim();
  if (raw === "" || !/^\d+$/.test(raw)) return null;
  return Number(raw);
}

function judgeResult(my, opp) {
  if (my > opp) return "WIN";
  if (my < opp) return "LOSE";
  return "DRAW";
}

/* ---------- 에러 표시 ---------- */
function setFieldError(key, message) {
  const errorEl = form.querySelector(`[data-error-for="${key}"]`);
  if (errorEl) errorEl.textContent = message || "";

  const targets =
    key === "score"
      ? [el.myScore.closest(".score-box"), el.oppScore.closest(".score-box")]
      : [document.getElementById(key)?.closest(".field")];
  targets.forEach((t) => t && t.classList.toggle("has-error", Boolean(message)));
}

function clearErrors() {
  ["game_date", "my_team", "opponent_team", "stadium", "score"].forEach((k) => setFieldError(k, ""));
  el.formError.hidden = true;
  el.formError.textContent = "";
}

/* ---------- 실시간 갱신 ---------- */
function updateResultPreview() {
  const my = parseScore(el.myScore);
  const opp = parseScore(el.oppScore);

  if (my === null || opp === null) {
    el.result.className = "result-tag result-tag--none";
    el.result.textContent = "–";
    return;
  }
  const r = judgeResult(my, opp);
  el.result.className = `result-tag result-tag--${RESULT_CLASS[r]}`;
  el.result.textContent = RESULT_LABEL[r];
}

/** 고른 두 팀의 홈구장만 구장 목록에 남김 (같은 구장은 한 번만) */
function updateStadiumOptions() {
  const picked = [el.myTeam.value, el.oppTeam.value].filter(Boolean);
  const list = picked.length
    ? STADIUMS.filter((s) => picked.some((t) => (HOME_STADIUMS[t] || []).includes(s)))
    : STADIUMS;

  const prev = el.stadium.value;
  el.stadium.length = 1;  // "구장을 선택하세요"만 남기고 비움
  fillOptions(el.stadium, list);

  if (list.includes(prev)) el.stadium.value = prev;                 // 고른 구장이 남아 있으면 유지
  else if (picked.length === 2 && list.length === 1) el.stadium.value = list[0];  // 하나뿐이면 자동 선택 (예: LG vs 두산 → 잠실)
  else el.stadium.value = "";
  if (el.stadium.value) setFieldError("stadium", "");
}

function isSameTeam() {
  return el.myTeam.value !== "" && el.myTeam.value === el.oppTeam.value;
}

function updateTeamState() {
  const same = isSameTeam();
  setFieldError("opponent_team", same ? "응원팀과 상대팀은 같을 수 없습니다." : "");
  el.saveBtn.disabled = same || submitting;
}

/* ---------- 검증 ---------- */
function validate() {
  clearErrors();
  let ok = true;

  if (!el.date.value) { setFieldError("game_date", "날짜를 선택해 주세요."); ok = false; }
  if (!el.myTeam.value) { setFieldError("my_team", "응원팀을 선택해 주세요."); ok = false; }
  if (!el.oppTeam.value) { setFieldError("opponent_team", "상대팀을 선택해 주세요."); ok = false; }
  else if (isSameTeam()) { setFieldError("opponent_team", "응원팀과 상대팀은 같을 수 없습니다."); ok = false; }
  if (!el.stadium.value) { setFieldError("stadium", "구장을 선택해 주세요."); ok = false; }

  if (parseScore(el.myScore) === null || parseScore(el.oppScore) === null) {
    setFieldError("score", "점수는 0 이상의 정수로 입력해 주세요.");
    ok = false;
  }
  return ok;
}

/* ---------- 저장 ---------- */
async function handleSubmit(e) {
  e.preventDefault();
  if (submitting || !validate()) return;

  const payload = {
    game_date: el.date.value,
    my_team: el.myTeam.value,
    opponent_team: el.oppTeam.value,
    stadium: el.stadium.value,
    my_score: parseScore(el.myScore),
    opponent_score: parseScore(el.oppScore),
    memo: el.memo.value.trim() || null,
  };

  submitting = true;
  el.saveBtn.disabled = true;
  el.saveBtn.textContent = "저장 중…";

  try {
    await api.createGame(payload);
    window.location.href = "/";
  } catch (err) {
    el.formError.textContent = err.message || "저장에 실패했습니다.";
    el.formError.hidden = false;
    submitting = false;
    el.saveBtn.textContent = "저장";
    updateTeamState();
  }
}

/* ---------- 응원팀 미리 선택 ---------- */
// 1순위: 응원팀 선택 페이지에서 고른 팀 / 2순위: 가장 최근 기록의 응원팀
async function presetMyTeam() {
  const saved = MyTeam.get();
  if (saved) {
    el.myTeam.value = saved;
    updateTeamState();
    updateStadiumOptions();
    return;
  }
  try {
    const stats = await api.getStatistics();
    if (stats.my_team && !el.myTeam.value) {
      el.myTeam.value = stats.my_team;
      updateTeamState();
      updateStadiumOptions();
    }
  } catch {
    // 불러오지 못해도 직접 고르면 되므로 무시
  }
}

/* ---------- 이벤트 연결 ---------- */
function init() {
  fillOptions(el.myTeam, TEAMS);
  fillOptions(el.oppTeam, TEAMS);
  updateStadiumOptions();
  el.date.value = todayString();
  el.date.max = todayString();

  el.myTeam.addEventListener("change", () => { setFieldError("my_team", ""); updateTeamState(); updateStadiumOptions(); });
  el.oppTeam.addEventListener("change", () => { updateTeamState(); updateStadiumOptions(); });
  el.date.addEventListener("change", () => setFieldError("game_date", ""));
  el.stadium.addEventListener("change", () => setFieldError("stadium", ""));

  [el.myScore, el.oppScore].forEach((input) => {
    // 음수, 소수점, 지수 표기 입력 막기
    input.addEventListener("keydown", (e) => {
      if (["-", "+", ".", "e", "E"].includes(e.key)) e.preventDefault();
    });
    input.addEventListener("input", () => {
      setFieldError("score", "");
      updateResultPreview();
    });
  });

  form.addEventListener("submit", handleSubmit);
  updateResultPreview();
  updateTeamState();
  presetMyTeam();
}

document.addEventListener("DOMContentLoaded", init);
