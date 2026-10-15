import httpx

with httpx.Client(base_url="http://localhost:8000") as client:
    login = client.post("/api/v1/auth/login", json={"username": "admin", "password": "admin123"})
    print("Login status:", login.status_code)
    token = login.json().get("access_token")
    headers = {"Authorization": f"Bearer {token}"}
    dash = client.get("/api/v1/stats/dashboard", headers=headers)
    print("Dashboard status:", dash.status_code)
    if dash.status_code != 200:
        print("Dashboard error:", dash.text)
    else:
        print("Dashboard keys:", list(dash.json().keys()))
        print("Counters:", dash.json().get("counters"))
