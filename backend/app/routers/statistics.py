# /api/statistics (승률 통계)
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

import app.cruds.game as game_crud
import app.schemas.statistics as statistics_schema
from app.database import get_db

router = APIRouter(prefix="/api", tags=["statistics"])


def judge(my_score: int, opponent_score: int) -> str:
    if my_score > opponent_score:
        return "WIN"
    if my_score < opponent_score:
        return "LOSE"
    return "DRAW"


@router.get("/statistics", response_model=statistics_schema.StatisticsResponse)
def get_statistics(my_team: str | None = None, db: Session = Depends(get_db)):
    # ?my_team=LG 트윈스 처럼 주면 그 팀 기록만으로 계산, 없으면 전체
    games = game_crud.get_games(db, my_team)  # 최신순
    results = [judge(g.my_score, g.opponent_score) for g in games]

    wins = results.count("WIN")
    losses = results.count("LOSE")
    draws = results.count("DRAW")
    # 승률 = 승 / (승 + 패) × 100, 무승부 제외, 0경기면 0
    win_rate = round(wins / (wins + losses) * 100, 1) if wins + losses else 0.0

    return statistics_schema.StatisticsResponse(
        my_team=my_team or (games[0].my_team if games else None),  # 요청한 팀, 없으면 가장 최근 기록의 응원팀
        total=len(games),
        wins=wins,
        losses=losses,
        draws=draws,
        win_rate=win_rate,
        recent=results[:5],  # 최근 5경기
    )
