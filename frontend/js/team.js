/**
 * team.js — 응원팀 선택 페이지
 *  - 처음 방문: 팀을 고르면 메인으로 이동
 *  - 이미 고른 팀이 있으면 그 팀을 선택해 둔 채로 "변경" 모드
 */

const grid = document.getElementById("team-grid");
const submitBtn = document.getElementById("team-submit");
const current = MyTeam.get();

function renderTeams() {
  grid.innerHTML += TEAMS.map(
    (team, i) => `
      <label class="team-option" style="--opt-color: ${teamColor(team).primary}; --opt-on: ${teamColor(team).on}">
        <input type="radio" name="team" value="${team}" ${team === current ? "checked" : ""} />
        <span class="team-option__box">
          <span class="team-option__no">${String(i + 1).padStart(2, "0")}</span>
          <span class="team-dot" aria-hidden="true"></span>
          <span class="team-option__name">${team}</span>
        </span>
      </label>`
  ).join("");
}

function selectedTeam() {
  const checked = grid.querySelector('input[name="team"]:checked');
  return checked ? checked.value : null;
}

function updateButton() {
  const team = selectedTeam();
  submitBtn.disabled = !team;
  submitBtn.textContent = team ? `${team}로 시작하기` : "팀을 선택해 주세요";
  if (team && current) submitBtn.textContent = "저장";
}

function init() {
  renderTeams();

  // 이미 응원팀이 있으면 변경 모드
  if (current) {
    document.getElementById("team-eyebrow").textContent = "응원팀 변경";
    document.getElementById("team-cancel").hidden = false;
  }

  // 고르는 팀 색으로 버튼 등이 바로 바뀌어 미리보기
  grid.addEventListener("change", () => {
    applyTeamTheme(selectedTeam());
    updateButton();
  });
  document.getElementById("team-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const team = selectedTeam();
    if (!team) return;
    MyTeam.set(team);
    window.location.href = "/";
  });

  updateButton();
}

document.addEventListener("DOMContentLoaded", init);
