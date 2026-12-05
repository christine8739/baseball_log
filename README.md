# ⚾ Ballog

직접 관람한 KBO 경기를 기록하고 **내 직관 승률**을 확인하는 웹 서비스예요.

- 배포 주소: https://baseballlog-production.up.railway.app
- API 문서 (Swagger): https://baseballlog-production.up.railway.app/docs

## 주요 기능

| 기능 | 설명 |
| --- | --- |
| 응원팀 설정 | 첫 방문 시 응원팀을 고르면, 기록 추가할 때 자동으로 입력돼요. 메인에서 언제든 변경 가능 |
| 응원팀 컬러 테마 | 고른 응원팀의 대표색이 버튼·상단 띠·모달에 적용돼요 (구단 로고는 쓰지 않음) |
| 기록 등록 | 날짜, 응원팀, 상대팀, 구장, 점수, 감상평 입력. 점수를 넣으면 승/패/무 미리보기 |
| 구장 선택 | 응원팀·상대팀의 홈구장만 보여주고, 구장이 하나뿐이면 자동 선택 |
| 기록 목록 | 선택한 응원팀의 기록을 경기 날짜 최신순으로 표시 |
| 경기 상세 | 기록을 누르면 모달로 점수·결과·감상평(메모)을 보여줘요 |
| 승률 통계 | 선택한 응원팀 기준 경기 수, 승·패·무, 승률, 최근 5경기 |

입력값 검증: 필수값 누락, 음수 점수, 응원팀 = 상대팀이면 저장되지 않아요 (API는 422 응답).

## 기술 스택

| 구분 | 기술 |
| --- | --- |
| Backend | Python, FastAPI, Pydantic v2, Uvicorn |
| Database | MySQL 8.0, SQLAlchemy (ORM), PyMySQL |
| Frontend | HTML, CSS, JavaScript |
| Test | pytest, FastAPI TestClient |
| Infra | Docker, Docker Compose, Railway |

## API

| Method | Endpoint | 기능 | 성공 코드 |
| --- | --- | --- | --- |
| POST | `/api/games` | 기록 등록 | 201 |
| GET | `/api/games?my_team=` | 기록 목록 조회 (최신순, 메모 제외) | 200 |
| GET | `/api/games/{id}` | 기록 상세 조회 (메모 포함), 없으면 404 | 200 |
| GET | `/api/statistics?my_team=` | 응원팀, 승·패·무, 승률, 최근 5경기 | 200 |

`my_team`은 선택 조건이에요. 주면 그 팀을 응원한 기록만, 없으면 전체 기록으로 조회·계산해요.

**승률 계산:** 승 ÷ (승 + 패) × 100, 무승부는 제외하고 소수점 첫째 자리까지. 승·패·무는 DB에 저장하지 않고 점수로 계산해요.

## 프로젝트 구조

```txt
baseball_log/
├── backend/
│   ├── app/
│   │   ├── main.py          # 앱 생성, Router 연결, 테이블 생성, frontend 서빙
│   │   ├── database.py      # DB 연결 · Session · get_db
│   │   ├── models.py        # Game 모델 (games 테이블)
│   │   ├── cruds/           # DB 저장·조회 함수
│   │   ├── routers/         # games.py, statistics.py
│   │   └── schemas/         # game.py, statistics.py (요청·응답 형식, 검증)
│   ├── tests/               # pytest
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── team.html            # 응원팀 선택
│   ├── index.html           # 메인 (요약 패널 + 기록 표)
│   ├── form.html            # 기록 추가
│   ├── css/style.css
│   └── js/                  # common.js, api.js, main.js, form.js, team.js
├── Dockerfile
└── docker-compose.yaml
```

## 로컬 실행

### 1. 환경변수

루트에 `.env` 파일을 만들어요 (Git에는 올라가지 않아요).

```env
MYSQL_ROOT_PASSWORD=비밀번호
DATABASE_URL=mysql+pymysql://root:비밀번호@localhost:3307/ballog_db?charset=utf8mb4
```

### 2-A. Docker Compose로 전체 실행

```bash
docker compose up --build
```

→ http://localhost:8000

### 2-B. DB만 도커, 서버는 직접 실행 (개발용)

```bash
docker compose up -d db

cd backend
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

→ http://localhost:8000 (화면), http://localhost:8000/docs (Swagger)

테이블(`games`)은 서버가 시작될 때 자동으로 만들어져요.

## 테스트

```bash
cd backend
python -m pytest -v
```

테스트는 `get_db`를 인메모리 SQLite로 바꿔서 실행하기 때문에 MySQL 없이 돌아가고, 실제 데이터를 건드리지 않아요.

| 구분 | 테스트 | 기대 결과 |
| --- | --- | --- |
| 정상 | 기록 등록 | 201, result 반환 |
| 정상 | 기록 목록 조회 | 200, 최신순 |
| 정상 | 승률 통계 (5승 2패 1무) | win_rate 71.4 |
| 정상 | 기록 없을 때 통계 | total 0, win_rate 0 |
| 정상 | 응원팀별 통계·목록 | 선택한 팀 기록만 계산 |
| 정상 | 기록 목록에 메모 없음 | memo 필드 없음 |
| 정상 | 기록 상세 조회 | 200, memo·result 포함 |
| 오류 | 없는 기록 상세 조회 | 404 |
| 오류 | 응원팀 = 상대팀 / 점수 음수 / 필수값 누락 | 422 |

→ 11 passed

## 배포 (Railway)

1. GitHub 저장소로 프로젝트 생성 (Dockerfile 자동 인식)
2. 같은 프로젝트에 MySQL 서비스 추가
3. 앱 서비스 Variables에 `DATABASE_URL` 설정
   ```
   mysql+pymysql://${{MySQL.MYSQLUSER}}:${{MySQL.MYSQLPASSWORD}}@${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}
   ```
4. Settings → Networking → Generate Domain

`main` 브랜치에 push하면 자동으로 다시 배포돼요.
