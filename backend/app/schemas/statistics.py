# StatisticsResponse
from pydantic import BaseModel


class StatisticsResponse(BaseModel):
    my_team: str | None   # 가장 최근 기록의 응원팀 (기록 없으면 None)
    total: int
    wins: int
    losses: int
    draws: int
    win_rate: float       # 승 / (승 + 패) × 100
    recent: list[str]     # 최근 5경기 ["WIN", "LOSE", ...]