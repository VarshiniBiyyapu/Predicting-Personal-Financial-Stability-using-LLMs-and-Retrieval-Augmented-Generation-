#!/usr/bin/env python3
"""
FinStabilityAI — Pre-train & Save ML Model
Run once: python scripts/train_model.py
"""

import sys, os, asyncio
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.services.ml_service import MLService


async def main():
    print("🤖 Training FinStabilityAI ML model...")
    await MLService.load_model()
    print("✅ Model trained and saved!")

    # Quick smoke test
    test_profile = {
        "monthly_income": 5000, "monthly_expenses": 3000,
        "monthly_savings": 1000, "total_debt": 20000,
        "monthly_debt_payment": 500, "total_assets": 50000,
        "emergency_fund": 9000, "investment_portfolio": 15000,
        "credit_score": 720, "credit_utilization": 0.2,
    }
    result = MLService.predict(test_profile)
    print(f"\n📊 Smoke test result:")
    print(f"   Score:      {result['stability_score']}")
    print(f"   Risk:       {result['risk_level']}")
    print(f"   Confidence: {result['confidence']:.2%}")


if __name__ == "__main__":
    asyncio.run(main())
