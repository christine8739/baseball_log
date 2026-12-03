# /api/games (기록 등록, 목록 조회)
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

import app.cruds.game as game_crud
import app.schemas.game as game_schema
from app.database import get_db

router = APIRouter(prefix="/api", tags=["games"])


@router.post("/games", response_model=game_schema.GameResponse, status_code=201)
def create_game(game_body: game_schema.GameCreate, db: Session = Depends(get_db)):
    return game_crud.create_game(db, game_body)


@router.get("/games", response_model=list[game_schema.GameResponse])
def list_games(my_team: str | None = None, db: Session = Depends(get_db)):
    # ?my_team=LG 트윈스 처럼 주면 그 팀 기록만, 없으면 전체
    return game_crud.get_games(db, my_team)
