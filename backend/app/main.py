# FastAPI 앱 생성, Router 연결, frontend/ 서빙
from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app import models  # noqa: F401  모델을 불러와야 create_all이 테이블을 앎
from app.database import Base, db_engine
from app.routers import games, statistics

Base.metadata.create_all(bind=db_engine)  # 테이블 없으면 생성

app = FastAPI(title="Ballog API")

app.include_router(games.router)
app.include_router(statistics.router)

# /api/* 이외의 요청은 frontend/ 파일로 응답 (라우터 등록 뒤에 둬야 함)
FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend"
app.mount("/", StaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
