#!/usr/bin/env python3
"""
FinStabilityAI — Seed RAG Knowledge Base
Run once: python scripts/seed_rag.py
"""

import sys, os, asyncio
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.services.rag_service import RAGService


async def main():
    print("📚 Initializing RAG knowledge base...")
    await RAGService.initialize()
    print(f"✅ ChromaDB seeded with {len(RAGService.FINANCIAL_KNOWLEDGE if hasattr(RAGService, 'FINANCIAL_KNOWLEDGE') else [])} chunks")

    # Test retrieval
    print("\n🔍 Test retrieval: 'emergency fund advice'")
    results = RAGService.retrieve("emergency fund advice", top_k=3)
    for i, r in enumerate(results, 1):
        print(f"  [{i}] [{r['category']}] score={r['score']:.3f} — {r['text'][:80]}...")

    print("\n🔍 Test retrieval: 'debt management strategies'")
    results = RAGService.retrieve("debt management strategies", top_k=3)
    for i, r in enumerate(results, 1):
        print(f"  [{i}] [{r['category']}] score={r['score']:.3f} — {r['text'][:80]}...")

    print("\n✅ RAG pipeline ready!")


if __name__ == "__main__":
    asyncio.run(main())
