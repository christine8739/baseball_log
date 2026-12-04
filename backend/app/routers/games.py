# /api/games (기록 등록, 목록 조회, 상세 조회)
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

import app.cruds.game as game_crud
import app.schemas.game as game_schema
from app.database import get_db

router = APIRouter(prefix="/api", tags=["games"])


@router.post("/games", response_model=game_schema.GameResponse, status_code=201)
def create_game(game_body: game_schema.GameCreate, db: Session = Depends(get_db)):
    return game_crud.create_game(db, game_body)


@router.get("/games", response_model=list[game_schema.GameSummary])
def list_games(my_team: str | None = None, db: Session = Depends(get_db)):
    # ?my_team=LG 트윈스 처럼 주면 그 팀 기록만, 없으면 전체
    return game_crud.get_games(db, my_team)


@router.get("/games/{game_id}", response_model=game_schema.GameResponse)
def get_game(game_id: int, db: Session = Depends(get_db)):
    # 기록 하나 + 메모 (메인 화면에서 경기를 누르면 호출)
    game = game_crud.get_game(db, game_id)
    if game is None:
        raise HTTPException(status_code=404, detail="기록을 찾을 수 없습니다.")
    return game
