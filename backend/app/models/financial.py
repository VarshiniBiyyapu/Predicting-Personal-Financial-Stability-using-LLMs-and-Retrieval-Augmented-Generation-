"""
FinStabilityAI — Financial Profile & Prediction ORM Models
"""

from sqlalchemy import (
    Column, Integer, Float, String, DateTime,
    ForeignKey, JSON, Text, Enum
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum

from app.core.database import Base


class RiskLevel(str, enum.Enum):
    LOW      = "LOW"
    MEDIUM   = "MEDIUM"
    HIGH     = "HIGH"
    CRITICAL = "CRITICAL"


class FinancialProfile(Base):
    """Stores user's financial snapshot for ML analysis."""
    __tablename__ = "financial_profiles"

    id                    = Column(Integer, primary_key=True, index=True)
    user_id               = Column(Integer, ForeignKey("users.id"), nullable=False)

    # Income & Expenses
    monthly_income        = Column(Float, nullable=False)
    monthly_expenses      = Column(Float, nullable=False)
    monthly_savings       = Column(Float, nullable=False)

    # Debt
    total_debt            = Column(Float, default=0.0)
    monthly_debt_payment  = Column(Float, default=0.0)

    # Assets
    total_assets          = Column(Float, default=0.0)
    emergency_fund        = Column(Float, default=0.0)
    investment_portfolio  = Column(Float, default=0.0)

    # Credit
    credit_score          = Column(Integer, default=650)
    credit_utilization    = Column(Float, default=0.3)   # 0.0 – 1.0

    # Derived (computed server-side)
    expense_ratio         = Column(Float, nullable=True)   # expenses / income
    debt_to_income        = Column(Float, nullable=True)   # monthly_debt / income
    savings_rate          = Column(Float, nullable=True)   # savings / income
    emergency_coverage    = Column(Float, nullable=True)   # months of expenses covered

    # Meta
    profile_date          = Column(DateTime(timezone=True), server_default=func.now())
    notes                 = Column(Text, nullable=True)

    # Relationships
    user        = relationship("User",       back_populates="financial_profiles")
    predictions = relationship("Prediction", back_populates="financial_profile", cascade="all, delete-orphan")


class Prediction(Base):
    """ML prediction result for a financial profile."""
    __tablename__ = "predictions"

    id                   = Column(Integer, primary_key=True, index=True)
    user_id              = Column(Integer, ForeignKey("users.id"),              nullable=False)
    financial_profile_id = Column(Integer, ForeignKey("financial_profiles.id"), nullable=False)

    # ML output
    stability_score = Column(Float, nullable=False)          # 0 – 100
    risk_level      = Column(Enum(RiskLevel), nullable=False)
    confidence      = Column(Float, nullable=False)          # 0 – 1
    feature_importance = Column(JSON, nullable=True)         # {feature: importance}

    # LLM-generated advice
    llm_analysis    = Column(Text, nullable=True)
    recommendations = Column(JSON, nullable=True)             # list of strings

    # RAG context used
    rag_context_used = Column(JSON, nullable=True)           # retrieved chunks

    predicted_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    user             = relationship("User",            back_populates="predictions")
    financial_profile = relationship("FinancialProfile", back_populates="predictions")


class ChatSession(Base):
    """AI chat session."""
    __tablename__ = "chat_sessions"

    id         = Column(Integer, primary_key=True, index=True)
    user_id    = Column(Integer, ForeignKey("users.id"), nullable=False)
    title      = Column(String(255), default="Financial Chat")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    user     = relationship("User",        back_populates="chat_sessions")
    messages = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan")


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id         = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("chat_sessions.id"), nullable=False)
    role       = Column(String(20), nullable=False)   # "user" | "assistant"
    content    = Column(Text, nullable=False)
    rag_sources = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    session = relationship("ChatSession", back_populates="messages")
