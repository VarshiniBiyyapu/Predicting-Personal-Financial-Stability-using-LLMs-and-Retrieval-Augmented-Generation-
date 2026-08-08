"""
FinStabilityAI — Prediction API Routes
ML inference + LLM explanation
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional, Dict, Any, List
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.financial import FinancialProfile, Prediction
from app.services.ml_service import MLService
from app.services.rag_service import RAGService

router = APIRouter()


# ── Schemas ───────────────────────────────────────────────────
class PredictRequest(BaseModel):
    profile_id: int
    include_llm_analysis: bool = True


class PredictionResponse(BaseModel):
    id:               int
    stability_score:  float
    risk_level:       str
    confidence:       float
    feature_importance: Dict[str, float]
    llm_analysis:     Optional[str]
    recommendations:  Optional[List[str]]
    rag_context_used: Optional[List[Dict]]
    predicted_at:     datetime

    class Config:
        from_attributes = True


class QuickPredictRequest(BaseModel):
    """Quick prediction without saving to DB."""
    monthly_income:       float
    monthly_expenses:     float
    monthly_savings:      float
    total_debt:           float = 0
    monthly_debt_payment: float = 0
    total_assets:         float = 0
    emergency_fund:       float = 0
    investment_portfolio: float = 0
    credit_score:         int   = 650
    credit_utilization:   float = 0.3


# ── Endpoints ─────────────────────────────────────────────────
@router.post("/", response_model=PredictionResponse, status_code=201)
async def run_prediction(
    req: PredictRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Fetch profile
    result = await db.execute(
        select(FinancialProfile).where(
            FinancialProfile.id == req.profile_id,
            FinancialProfile.user_id == current_user.id,
        )
    )
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Financial profile not found")

    profile_dict = {
        "monthly_income":       profile.monthly_income,
        "monthly_expenses":     profile.monthly_expenses,
        "monthly_savings":      profile.monthly_savings,
        "total_debt":           profile.total_debt,
        "monthly_debt_payment": profile.monthly_debt_payment,
        "total_assets":         profile.total_assets,
        "emergency_fund":       profile.emergency_fund,
        "investment_portfolio": profile.investment_portfolio,
        "credit_score":         profile.credit_score,
        "credit_utilization":   profile.credit_utilization,
    }

    # ML inference
    ml_result = MLService.predict(profile_dict)

    # LLM analysis via RAG
    llm_analysis = None
    recommendations = []
    rag_context = []

    if req.include_llm_analysis:
        query = f"Give me financial advice for someone with a {ml_result['risk_level']} risk level and stability score of {ml_result['stability_score']:.0f}/100."
        rag_result = await RAGService.generate_advice(
            user_query=query,
            financial_profile=profile_dict,
            prediction_result=ml_result,
        )
        llm_analysis = rag_result["answer"]
        rag_context = rag_result["rag_sources"]

        # Extract numbered recommendations from LLM text
        import re
        recs = re.findall(r"^\d+\.\s+(.+)$", llm_analysis, re.MULTILINE)
        recommendations = recs[:5] if recs else []

    # Save to DB
    prediction = Prediction(
        user_id              = current_user.id,
        financial_profile_id = profile.id,
        stability_score      = ml_result["stability_score"],
        risk_level           = ml_result["risk_level"],
        confidence           = ml_result["confidence"],
        feature_importance   = ml_result["feature_importance"],
        llm_analysis         = llm_analysis,
        recommendations      = recommendations,
        rag_context_used     = rag_context,
    )
    db.add(prediction)
    await db.flush()
    return prediction


@router.post("/quick", response_model=Dict[str, Any])
async def quick_predict(req: QuickPredictRequest):
    """Run ML prediction without authentication — for demo purposes."""
    profile_dict = req.model_dump()
    ml_result = MLService.predict(profile_dict)
    return ml_result


@router.get("/history", response_model=List[PredictionResponse])
async def prediction_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = 10,
):
    result = await db.execute(
        select(Prediction)
        .where(Prediction.user_id == current_user.id)
        .order_by(Prediction.predicted_at.desc())
        .limit(limit)
    )
    return result.scalars().all()
