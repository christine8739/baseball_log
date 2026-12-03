# DB 연결(engine) · Session · get_db
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# 환경변수에서 읽고, 없으면 로컬 도커 MySQL로 접속
DB_URL = os.environ.get(
    "DATABASE_URL",
    "mysql+pymysql://root:1234@127.0.0.1:3307/ballog_db?charset=utf8mb4",
)

db_engine = create_engine(DB_URL, echo=True)  # echo=True: 실행되는 SQL을 로그로 보여줌
db_session = sessionmaker(autocommit=False, autoflush=False, bind=db_engine)

Base = declarative_base()

def get_db():
    with db_session() as session:
        yield session