# DB 모델 (Game → games 테이블)
from sqlalchemy import Column, Integer, String, Date, Text, DateTime, func

from app.database import Base

class Game(Base):
    __tablename__ = "games"

    id = Column(Integer, primary_key=True, autoincrement=True)
    game_date = Column(Date, nullable=False)
    my_team = Column(String(30), nullable=False)
    opponent_team = Column(String(30), nullable=False)
    stadium = Column(String(50), nullable=False)
    my_score = Column(Integer, nullable=False)
    opponent_score = Column(Integer, nullable=False)
    memo = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, server_default=func.now())