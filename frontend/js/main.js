/**
 * main.js — 메인 페이지: 통계(요약 패널) + 기록 목록 표시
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
  $("my-team").textContent = MyTeam.get() || stats.my_team || "–";  // 선택한 내 팀 우선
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
      const memoAttr = g.memo ? ` title="${escapeHtml(g.memo)}"` : "";
      return `
        <div class="table__row" role="row"${memoAttr}>
          <span class="col col--date" role="cell">${formatDate(g.game_date)}</span>
          <span class="col col--match" role="cell">
            <span class="match__mine">${escapeHtml(g.my_team)}</span><span class="match__vs">vs</span>${escapeHtml(g.opponent_team)}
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

async function init() {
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
