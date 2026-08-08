"""
FinStabilityAI — Reports API Routes
Generate financial stability reports
"""

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime, timedelta

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.financial import Prediction, FinancialProfile

router = APIRouter()


class DashboardStats(BaseModel):
    total_predictions: int
    latest_score: Optional[float]
    latest_risk: Optional[str]
    avg_score_30d: Optional[float]
    score_trend: Optional[float]   # positive = improving
    total_profiles: int


@router.get("/dashboard", response_model=DashboardStats)
async def dashboard_stats(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Total predictions
    total_preds = await db.execute(
        select(func.count(Prediction.id)).where(Prediction.user_id == current_user.id)
    )

    # Latest prediction
    latest = await db.execute(
        select(Prediction)
        .where(Prediction.user_id == current_user.id)
        .order_by(Prediction.predicted_at.desc())
        .limit(1)
    )
    latest_pred = latest.scalar_one_or_none()

    # 30-day average
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    avg_result = await db.execute(
        select(func.avg(Prediction.stability_score))
        .where(
            Prediction.user_id == current_user.id,
            Prediction.predicted_at >= thirty_days_ago,
        )
    )
    avg_score = avg_result.scalar()

    # Score trend (latest vs 7 days ago)
    week_ago_result = await db.execute(
        select(Prediction)
        .where(
            Prediction.user_id == current_user.id,
            Prediction.predicted_at <= datetime.utcnow() - timedelta(days=7),
        )
        .order_by(Prediction.predicted_at.desc())
        .limit(1)
    )
    week_ago_pred = week_ago_result.scalar_one_or_none()

    trend = None
    if latest_pred and week_ago_pred:
        trend = round(latest_pred.stability_score - week_ago_pred.stability_score, 2)

    # Total profiles
    total_profs = await db.execute(
        select(func.count(FinancialProfile.id)).where(FinancialProfile.user_id == current_user.id)
    )

    return DashboardStats(
        total_predictions=total_preds.scalar() or 0,
        latest_score=latest_pred.stability_score if latest_pred else None,
        latest_risk=latest_pred.risk_level if latest_pred else None,
        avg_score_30d=round(float(avg_score), 1) if avg_score else None,
        score_trend=trend,
        total_profiles=total_profs.scalar() or 0,
    )


@router.get("/score-history")
async def score_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    days: int = 90,
):
    since = datetime.utcnow() - timedelta(days=days)
    result = await db.execute(
        select(Prediction.stability_score, Prediction.risk_level, Prediction.predicted_at)
        .where(
            Prediction.user_id == current_user.id,
            Prediction.predicted_at >= since,
        )
        .order_by(Prediction.predicted_at)
    )
    rows = result.all()
    return [
        {"score": r.stability_score, "risk": r.risk_level, "date": r.predicted_at.isoformat()}
        for r in rows
    ]
