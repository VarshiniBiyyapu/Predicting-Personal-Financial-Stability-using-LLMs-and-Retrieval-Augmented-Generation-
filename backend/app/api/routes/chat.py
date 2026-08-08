"""
FinStabilityAI — Chat API Routes
RAG-powered conversational AI financial advisor
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import List, Optional, Dict
from datetime import datetime

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.models.financial import ChatSession, ChatMessage, FinancialProfile
from app.services.rag_service import RAGService

router = APIRouter()


class ChatRequest(BaseModel):
    message: str
    session_id: Optional[int] = None
    profile_id: Optional[int] = None


class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    rag_sources: Optional[List[Dict]]
    created_at: datetime

    class Config:
        from_attributes = True


class ChatResponse(BaseModel):
    session_id: int
    answer: str
    rag_sources: List[Dict]
    message_id: int


@router.post("/message", response_model=ChatResponse)
async def chat(
    req: ChatRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    # Get or create session
    if req.session_id:
        result = await db.execute(
            select(ChatSession).where(
                ChatSession.id == req.session_id,
                ChatSession.user_id == current_user.id,
            )
        )
        session = result.scalar_one_or_none()
        if not session:
            raise HTTPException(status_code=404, detail="Session not found")
    else:
        session = ChatSession(user_id=current_user.id, title=req.message[:50])
        db.add(session)
        await db.flush()

    # Load conversation history
    history_result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session.id)
        .order_by(ChatMessage.created_at)
        .limit(12)
    )
    history = [
        {"role": msg.role, "content": msg.content}
        for msg in history_result.scalars().all()
    ]

    # Load financial profile if provided
    profile_dict = None
    if req.profile_id:
        prof_result = await db.execute(
            select(FinancialProfile).where(
                FinancialProfile.id == req.profile_id,
                FinancialProfile.user_id == current_user.id,
            )
        )
        prof = prof_result.scalar_one_or_none()
        if prof:
            profile_dict = {
                "monthly_income":       prof.monthly_income,
                "monthly_expenses":     prof.monthly_expenses,
                "monthly_savings":      prof.monthly_savings,
                "total_debt":           prof.total_debt,
                "emergency_fund":       prof.emergency_fund,
                "credit_score":         prof.credit_score,
                "credit_utilization":   prof.credit_utilization,
            }

    # Save user message
    user_msg = ChatMessage(session_id=session.id, role="user", content=req.message)
    db.add(user_msg)
    await db.flush()

    # RAG + LLM
    rag_result = await RAGService.generate_advice(
        user_query=req.message,
        financial_profile=profile_dict,
        conversation_history=history,
    )

    # Save assistant message
    assistant_msg = ChatMessage(
        session_id=session.id,
        role="assistant",
        content=rag_result["answer"],
        rag_sources=rag_result["rag_sources"],
    )
    db.add(assistant_msg)
    await db.flush()

    return ChatResponse(
        session_id=session.id,
        answer=rag_result["answer"],
        rag_sources=rag_result["rag_sources"],
        message_id=assistant_msg.id,
    )


@router.get("/sessions", response_model=List[Dict])
async def list_sessions(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ChatSession)
        .where(ChatSession.user_id == current_user.id)
        .order_by(ChatSession.updated_at.desc())
        .limit(20)
    )
    return [{"id": s.id, "title": s.title, "created_at": s.created_at} for s in result.scalars().all()]


@router.get("/session/{session_id}/messages", response_model=List[MessageResponse])
async def get_messages(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    sess_result = await db.execute(
        select(ChatSession).where(
            ChatSession.id == session_id,
            ChatSession.user_id == current_user.id,
        )
    )
    if not sess_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Session not found")

    msgs_result = await db.execute(
        select(ChatMessage)
        .where(ChatMessage.session_id == session_id)
        .order_by(ChatMessage.created_at)
    )
    return msgs_result.scalars().all()
