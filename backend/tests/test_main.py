"""
FinStabilityAI — Backend Test Suite
Tests: Auth, Financial Profiles, ML Predictions, RAG, Chat
"""

import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from unittest.mock import patch, MagicMock, AsyncMock
import json

# ─────────────────────────────────────────────────────────────
#  Fixtures
# ─────────────────────────────────────────────────────────────
@pytest.fixture(scope="session")
def mock_settings(tmp_path_factory):
    """Patch settings for isolated tests."""
    tmp = tmp_path_factory.mktemp("data")
    return {
        "DATABASE_URL":       "sqlite+aiosqlite:///:memory:",
        "ANTHROPIC_API_KEY":  "test-key",
        "JWT_SECRET_KEY":     "test-jwt-secret",
        "APP_SECRET_KEY":     "test-app-secret",
        "ML_MODEL_PATH":      str(tmp / "model.pkl"),
        "ML_SCALER_PATH":     str(tmp / "scaler.pkl"),
        "CHROMA_PERSIST_DIR": str(tmp / "chroma"),
    }


@pytest_asyncio.fixture
async def client(mock_settings):
    """Async test client with mocked external services."""
    import os
    for k, v in mock_settings.items():
        os.environ[k] = v

    with (
        patch("app.services.ml_service.MLService.load_model", new_callable=AsyncMock),
        patch("app.services.rag_service.RAGService.initialize", new_callable=AsyncMock),
    ):
        from app.main import app
        transport = ASGITransport(app=app)
        async with AsyncClient(transport=transport, base_url="http://test") as ac:
            yield ac


@pytest_asyncio.fixture
async def auth_headers(client):
    """Register + login and return auth headers."""
    await client.post("/api/v1/auth/register", json={
        "email":    "test@example.com",
        "password": "TestPassword123!",
        "full_name": "Test User",
    })
    resp = await client.post("/api/v1/auth/login", data={
        "username": "test@example.com",
        "password": "TestPassword123!",
    })
    token = resp.json().get("access_token", "")
    return {"Authorization": f"Bearer {token}"}


# ─────────────────────────────────────────────────────────────
#  Health Check
# ─────────────────────────────────────────────────────────────
class TestHealth:
    @pytest.mark.asyncio
    async def test_health_check(self, client):
        resp = await client.get("/health")
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "healthy"
        assert "app" in data


# ─────────────────────────────────────────────────────────────
#  Auth Tests
# ─────────────────────────────────────────────────────────────
class TestAuth:
    @pytest.mark.asyncio
    async def test_register_success(self, client):
        resp = await client.post("/api/v1/auth/register", json={
            "email":    "new@example.com",
            "password": "Password123!",
            "full_name": "New User",
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["email"] == "new@example.com"
        assert "hashed_password" not in data

    @pytest.mark.asyncio
    async def test_register_duplicate_email(self, client):
        payload = {"email": "dup@example.com", "password": "Pass123!"}
        await client.post("/api/v1/auth/register", json=payload)
        resp = await client.post("/api/v1/auth/register", json=payload)
        assert resp.status_code == 400

    @pytest.mark.asyncio
    async def test_login_success(self, client):
        await client.post("/api/v1/auth/register", json={
            "email": "login@example.com", "password": "Pass123!"
        })
        resp = await client.post("/api/v1/auth/login", data={
            "username": "login@example.com", "password": "Pass123!"
        })
        assert resp.status_code == 200
        data = resp.json()
        assert "access_token" in data
        assert "refresh_token" in data

    @pytest.mark.asyncio
    async def test_login_wrong_password(self, client):
        await client.post("/api/v1/auth/register", json={
            "email": "bad@example.com", "password": "CorrectPass!"
        })
        resp = await client.post("/api/v1/auth/login", data={
            "username": "bad@example.com", "password": "WrongPass!"
        })
        assert resp.status_code == 401

    @pytest.mark.asyncio
    async def test_me_authenticated(self, client, auth_headers):
        resp = await client.get("/api/v1/auth/me", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json()["email"] == "test@example.com"

    @pytest.mark.asyncio
    async def test_me_unauthenticated(self, client):
        resp = await client.get("/api/v1/auth/me")
        assert resp.status_code == 401


# ─────────────────────────────────────────────────────────────
#  Financial Profile Tests
# ─────────────────────────────────────────────────────────────
SAMPLE_PROFILE = {
    "monthly_income":       5000,
    "monthly_expenses":     3000,
    "monthly_savings":      1000,
    "total_debt":           20000,
    "monthly_debt_payment": 500,
    "total_assets":         50000,
    "emergency_fund":       9000,
    "investment_portfolio": 15000,
    "credit_score":         720,
    "credit_utilization":   0.2,
}


class TestFinancialProfile:
    @pytest.mark.asyncio
    async def test_create_profile(self, client, auth_headers):
        resp = await client.post("/api/v1/financial/profile",
                                  headers=auth_headers, json=SAMPLE_PROFILE)
        assert resp.status_code == 201
        data = resp.json()
        assert data["monthly_income"] == 5000
        assert data["expense_ratio"] == pytest.approx(0.6, abs=0.01)
        assert data["savings_rate"]  == pytest.approx(0.2, abs=0.01)

    @pytest.mark.asyncio
    async def test_list_profiles(self, client, auth_headers):
        await client.post("/api/v1/financial/profile", headers=auth_headers, json=SAMPLE_PROFILE)
        resp = await client.get("/api/v1/financial/profiles", headers=auth_headers)
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)
        assert len(resp.json()) >= 1

    @pytest.mark.asyncio
    async def test_get_profile_not_found(self, client, auth_headers):
        resp = await client.get("/api/v1/financial/profile/99999", headers=auth_headers)
        assert resp.status_code == 404

    @pytest.mark.asyncio
    async def test_create_profile_invalid_income(self, client, auth_headers):
        bad = {**SAMPLE_PROFILE, "monthly_income": -100}
        resp = await client.post("/api/v1/financial/profile", headers=auth_headers, json=bad)
        assert resp.status_code == 422


# ─────────────────────────────────────────────────────────────
#  ML Service Unit Tests
# ─────────────────────────────────────────────────────────────
class TestMLService:
    def test_predict_low_risk(self):
        from app.services.ml_service import MLService
        import asyncio
        asyncio.get_event_loop().run_until_complete(MLService.load_model())

        profile = {
            "monthly_income":       8000,
            "monthly_expenses":     3000,
            "monthly_savings":      2000,
            "total_debt":           10000,
            "monthly_debt_payment": 300,
            "total_assets":         100000,
            "emergency_fund":       18000,
            "investment_portfolio": 50000,
            "credit_score":         800,
            "credit_utilization":   0.1,
        }
        result = MLService.predict(profile)
        assert "stability_score" in result
        assert "risk_level" in result
        assert "confidence" in result
        assert 0 <= result["stability_score"] <= 100
        assert result["risk_level"] in ("LOW", "MEDIUM", "HIGH", "CRITICAL")

    def test_predict_high_risk(self):
        from app.services.ml_service import MLService
        profile = {
            "monthly_income":       2000,
            "monthly_expenses":     2500,
            "monthly_savings":      0,
            "total_debt":           60000,
            "monthly_debt_payment": 1200,
            "total_assets":         1000,
            "emergency_fund":       0,
            "investment_portfolio": 0,
            "credit_score":         520,
            "credit_utilization":   0.9,
        }
        result = MLService.predict(profile)
        assert result["stability_score"] < 50
        assert result["risk_level"] in ("HIGH", "CRITICAL")

    def test_compute_features(self):
        from app.services.ml_service import MLService
        profile = {
            "monthly_income":       5000,
            "monthly_expenses":     3000,
            "monthly_savings":      1000,
            "total_debt":           20000,
            "monthly_debt_payment": 500,
            "total_assets":         50000,
            "emergency_fund":       9000,
            "investment_portfolio": 15000,
            "credit_score":         720,
            "credit_utilization":   0.2,
        }
        features = MLService.compute_features(profile)
        assert features["expense_ratio"]    == pytest.approx(0.6)
        assert features["savings_rate"]     == pytest.approx(0.2)
        assert features["debt_to_income"]   == pytest.approx(0.1)
        assert features["emergency_coverage"] == pytest.approx(3.0)


# ─────────────────────────────────────────────────────────────
#  Quick Prediction (unauthenticated)
# ─────────────────────────────────────────────────────────────
class TestQuickPrediction:
    @pytest.mark.asyncio
    async def test_quick_predict(self, client):
        with patch("app.services.ml_service.MLService.predict") as mock_predict:
            mock_predict.return_value = {
                "stability_score": 72.5,
                "risk_level": "MEDIUM",
                "confidence": 0.81,
                "feature_importance": {},
                "features_used": {},
            }
            resp = await client.post("/api/v1/predict/quick", json=SAMPLE_PROFILE)
            assert resp.status_code == 200
            data = resp.json()
            assert "stability_score" in data
            assert "risk_level" in data


# ─────────────────────────────────────────────────────────────
#  RAG Service Unit Tests
# ─────────────────────────────────────────────────────────────
class TestRAGService:
    def test_retrieve_no_collection(self):
        from app.services.rag_service import RAGService
        RAGService._collection = None
        result = RAGService.retrieve("emergency fund advice")
        assert result == []

    @pytest.mark.asyncio
    async def test_generate_advice_llm_error(self):
        from app.services.rag_service import RAGService

        RAGService._collection = None
        RAGService._client_anthropic = MagicMock()
        RAGService._client_anthropic.messages.create.side_effect = Exception("API error")
        RAGService._initialized = True

        result = await RAGService.generate_advice("How do I save money?")
        assert "answer" in result
        assert "temporarily" in result["answer"].lower() or len(result["answer"]) > 0


# ─────────────────────────────────────────────────────────────
#  Reports
# ─────────────────────────────────────────────────────────────
class TestReports:
    @pytest.mark.asyncio
    async def test_dashboard_empty(self, client, auth_headers):
        resp = await client.get("/api/v1/reports/dashboard", headers=auth_headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["total_predictions"] == 0
        assert data["latest_score"] is None

    @pytest.mark.asyncio
    async def test_score_history_empty(self, client, auth_headers):
        resp = await client.get("/api/v1/reports/score-history", headers=auth_headers)
        assert resp.status_code == 200
        assert resp.json() == []
