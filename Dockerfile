FROM python:3.12-slim

WORKDIR /app

# 패키지 먼저 설치 (코드만 바뀌면 이 단계는 캐시 재사용 → 빌드 빨라짐)
COPY backend/requirements.txt backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

# 코드 복사
COPY backend/ backend/
COPY frontend/ frontend/

WORKDIR /app/backend
# Railway는 PORT를 주고, 로컬에서는 8000 사용
CMD uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000}
