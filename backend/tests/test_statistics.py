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
