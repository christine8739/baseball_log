/**
 * api.js — 백엔드 API 호출 함수 모음
 *
 *   POST /api/games       기록 등록
 *   GET  /api/games       기록 목록 조회 (최신순, memo 제외)
 *   GET  /api/games/{id}  기록 상세 조회 (memo 포함)
 *   GET  /api/statistics  응원팀, 승·패·무, 승률, 최근 5경기
 *
 * ⚠️ USE_MOCK
 *   백엔드가 완성되기 전까지는 true → 브라우저 localStorage로 동작 확인.
 *   FastAPI 백엔드를 붙이면 false로 바꾸면 끝.
 */
const USE_MOCK = false;

// FastAPI가 frontend/를 같이 서빙하므로 같은 origin → 빈 문자열이면 됨
const API_BASE = "";

/** 응답 에러를 사람이 읽을 수 있는 메시지로 변환 (FastAPI 422 detail 대응) */
class ApiError extends Error {
  constructor(status, detail) {
    super(ApiError.toMessage(status, detail));
    this.status = status;
    this.detail = detail;
  }

  static toMessage(status, detail) {
    if (Array.isArray(detail)) {
      // Pydantic v2는 직접 만든 에러 앞에 "Value error, "를 붙여서 떼어 냄
      return detail
        .map((d) => (d.msg || JSON.stringify(d)).replace(/^Value error, /, ""))
        .join("\n");
    }
    if (typeof detail === "string") return detail;
    return `요청에 실패했습니다. (HTTP ${status})`;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(API_BASE + path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch (e) {
    throw new ApiError(0, "서버에 연결할 수 없습니다. 서버가 실행 중인지 확인해 주세요.");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data && data.detail);
  return data;
}

/** 응원팀이 있으면 ?my_team=... 붙이기 (한글·공백은 인코딩) */
function teamQuery(myTeam) {
  return myTeam ? `?my_team=${encodeURIComponent(myTeam)}` : "";
}

/* ---------------- 실제 API ---------------- */
const realApi = {
  /** @returns {Promise<GameSummary[]>} */
  getGames: (myTeam) => request("/api/games" + teamQuery(myTeam)),

  /** @param {number} id  @returns {Promise<GameResponse>} */
  getGame: (id) => request(`/api/games/${encodeURIComponent(id)}`),

  /** @param {GameCreate} game  @returns {Promise<GameResponse>} */
  createGame: (game) =>
    request("/api/games", { method: "POST", body: JSON.stringify(game) }),

  /** @returns {Promise<StatisticsResponse>} */
  getStatistics: (myTeam) => request("/api/statistics" + teamQuery(myTeam)),
};

/* ---------------- Mock API (localStorage) ----------------
 * 백엔드와 같은 규칙으로 계산해서 응답 형식을 맞춰 둠.
 * (result는 저장하지 않고 점수로 계산 / 승률 = 승 ÷ (승+패) × 100, 소수 첫째 자리)
 */
const MOCK_KEY = "ballog_mock_games";

function judgeResult(myScore, oppScore) {
  if (myScore > oppScore) return "WIN";
  if (myScore < oppScore) return "LOSE";
  return "DRAW";
}

function mockLoad() {
  try {
    return JSON.parse(localStorage.getItem(MOCK_KEY)) || [];
  } catch {
    return [];
  }
}

function mockSortedGames() {
  return mockLoad()
    .map((g) => ({ ...g, result: judgeResult(g.my_score, g.opponent_score) }))
    .sort((a, b) =>
      b.game_date.localeCompare(a.game_date) || b.created_at.localeCompare(a.created_at)
    );
}

const mockApi = {
  async getGames() {
    return mockSortedGames().map(({ memo, ...summary }) => summary);  // 목록엔 memo 없음
  },

  async getGame(id) {
    const game = mockSortedGames().find((g) => g.id === Number(id));
    if (!game) throw new ApiError(404, "기록을 찾을 수 없습니다.");
    return game;
  },

  async createGame(game) {
    const detail = [];
    ["game_date", "my_team", "opponent_team", "stadium"].forEach((k) => {
      if (!game[k]) detail.push({ msg: `${k} 값이 필요합니다.` });
    });
    if (!Number.isInteger(game.my_score) || game.my_score < 0 ||
        !Number.isInteger(game.opponent_score) || game.opponent_score < 0) {
      detail.push({ msg: "점수는 0 이상의 정수여야 합니다." });
    }
    if (game.my_team && game.my_team === game.opponent_team) {
      detail.push({ msg: "응원팀과 상대팀은 같을 수 없습니다." });
    }
    if (detail.length) throw new ApiError(422, detail);

    const games = mockLoad();
    const saved = {
      id: games.reduce((max, g) => Math.max(max, g.id), 0) + 1,
      ...game,
      memo: game.memo || null,
      created_at: new Date().toISOString(),
    };
    games.push(saved);
    localStorage.setItem(MOCK_KEY, JSON.stringify(games));
    return { ...saved, result: judgeResult(saved.my_score, saved.opponent_score) };
  },

  async getStatistics() {
    const games = mockSortedGames();
    const wins = games.filter((g) => g.result === "WIN").length;
    const losses = games.filter((g) => g.result === "LOSE").length;
    const draws = games.filter((g) => g.result === "DRAW").length;
    const decided = wins + losses;
    return {
      my_team: games.length ? games[0].my_team : null,
      total: games.length,
      wins,
      losses,
      draws,
      win_rate: decided ? Math.round((wins / decided) * 1000) / 10 : 0,
      recent: games.slice(0, 5).map((g) => g.result),
    };
  },
};

const api = USE_MOCK ? mockApi : realApi;

/**
 * @typedef {Object} GameCreate
 * @property {string} game_date      YYYY-MM-DD
 * @property {string} my_team
 * @property {string} opponent_team
 * @property {string} stadium
 * @property {number} my_score       0 이상 정수
 * @property {number} opponent_score 0 이상 정수
 * @property {string|null} [memo]
 *
 * @typedef {Omit<GameCreate, "memo"> & {id:number, result:"WIN"|"LOSE"|"DRAW", created_at:string}} GameSummary  목록용
 * @typedef {GameSummary & {memo:string|null}} GameResponse  상세용
 *
 * @typedef {Object} StatisticsResponse
 * @property {string|null} my_team
 * @property {number} total
 * @property {number} wins
 * @property {number} losses
 * @property {number} draws
 * @property {number} win_rate
 * @property {("WIN"|"LOSE"|"DRAW")[]} recent  최신순 최대 5개
 */
