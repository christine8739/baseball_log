/**
 * main.js — 메인 페이지: 통계(요약 패널) + 기록 목록 + 경기 상세 모달
 */

const RESULT_LABEL = { WIN: "승", LOSE: "패", DRAW: "무" };
const RESULT_CLASS = { WIN: "win", LOSE: "lose", DRAW: "draw" };

const $ = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** "2026-05-03" → "2026.05.03" */
function formatDate(isoDate) {
  return (isoDate || "").slice(0, 10).replace(/-/g, ".");
}

/* ---------- 요약 패널 ---------- */
function renderStatistics(stats) {
  const team = MyTeam.get() || stats.my_team;  // 선택한 내 팀 우선
  $("my-team").innerHTML = team
    ? `<span class="team-dot" style="--dot: ${teamColor(team).primary}"></span>${escapeHtml(team)}`
    : "–";
  $("win-rate").textContent = stats.total > 0 ? Number(stats.win_rate).toFixed(1) : "–";
  $("stat-total").textContent = stats.total;
  $("stat-wins").textContent = stats.wins;
  $("stat-losses").textContent = stats.losses;
  $("stat-draws").textContent = stats.draws;

  // 최근 5경기: 부족한 칸은 빈칸으로 채움
  const recent = (stats.recent || []).slice(0, 5);
  const cells = [];
  for (let i = 0; i < 5; i++) {
    const r = recent[i];
    cells.push(
      r
        ? `<li class="is-${RESULT_CLASS[r]}" title="${RESULT_LABEL[r]}">${RESULT_LABEL[r]}</li>`
        : `<li class="is-empty" aria-label="기록 없음"></li>`
    );
  }
  $("recent-list").innerHTML = cells.join("");
}

/* ---------- 기록 표 ---------- */
function renderGames(games) {
  $("record-count").textContent = games.length;

  const isEmpty = games.length === 0;
  $("empty-state").hidden = !isEmpty;
  $("record-body").hidden = isEmpty;
  if (isEmpty) return;

  $("record-body").innerHTML = games
    .map((g) => {
      const result = g.result;
      return `
        <div class="table__row table__row--link" role="row" tabindex="0" data-id="${g.id}"
             aria-label="${escapeHtml(g.my_team)} 대 ${escapeHtml(g.opponent_team)} 상세 보기">
          <span class="col col--date" role="cell">${formatDate(g.game_date)}</span>
          <span class="col col--match" role="cell">
            <span class="team-dot" style="--dot: ${teamColor(g.my_team).primary}"></span><span class="match__mine">${escapeHtml(g.my_team)}</span><span class="match__vs">vs</span><span class="team-dot" style="--dot: ${teamColor(g.opponent_team).primary}"></span>${escapeHtml(g.opponent_team)}
          </span>
          <span class="col col--stadium" role="cell">${escapeHtml(g.stadium)}</span>
          <span class="col col--score" role="cell">${g.my_score} : ${g.opponent_score}</span>
          <span class="col col--result" role="cell">
            <span class="result-tag result-tag--${RESULT_CLASS[result]}">${RESULT_LABEL[result]}</span>
          </span>
        </div>`;
    })
    .join("");
}

function renderError(message) {
  $("record-body").hidden = true;
  $("empty-state").hidden = true;
  $("error-state").hidden = false;
  $("error-state").textContent = message;
}

/* ---------- 경기 상세 모달 ---------- */
const dialog = $("game-dialog");
let openedId = null;  // 빠르게 다른 경기를 누르면 이전 응답은 무시

function showDialogStatus(message, isError = false) {
  $("dialog-content").hidden = true;
  $("dialog-status").hidden = false;
  $("dialog-status").textContent = message;
  $("dialog-status").classList.toggle("is-error", isError);
}

function renderGameDetail(g) {
  // 사용자가 쓴 텍스트는 모두 textContent로 (XSS 방지)
  $("dialog-band").style.background = teamColor(g.my_team).primary;
  $("dialog-meta").textContent = `${formatDate(g.game_date)} · ${g.stadium}`;
  $("dialog-match").textContent = `${g.my_team} vs ${g.opponent_team}`;
  $("dialog-score").textContent = `${g.my_score} : ${g.opponent_score}`;
  $("dialog-result").className = `result-tag result-tag--${RESULT_CLASS[g.result]}`;
  $("dialog-result").textContent = RESULT_LABEL[g.result];

  const memo = (g.memo || "").trim();
  $("dialog-memo").textContent = memo || "작성한 메모가 없어요.";
  $("dialog-memo").classList.toggle("is-empty", !memo);

  $("dialog-status").hidden = true;
  $("dialog-content").hidden = false;
}

async function openGameDialog(id) {
  openedId = id;
  $("dialog-band").style.background = "var(--color-primary)";
  showDialogStatus("불러오는 중…");
  if (!dialog.open) dialog.showModal();  // ESC 닫기·포커스 가두기는 <dialog>가 처리

  try {
    const game = await api.getGame(id);
    if (openedId === id) renderGameDetail(game);
  } catch (err) {
    if (openedId === id) showDialogStatus(err.message || "기록을 불러오지 못했어요.", true);
  }
}

function initDialog() {
  $("dialog-close").addEventListener("click", () => dialog.close());
  // 바깥(어두운 배경) 클릭 시 닫기
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener("close", () => { openedId = null; });

  const body = $("record-body");
  body.addEventListener("click", (e) => {
    const row = e.target.closest(".table__row[data-id]");
    if (row) openGameDialog(Number(row.dataset.id));
  });
  body.addEventListener("keydown", (e) => {
    const row = e.target.closest(".table__row[data-id]");
    if (row && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      openGameDialog(Number(row.dataset.id));
    }
  });
}

async function init() {
  initDialog();
  try {
    const myTeam = MyTeam.get();  // 선택한 응원팀의 기록만 불러오기
    const [stats, games] = await Promise.all([api.getStatistics(myTeam), api.getGames(myTeam)]);
    renderStatistics(stats);
    renderGames(games);
  } catch (err) {
    renderStatistics({ my_team: null, total: 0, wins: 0, losses: 0, draws: 0, win_rate: 0, recent: [] });
    renderError(err.message || "데이터를 불러오지 못했습니다.");
  }
}

document.addEventListener("DOMContentLoaded", init);
