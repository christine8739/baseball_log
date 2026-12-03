# 테스트용 DB · TestClient 설정
import os

# app을 import하기 전에 DB 주소를 SQLite로 바꿔 둠 → 실제 MySQL을 건드리지 않음
os.environ["DATABASE_URL"] = "sqlite:///./test_import.db"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app

# 테스트 전용 인메모리 SQLite (테스트가 끝나면 사라짐)
test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,  # 모든 요청이 같은 메모리 DB를 쓰도록
)
TestSession = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def get_test_db():
    with TestSession() as session:
        yield session


@pytest.fixture
def client():
    # 매 테스트마다 빈 테이블로 시작
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    app.dependency_overrides[get_db] = get_test_db  # get_db → 테스트 DB로 교체
    yield TestClient(app)
    app.dependency_overrides.clear()


@pytest.fixture
def game_body():
    # 정상 입력 예시 (테스트마다 필요한 값만 바꿔서 사용)
    return {
        "game_date": "2026-05-01",
        "my_team": "LG 트윈스",
        "opponent_team": "두산 베어스",
        "stadium": "잠실야구장",
        "my_score": 5,
        "opponent_score": 3,
        "memo": "테스트 기록",
    }
