# 승률 계산 테스트


def test_statistics_empty(client):
    response = client.get("/api/statistics")

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 0
    assert data["win_rate"] == 0
    assert data["my_team"] is None
    assert data["recent"] == []


def test_statistics_win_rate(client, game_body):
    # 5승 2패 1무 (날짜가 늦을수록 최근 경기)
    scores = [(5, 1), (4, 2), (3, 1), (6, 0), (2, 1), (1, 3), (0, 4), (2, 2)]
    for day, (my, opp) in enumerate(scores, start=1):
        client.post(
            "/api/games",
            json={**game_body, "game_date": f"2026-05-{day:02d}", "my_score": my, "opponent_score": opp},
        )

    response = client.get("/api/statistics")

    assert response.status_code == 200
    data = response.json()
    assert data["total"] == 8
    assert (data["wins"], data["losses"], data["draws"]) == (5, 2, 1)
    assert data["win_rate"] == 71.4  # 5 / (5 + 2) × 100
    assert data["recent"] == ["DRAW", "LOSE", "LOSE", "WIN", "WIN"]  # 최신순 5경기


def test_statistics_filter_by_team(client, game_body):
    # LG 응원 1승, 한화 응원 1패 → 팀을 고르면 그 팀 기록만으로 계산
    client.post("/api/games", json={**game_body, "my_score": 5, "opponent_score": 3})
    client.post("/api/games", json={**game_body, "my_team": "한화 이글스", "my_score": 1, "opponent_score": 4})

    response = client.get("/api/statistics", params={"my_team": "한화 이글스"})

    data = response.json()
    assert data["my_team"] == "한화 이글스"
    assert (data["total"], data["wins"], data["losses"]) == (1, 0, 1)
    assert data["win_rate"] == 0

    games = client.get("/api/games", params={"my_team": "한화 이글스"}).json()
    assert [g["my_team"] for g in games] == ["한화 이글스"]
