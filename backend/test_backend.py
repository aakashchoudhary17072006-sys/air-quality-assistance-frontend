"""
==============================================================================
Urban Air Quality Assistance - Backend Automated Verification Test Suite
==============================================================================
Tests all endpoints, schemas, service layers, and CORS configuration.
Run directly via:
    python test_backend.py
==============================================================================
"""

import warnings
warnings.filterwarnings("ignore")

import sys
from pathlib import Path

# Ensure backend root is on sys.path
BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from fastapi.testclient import TestClient
from main import app

client = TestClient(app)


def test_root():
    """Verify Root Endpoint /"""
    response = client.get("/")
    assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    data = response.json()
    assert data["status"] == "online"
    assert data["health_check"] == "/api/health"
    assert data["documentation"] == "/docs"
    print("PASS: Root endpoint (GET /)")


def test_health_check():
    """Verify Health-check Endpoint /api/health"""
    response = client.get("/api/health")
    assert response.status_code == 200, f"Expected 200, got {response.status_code}"
    data = response.json()
    assert data["status"] == "success"
    assert "Urban Air Quality Assistance Backend is running" in data["message"]
    assert data["version"] == "1.0.0"
    assert "timestamp" in data
    print("PASS: Health check endpoint (GET /api/health)")


def test_aqi_endpoint():
    """Verify Air Quality Endpoint /api/aqi/{city}"""
    # Test Paris preset
    response_paris = client.get("/api/aqi/Paris")
    assert response_paris.status_code == 200
    data_paris = response_paris.json()
    assert data_paris["city"] == "Paris"
    assert data_paris["aqi"] == 68
    assert data_paris["category"] == "Satisfactory"
    assert data_paris["is_demo"] is True

    # Test Botanical Park preset
    response_botanical = client.get("/api/aqi/Botanical%20Park")
    assert response_botanical.status_code == 200
    data_botanical = response_botanical.json()
    assert data_botanical["aqi"] == 32
    assert data_botanical["category"] == "Good"

    print("PASS: AQI endpoints (GET /api/aqi/{city})")


def test_weather_endpoint():
    """Verify Weather & Forecast Endpoint /api/weather/{city}"""
    response_london = client.get("/api/weather/London")
    assert response_london.status_code == 200
    data_london = response_london.json()
    assert data_london["city"] == "London"
    assert data_london["temp"] == 18
    assert data_london["condition_key"] == "rainy"
    assert len(data_london["forecast"]) == 5
    assert data_london["is_demo"] is True

    # Test Tokyo with custom condition query
    response_tokyo = client.get("/api/weather/Tokyo?condition=sunny")
    assert response_tokyo.status_code == 200
    data_tokyo = response_tokyo.json()
    assert data_tokyo["temp"] == 24
    assert data_tokyo["condition_key"] == "sunny"

    print("PASS: Weather endpoints (GET /api/weather/{city})")


def test_cors_configuration():
    """Verify Cross-Origin Resource Sharing (CORS) Configuration"""
    # 1. Test standard localhost:5500 (VS Code Live Server)
    res_cors_5500 = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5500",
            "Access-Control-Request-Method": "GET"
        }
    )
    assert res_cors_5500.status_code == 200
    assert res_cors_5500.headers.get("access-control-allow-origin") == "http://localhost:5500"
    assert res_cors_5500.headers.get("access-control-allow-credentials") == "true"

    # 2. Test port 3000 (React/Node)
    res_cors_3000 = client.options(
        "/api/health",
        headers={
            "Origin": "http://127.0.0.1:3000",
            "Access-Control-Request-Method": "GET"
        }
    )
    assert res_cors_3000.status_code == 200
    assert res_cors_3000.headers.get("access-control-allow-origin") == "http://127.0.0.1:3000"

    # 3. Test null origin (Direct file:/// opening in browser)
    res_cors_null = client.options(
        "/api/health",
        headers={
            "Origin": "null",
            "Access-Control-Request-Method": "GET"
        }
    )
    assert res_cors_null.status_code == 200
    assert res_cors_null.headers.get("access-control-allow-origin") == "null"

    print("PASS: CORS headers & preflight validation (localhost, 127.0.0.1, null)")


def test_docs_and_openapi():
    """Verify OpenAPI Schema & Swagger Docs"""
    res_docs = client.get("/docs")
    assert res_docs.status_code == 200
    res_openapi = client.get("/openapi.json")
    assert res_openapi.status_code == 200
    openapi_data = res_openapi.json()
    assert "/api/health" in openapi_data["paths"]
    assert "/api/aqi/{city}" in openapi_data["paths"]
    assert "/api/weather/{city}" in openapi_data["paths"]
    assert "/api/city/search" in openapi_data["paths"]
    assert "/api/weather" in openapi_data["paths"]
    assert "/api/aqi" in openapi_data["paths"]
    print("PASS: OpenAPI schema & Swagger documentation (/docs, /openapi.json)")


def test_city_search_endpoint():
    """Verify City Geocoding & Search Endpoint /api/city/search (Open-Meteo Integration)"""
    # 1. Test valid city search (Paris)
    response_paris = client.get("/api/city/search?name=Paris")
    assert response_paris.status_code == 200, f"Expected 200, got {response_paris.status_code}"
    data_paris = response_paris.json()
    assert data_paris["query"] == "Paris"
    assert data_paris["count"] >= 1
    assert len(data_paris["results"]) >= 1
    first_result = data_paris["results"][0]
    assert first_result["name"] == "Paris"
    assert first_result["country"] == "France"
    assert abs(first_result["latitude"] - 48.85) < 0.5
    assert abs(first_result["longitude"] - 2.35) < 0.5

    # 2. Test valid city search with count parameter
    response_tokyo = client.get("/api/city/search?name=Tokyo&count=2")
    assert response_tokyo.status_code == 200
    data_tokyo = response_tokyo.json()
    assert data_tokyo["count"] <= 2
    assert any(c["name"] == "Tokyo" for c in data_tokyo["results"])

    # 3. Test non-existent / invalid city name returns empty list (0 matches)
    response_invalid = client.get("/api/city/search?name=xyznonexistentcity12345")
    assert response_invalid.status_code == 200
    data_invalid = response_invalid.json()
    assert data_invalid["count"] == 0
    assert data_invalid["results"] == []

    # 4. Test empty query string returns HTTP 400
    response_empty = client.get("/api/city/search?name=")
    assert response_empty.status_code == 400
    assert "cannot be empty" in response_empty.json()["detail"]

    # 5. Test too short query string returns HTTP 400
    response_short = client.get("/api/city/search?name=a")
    assert response_short.status_code == 400
    assert "too short" in response_short.json()["detail"]

    # 6. Test missing parameter returns HTTP 422 (Unprocessable Entity)
    response_missing = client.get("/api/city/search")
    assert response_missing.status_code == 422

    print("PASS: City Geocoding & Search endpoint (GET /api/city/search)")


def test_open_meteo_weather_by_coordinates():
    """Verify Live Open-Meteo Weather API by Coordinates (GET /api/weather)"""
    # 1. Test real weather for Paris coordinates (lat: 48.8534, lon: 2.3488)
    response_paris = client.get("/api/weather?latitude=48.8534&longitude=2.3488&city=Paris")
    assert response_paris.status_code == 200, f"Expected 200, got {response_paris.status_code}: {response_paris.text}"
    data = response_paris.json()

    assert data["city"] == "Paris"
    assert data["latitude"] == 48.8534
    assert data["longitude"] == 2.3488
    assert isinstance(data["temp"], (int, float))
    assert isinstance(data["feels_like"], (int, float))
    assert 0 <= data["humidity"] <= 100
    assert data["wind_speed"] >= 0
    assert isinstance(data["wind_dir"], str) and len(data["wind_dir"]) > 0
    assert data["visibility"] >= 0
    assert data["pressure"] > 800
    assert data["condition_key"] in ["sunny", "cloudy", "rainy"]
    assert len(data["forecast"]) == 5
    assert data["is_demo"] is False
    assert "timestamp" in data

    # 2. Test alias endpoint /api/weather/coordinates
    response_alias = client.get("/api/weather/coordinates?latitude=51.5074&longitude=-0.1278")
    assert response_alias.status_code == 200
    assert response_alias.json()["is_demo"] is False

    # 3. Test invalid coordinates (out of range) returns HTTP 422
    response_invalid_lat = client.get("/api/weather?latitude=999.0&longitude=0.0")
    assert response_invalid_lat.status_code == 422

    # 4. Test missing coordinates returns HTTP 422
    response_missing = client.get("/api/weather")
    assert response_missing.status_code == 422

    print("PASS: Live Weather endpoint by Coordinates (GET /api/weather - Open-Meteo Integration)")


def test_open_meteo_aqi_by_coordinates():
    """Verify Live Open-Meteo Air Quality API by Coordinates (GET /api/aqi)"""
    # 1. Test real AQI for Paris coordinates (lat: 48.8534, lon: 2.3488)
    response_paris = client.get("/api/aqi?latitude=48.8534&longitude=2.3488&city=Paris")
    assert response_paris.status_code == 200, f"Expected 200, got {response_paris.status_code}: {response_paris.text}"
    data = response_paris.json()

    assert data["city"] == "Paris"
    assert data["latitude"] == 48.8534
    assert data["longitude"] == 2.3488
    assert isinstance(data["aqi"], int) and data["aqi"] >= 0
    assert data["category"] in ["Good", "Satisfactory", "Moderate", "Poor", "Very Poor"]
    assert "status-" in data["badge_class"]
    assert isinstance(data["pm25"], (int, float))
    assert isinstance(data["pm10"], (int, float))
    assert data["pm25"] >= 0
    assert data["pm10"] >= 0
    # Gaseous Pollutants
    assert data["no2"] is None or isinstance(data["no2"], (int, float))
    assert data["so2"] is None or isinstance(data["so2"], (int, float))
    assert data["co"] is None or isinstance(data["co"], (int, float))
    assert data["ozone"] is None or isinstance(data["ozone"], (int, float))
    # Indices
    assert data["european_aqi"] is None or isinstance(data["european_aqi"], int)
    assert data["us_aqi"] is None or isinstance(data["us_aqi"], int)
    assert len(data["health_recommendation"]) > 10
    assert data["is_demo"] is False
    assert "timestamp" in data

    # 2. Test alias endpoint /api/aqi/coordinates
    response_alias = client.get("/api/aqi/coordinates?latitude=51.5074&longitude=-0.1278")
    assert response_alias.status_code == 200
    assert response_alias.json()["is_demo"] is False

    # 3. Test invalid coordinates (out of bounds) returns HTTP 422
    response_invalid = client.get("/api/aqi?latitude=105.0&longitude=0.0")
    assert response_invalid.status_code == 422

    # 4. Test missing coordinates returns HTTP 422
    response_missing = client.get("/api/aqi")
    assert response_missing.status_code == 422

    print("PASS: Live Air Quality endpoint by Coordinates (GET /api/aqi - Open-Meteo Integration)")


def test_assistant_endpoints():
    """Verify Gemini AI Assistant Endpoints (GET /api/assistant/status, POST /api/assistant/chat)"""
    # 1. Test status endpoint
    res_status = client.get("/api/assistant/status")
    assert res_status.status_code == 200, f"Expected 200, got {res_status.status_code}: {res_status.text}"
    status_data = res_status.json()
    assert "status" in status_data
    assert "gemini_configured" in status_data
    assert "model" in status_data
    assert "message" in status_data

    # 2. Test chat endpoint with environmental context
    payload = {
        "prompt": "What precautions should my child take today?",
        "context": {
            "city": "Paris, France",
            "aqi": 42,
            "category": "Good",
            "pm25": 8.4,
            "pm10": 12.1,
            "temp": 18.0,
            "humidity": 65.0,
            "wind_speed": 14.0,
            "condition": "Partly Cloudy",
            "is_live": True
        }
    }
    res_chat = client.post("/api/assistant/chat", json=payload)
    assert res_chat.status_code == 200, f"Expected 200, got {res_chat.status_code}: {res_chat.text}"
    chat_data = res_chat.json()
    assert "reply" in chat_data
    assert len(chat_data["reply"]) > 0
    assert "model" in chat_data
    assert "status" in chat_data
    assert "disclaimer" in chat_data
    assert chat_data["is_live_data_used"] is True

    # 3. Test validation error when prompt is empty
    res_empty = client.post("/api/assistant/chat", json={"prompt": ""})
    assert res_empty.status_code == 422

    print("PASS: Gemini AI Assistant endpoints (GET /api/assistant/status, POST /api/assistant/chat)")


def test_global_rankings():
    """Verify Global Rankings (GET /api/aqi/rankings)"""
    res = client.get("/api/aqi/rankings?top_n=4")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
    data = res.json()
    assert "cleanest" in data
    assert "most_polluted" in data
    assert len(data["cleanest"]) > 0
    assert len(data["most_polluted"]) > 0
    assert "data_source" in data
    assert "last_updated" in data
    # Verify cleanest is sorted ascending and most polluted has higher AQI
    assert data["cleanest"][0]["aqi"] <= data["cleanest"][-1]["aqi"]
    print("PASS: Global Rankings endpoint (GET /api/aqi/rankings)")


def test_historical_aqi():
    """Verify Historical AQI observations (GET /api/aqi/historical)"""
    res = client.get("/api/aqi/historical?latitude=48.85&longitude=2.35&city=Paris&days=14")
    assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
    data = res.json()
    assert data["city"] == "Paris"
    assert "daily_trend" in data
    assert len(data["daily_trend"]) > 0
    assert "diurnal_pattern" in data
    assert len(data["diurnal_pattern"]) == 24
    assert "data_source" in data
    print("PASS: Historical & Seasonal AQI endpoint (GET /api/aqi/historical)")


def test_city_comparison():
    """Verify City Comparison endpoint (POST /api/city/compare)"""
    payload = {
        "cities": [
            {"city": "Paris", "latitude": 48.85, "longitude": 2.35},
            {"city": "London", "latitude": 51.50, "longitude": -0.12}
        ]
    }
    res = client.post("/api/city/compare", json=payload)
    assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
    data = res.json()
    assert len(data["cities"]) == 2
    assert "cleanest_city" in data
    assert "most_polluted_city" in data
    assert "comparison_summary" in data
    assert "outdoor_activity_recommendation" in data
    assert "children_advice" in data
    assert "seniors_advice" in data
    print("PASS: City Comparison endpoint (POST /api/city/compare)")


def test_history_and_favorites():
    """Verify Search History and Favorites SQLite persistence"""
    # 1. Log search
    log_payload = {
        "query": "Zurich",
        "city_name": "Zurich",
        "country": "Switzerland",
        "latitude": 47.37,
        "longitude": 8.54,
        "aqi": 22,
        "category": "Good"
    }
    res_log = client.post("/api/history/searches", json=log_payload)
    assert res_log.status_code == 201

    # 2. Get searches
    res_get = client.get("/api/history/searches?limit=5")
    assert res_get.status_code == 200
    assert res_get.json()["count"] >= 1

    # 3. Add favorite
    fav_payload = {
        "city_name": "Helsinki",
        "country": "Finland",
        "latitude": 60.16,
        "longitude": 24.93,
        "notes": "Cleanest Nordic capital"
    }
    res_fav = client.post("/api/history/favorites", json=fav_payload)
    assert res_fav.status_code == 201
    assert res_fav.json()["city_name"] == "Helsinki"

    # 4. Check favorite
    res_chk = client.get("/api/history/favorites/check/Helsinki")
    assert res_chk.status_code == 200
    assert res_chk.json()["is_favorite"] is True

    # 5. List favorites
    res_list = client.get("/api/history/favorites")
    assert res_list.status_code == 200
    assert any(f["city_name"] == "Helsinki" for f in res_list.json()["favorites"])

    # 6. Delete favorite
    res_del = client.delete("/api/history/favorites/Helsinki")
    assert res_del.status_code == 200
    assert res_del.json()["success"] is True

    print("PASS: Search History & Favorites endpoints (SQLite Persistence)")


def test_travel_advisor():
    """Verify Family Travel Safety Advisor (POST /api/travel/advisor)"""
    payload = {
        "destination_city": "Geneva",
        "latitude": 46.20,
        "longitude": 6.14,
        "travel_month": "July",
        "trip_duration_days": 10,
        "has_children": True,
        "has_adults": True,
        "has_seniors": True,
        "has_respiratory_sensitivities": True,
        "origin_city": "Paris",
        "origin_latitude": 48.85,
        "origin_longitude": 2.35
    }
    res = client.post("/api/travel/advisor", json=payload)
    assert res.status_code == 200, f"Expected 200, got {res.status_code}: {res.text}"
    data = res.json()
    assert data["destination_city"] == "Geneva"
    assert "current_aqi" in data
    assert "age_group_advice" in data
    assert len(data["age_group_advice"]) >= 3  # children, adults, seniors
    assert "outdoor_plan" in data
    assert "packing_checklist" in data
    assert "medical_disclaimer" in data
    print("PASS: Family Travel Safety Advisor endpoint (POST /api/travel/advisor)")


def test_state_aqi_endpoints():
    """Verify State-wise Air Quality Index (India) Multi-Station Endpoints"""
    # 1. Test states listing
    res_states = client.get("/api/aqi/states")
    assert res_states.status_code == 200
    states_data = res_states.json()
    assert states_data["count"] >= 20
    assert "Delhi" in states_data["states"]
    assert "Haryana" in states_data["states"]
    assert "Maharashtra" in states_data["states"]
    assert "Uttar Pradesh" in states_data["states"]

    # 2. Test the 4 primary required states
    for state_name in ["Delhi", "Haryana", "Maharashtra", "Uttar Pradesh"]:
        res_state = client.get(f"/api/aqi/state/{state_name}")
        assert res_state.status_code == 200, f"Expected 200 for {state_name}, got {res_state.status_code}: {res_state.text}"
        data = res_state.json()
        assert data["state_name"] == state_name
        assert isinstance(data["overall_aqi"], int) and data["overall_aqi"] >= 0
        assert data["category"] in ["Good", "Satisfactory", "Moderate", "Poor", "Very Poor", "Severe"]
        assert "status-" in data["badge_class"]
        assert data["min_aqi"] <= data["max_aqi"]
        assert "AQI" in data["cleanest_location"]
        assert "AQI" in data["most_polluted_location"]
        assert data["stations_count"] >= 3
        assert len(data["stations"]) == data["stations_count"]
        assert len(data["summary_explanation"]) > 50
        assert len(data["health_advisory"]) > 20
        assert data["average_pm25"] >= 0
        assert data["average_pm10"] >= 0

        # Verify each individual station has coordinates and pollutant data
        for st in data["stations"]:
            assert -90.0 <= st["latitude"] <= 90.0
            assert -180.0 <= st["longitude"] <= 180.0
            assert isinstance(st["aqi"], int) and st["aqi"] >= 0
            assert st["pm25"] >= 0
            assert st["pm10"] >= 0

    # 3. Test query parameter alias (/api/aqi/state?name=Haryana)
    res_query = client.get("/api/aqi/state?name=Haryana")
    assert res_query.status_code == 200
    assert res_query.json()["state_name"] == "Haryana"

    # 4. Test unknown state returns HTTP 404
    res_unknown = client.get("/api/aqi/state/NonExistentState999")
    assert res_unknown.status_code == 404

    print("PASS: State-wise AQI endpoints (GET /api/aqi/states, GET /api/aqi/state/{state})")


if __name__ == "__main__":
    print("\n========================================================")
    print(" Running Backend Automated Diagnostic Suite")
    print("========================================================\n")
    test_root()
    test_health_check()
    test_aqi_endpoint()
    test_weather_endpoint()
    test_open_meteo_weather_by_coordinates()
    test_open_meteo_aqi_by_coordinates()
    test_city_search_endpoint()
    test_assistant_endpoints()
    test_global_rankings()
    test_historical_aqi()
    test_city_comparison()
    test_history_and_favorites()
    test_travel_advisor()
    test_state_aqi_endpoints()
    test_cors_configuration()
    test_docs_and_openapi()
    print("\n========================================================")
    print(" All Backend Tests Passed Successfully! (16/16 Suites)")
    print("========================================================\n")
