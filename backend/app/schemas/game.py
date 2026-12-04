# GameCreate, GameSummary(목록용), GameResponse(상세용)
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, computed_field, model_validator


# 공통 필드
class GameBase(BaseModel):
    game_date: date
    my_team: str = Field(..., max_length=30, examples=["LG 트윈스"])
    opponent_team: str = Field(..., max_length=30, examples=["두산 베어스"])
    stadium: str = Field(..., max_length=50, examples=["잠실야구장"])
    my_score: int = Field(..., ge=0)          # 0 이상
    opponent_score: int = Field(..., ge=0)    # 0 이상


# 등록 요청
class GameCreate(GameBase):
    memo: str | None = None                   # 선택

    @model_validator(mode="after")
    def check_teams(self):
        if self.my_team == self.opponent_team:
            raise ValueError("응원팀과 상대팀은 같을 수 없습니다.")
        return self


# 목록 응답 (memo 제외 → 목록은 가볍게, 메모는 상세 API에서)
class GameSummary(GameBase):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)  # v1의 orm_mode = True

    @computed_field
    @property
    def result(self) -> str:  # 점수로 계산 (DB 저장 X)
        if self.my_score > self.opponent_score:
            return "WIN"
        if self.my_score < self.opponent_score:
            return "LOSE"
        return "DRAW"


# 상세 응답 (목록 정보 + memo)
class GameResponse(GameSummary):
    memo: str | None = None
