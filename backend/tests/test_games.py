# 기록 등록·조회 테스트
import pytest


def test_create_game(client, game_body):
    response = client.post("/api/games", json=game_body)

    assert response.status_code == 201
    data = response.json()
    assert data["id"] == 1
    assert data["my_team"] == "LG 트윈스"
    assert data["result"] == "WIN"  # 5 : 3 → 승


def test_list_games_latest_first(client, game_body):
    client.post("/api/games", json={**game_body, "game_date": "2026-04-01"})
    client.post("/api/games", json={**game_body, "game_date": "2026-06-01"})

    response = client.get("/api/games")

    assert response.status_code == 200
    dates = [g["game_date"] for g in response.json()]
    assert dates == ["2026-06-01", "2026-04-01"]  # 최신순


@pytest.mark.parametrize(
    "change, missing",
    [
        ({"opponent_team": "LG 트윈스"}, None),  # 응원팀 = 상대팀
        ({"my_score": -1}, None),                # 점수 음수
        ({}, "stadium"),                          # 필수값 누락
    ],
)
def test_create_game_invalid(client, game_body, change, missing):
    body = {**game_body, **change}
    if missing:
        body.pop(missing)

    response = client.post("/api/games", json=body)

    assert response.status_code == 422
