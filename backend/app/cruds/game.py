# games 테이블 DB 조작 (생성, 목록 조회, 상세 조회)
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


def get_games(db: Session, my_team: str | None = None) -> list[Game]:
    query = select(Game)
    if my_team:  # 응원팀을 주면 그 팀을 응원한 기록만
        query = query.where(Game.my_team == my_team)
    # 최신순 (같은 날짜면 나중에 등록한 것 먼저)
    result = db.execute(query.order_by(Game.game_date.desc(), Game.id.desc()))
    return result.scalars().all()


def get_game(db: Session, game_id: int) -> Game | None:
    return db.get(Game, game_id)  # 없으면 None
