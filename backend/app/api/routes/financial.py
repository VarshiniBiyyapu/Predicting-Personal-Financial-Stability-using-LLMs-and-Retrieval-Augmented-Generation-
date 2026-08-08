"""
FinStabilityAI — Financial Profile API Routes
CRUD for financial profiles
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.financial import FinancialProfile

router = APIRouter()


# ── Schemas ───────────────────────────────────────────────────
class FinancialProfileCreate(BaseModel):
    monthly_income:       float = Field(..., gt=0)
    monthly_expenses:     float = Field(..., ge=0)
    monthly_savings:      float = Field(..., ge=0)
    total_debt:           float = Field(default=0.0, ge=0)
    monthly_debt_payment: float = Field(default=0.0, ge=0)
    total_assets:         float = Field(default=0.0, ge=0)
    emergency_fund:       float = Field(default=0.0, ge=0)
    investment_portfolio: float = Field(default=0.0, ge=0)
    credit_score:         int   = Field(default=650, ge=300, le=850)
    credit_utilization:   float = Field(default=0.3, ge=0, le=1)
    notes:                Optional[str] = None


class FinancialProfileResponse(BaseModel):
    id:                   int
    user_id:              int
    monthly_income:       float
    monthly_expenses:     float
    monthly_savings:      float
    total_debt:           float
    monthly_debt_payment: float
    total_assets:         float
    emergency_fund:       float
    investment_portfolio: float
    credit_score:         int
    credit_utilization:   float
    expense_ratio:        Optional[float]
    debt_to_income:       Optional[float]
    savings_rate:         Optional[float]
    emergency_coverage:   Optional[float]
    profile_date:         datetime
    notes:                Optional[str]

    class Config:
        from_attributes = True


# ── Endpoints ─────────────────────────────────────────────────
@router.post("/profile", response_model=FinancialProfileResponse, status_code=201)
async def create_profile(
    data: FinancialProfileCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    income = max(data.monthly_income, 1)
    profile = FinancialProfile(
        user_id               = current_user.id,
        monthly_income        = data.monthly_income,
        monthly_expenses      = data.monthly_expenses,
        monthly_savings       = data.monthly_savings,
        total_debt            = data.total_debt,
        monthly_debt_payment  = data.monthly_debt_payment,
        total_assets          = data.total_assets,
        emergency_fund        = data.emergency_fund,
        investment_portfolio  = data.investment_portfolio,
        credit_score          = data.credit_score,
        credit_utilization    = data.credit_utilization,
        notes                 = data.notes,
        # Derived
        expense_ratio        = round(data.monthly_expenses / income, 4),
        debt_to_income       = round(data.monthly_debt_payment / income, 4),
        savings_rate         = round(data.monthly_savings / income, 4),
        emergency_coverage   = round(data.emergency_fund / max(data.monthly_expenses, 1), 2),
    )
    db.add(profile)
    await db.flush()
    return profile


@router.get("/profiles", response_model=List[FinancialProfileResponse])
async def list_profiles(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
    limit: int = 10,
    offset: int = 0,
):
    result = await db.execute(
        select(FinancialProfile)
        .where(FinancialProfile.user_id == current_user.id)
        .order_by(FinancialProfile.profile_date.desc())
        .limit(limit).offset(offset)
    )
    return result.scalars().all()


@router.get("/profile/{profile_id}", response_model=FinancialProfileResponse)
async def get_profile(
    profile_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(FinancialProfile).where(
            FinancialProfile.id == profile_id,
            FinancialProfile.user_id == current_user.id
        )
    )
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return profile


@router.delete("/profile/{profile_id}", status_code=204)
async def delete_profile(
    profile_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(FinancialProfile).where(
            FinancialProfile.id == profile_id,
            FinancialProfile.user_id == current_user.id
        )
    )
    profile = result.scalar_one_or_none()
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    await db.delete(profile)
