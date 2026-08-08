#!/usr/bin/env python3
"""
FinStabilityAI — Database Initialization Script
Run once before first start: python scripts/init_db.py
"""

import asyncio
import sys
import os

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from sqlalchemy.ext.asyncio import create_async_engine
from app.core.database import Base
from app.core.config import settings
import app.models.user
import app.models.financial


async def init():
    print(f"🔌 Connecting to: {settings.DATABASE_URL[:40]}...")
    engine = create_async_engine(settings.DATABASE_URL, echo=True)

    async with engine.begin() as conn:
        print("📦 Creating all tables...")
        await conn.run_sync(Base.metadata.create_all)

    await engine.dispose()
    print("✅ Database initialized successfully!")


if __name__ == "__main__":
    asyncio.run(init())
