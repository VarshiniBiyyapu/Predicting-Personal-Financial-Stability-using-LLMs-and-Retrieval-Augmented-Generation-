"""
FinStabilityAI — FastAPI Application Entry Point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from contextlib import asynccontextmanager
from loguru import logger
import time

from app.core.config import settings
from app.core.database import engine, Base
from app.api.routes import auth, financial, prediction, chat, reports


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler — startup & shutdown."""
    logger.info(f"🚀 Starting {settings.APP_NAME} v{settings.APP_VERSION}")

    # Create DB tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    logger.info("✅ Database tables initialized")

    # Warm up ML model
    from app.services.ml_service import MLService
    await MLService.load_model()
    logger.info("✅ ML model loaded")

    # Warm up RAG pipeline
    from app.services.rag_service import RAGService
    await RAGService.initialize()
    logger.info("✅ RAG pipeline initialized")

    yield

    logger.info("🛑 Shutting down FinStabilityAI")
    await engine.dispose()


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        description="Predicting Personal Financial Stability using LLMs and RAG",
        version=settings.APP_VERSION,
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # ── Middleware ──────────────────────────────────────────────
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.ALLOWED_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(GZipMiddleware, minimum_size=1000)

    # ── Request timing middleware ───────────────────────────────
    @app.middleware("http")
    async def add_process_time_header(request, call_next):
        start = time.perf_counter()
        response = await call_next(request)
        response.headers["X-Process-Time"] = f"{time.perf_counter() - start:.4f}s"
        return response

    # ── Routers ─────────────────────────────────────────────────
    app.include_router(auth.router,       prefix="/api/v1/auth",      tags=["Authentication"])
    app.include_router(financial.router,  prefix="/api/v1/financial",  tags=["Financial Data"])
    app.include_router(prediction.router, prefix="/api/v1/predict",    tags=["ML Predictions"])
    app.include_router(chat.router,       prefix="/api/v1/chat",       tags=["AI Chat Advisor"])
    app.include_router(reports.router,    prefix="/api/v1/reports",    tags=["Reports"])

    # ── Health check ────────────────────────────────────────────
    @app.get("/health", tags=["System"])
    async def health_check():
        return {
            "status": "healthy",
            "app": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "environment": settings.APP_ENV,
        }

    return app


app = create_app()
