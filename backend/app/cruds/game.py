# games 테이블 DB 조작 (생성, 목록 조회)
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Game
from app.schemas.game import GameCreate


def create_game(db: Session, game_create: GameCreate) -> Game:
    game = Game(**game_create.model_dump())  # 스키마 → ORM 객체 (v1의 .dict())
    db.add(game)
    db.commit()
    db.refresh(game)  # id, created_at 채우기
    return game


def get_games(db: Session) -> list[Game]:
    # 최신순 (같은 날짜면 나중에 등록한 것 먼저)
    result = db.execute(select(Game).order_by(Game.game_date.desc(), Game.id.desc()))
    return result.scalars().all()
