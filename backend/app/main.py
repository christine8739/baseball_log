# FastAPI 앱 생성, Router 연결, frontend/ 서빙
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from app import models  # noqa: F401  모델을 불러와야 create_all이 테이블을 앎
from app.database import Base, db_engine
from app.routers import games, statistics

Base.metadata.create_all(bind=db_engine)  # 테이블 없으면 생성

app = FastAPI(title="Ballog API")

app.include_router(games.router)
app.include_router(statistics.router)



class NoCacheStaticFiles(StaticFiles):
    """브라우저가 예전 HTML/CSS/JS를 캐시에서 쓰지 않고 매번 최신인지 확인하게 함"""

    async def get_response(self, path, scope):
        response = await super().get_response(path, scope)
        response.headers["Cache-Control"] = "no-cache"
        return response


FRONTEND_DIR = Path(__file__).resolve().parents[2] / "frontend"
NO_CACHE = {"Cache-Control": "no-cache"}

# 깔끔한 주소: /team (응원팀 선택), /new (기록 추가). 메인은 / 로 index.html이 열림
PAGES = {"team": "team.html", "new": "form.html"}


@app.get("/team", include_in_schema=False)
def team_page():
    return FileResponse(FRONTEND_DIR / PAGES["team"], headers=NO_CACHE)


@app.get("/new", include_in_schema=False)
def new_page():
    return FileResponse(FRONTEND_DIR / PAGES["new"], headers=NO_CACHE)


# 예전 .html 주소로 들어와도 깔끔한 주소로 이동
@app.get("/index.html", include_in_schema=False)
@app.get("/team.html", include_in_schema=False)
@app.get("/form.html", include_in_schema=False)
def old_html_redirect(request: Request):
    target = {"/index.html": "/", "/team.html": "/team", "/form.html": "/new"}[request.url.path]
    return RedirectResponse(target, status_code=301)


# 나머지 요청(/, css, js)은 frontend/ 파일로 응답 (위 경로들 뒤에 둬야 함)
app.mount("/", NoCacheStaticFiles(directory=FRONTEND_DIR, html=True), name="frontend")
