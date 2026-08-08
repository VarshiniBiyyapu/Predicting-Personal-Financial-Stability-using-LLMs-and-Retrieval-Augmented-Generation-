"""
FinStabilityAI — ML Service
XGBoost-based Financial Stability Predictor
Training + Inference
"""

import numpy as np
import pandas as pd
import joblib
import os
from pathlib import Path
from typing import Dict, Any, Tuple
from loguru import logger

from sklearn.ensemble import GradientBoostingClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, accuracy_score


# ── Feature engineering ───────────────────────────────────────
FEATURE_NAMES = [
    "expense_ratio",
    "debt_to_income",
    "savings_rate",
    "credit_utilization",
    "emergency_coverage",
    "investment_ratio",
    "credit_score_normalized",
]

RISK_LABELS = {0: "LOW", 1: "MEDIUM", 2: "HIGH", 3: "CRITICAL"}
RISK_THRESHOLDS = {"LOW": 75, "MEDIUM": 50, "HIGH": 30, "CRITICAL": 0}


class MLService:
    _model = None
    _scaler = None

    @classmethod
    async def load_model(cls):
        """Load pre-trained model from disk; train a fresh one if not found."""
        model_path = Path(os.getenv("ML_MODEL_PATH", "./ml/models/stability_model.pkl"))
        scaler_path = Path(os.getenv("ML_SCALER_PATH", "./ml/models/scaler.pkl"))

        model_path.parent.mkdir(parents=True, exist_ok=True)

        if model_path.exists() and scaler_path.exists():
            cls._model = joblib.load(model_path)
            cls._scaler = joblib.load(scaler_path)
            logger.info(f"✅ ML model loaded from {model_path}")
        else:
            logger.info("No saved model found — training a fresh model...")
            cls._model, cls._scaler = cls._train_model()
            joblib.dump(cls._model, model_path)
            joblib.dump(cls._scaler, scaler_path)
            logger.info(f"✅ ML model trained and saved to {model_path}")

    @classmethod
    def _generate_synthetic_data(cls, n_samples: int = 5000) -> pd.DataFrame:
        """Generate synthetic training data for demonstration."""
        np.random.seed(42)
        data = {
            "expense_ratio":          np.clip(np.random.beta(4, 3, n_samples), 0.1, 1.5),
            "debt_to_income":         np.clip(np.random.beta(2, 5, n_samples), 0.0, 2.0),
            "savings_rate":           np.clip(np.random.beta(3, 7, n_samples), 0.0, 0.6),
            "credit_utilization":     np.clip(np.random.beta(3, 5, n_samples), 0.0, 1.0),
            "emergency_coverage":     np.clip(np.random.gamma(2, 3,  n_samples), 0.0, 24.0),
            "investment_ratio":       np.clip(np.random.beta(2, 8, n_samples), 0.0, 0.8),
            "credit_score_normalized": np.clip(np.random.normal(0.6, 0.15, n_samples), 0.0, 1.0),
        }
        df = pd.DataFrame(data)

        # Score formula
        score = (
            (1 - df["expense_ratio"].clip(0, 1)) * 25
            + (1 - df["debt_to_income"].clip(0, 1)) * 20
            + df["savings_rate"] * 20
            + (1 - df["credit_utilization"]) * 15
            + (df["emergency_coverage"] / 6).clip(0, 1) * 10
            + df["investment_ratio"] * 5
            + df["credit_score_normalized"] * 5
        )

        # Labels: 0=LOW risk (stable), 1=MEDIUM, 2=HIGH, 3=CRITICAL
        df["label"] = pd.cut(score, bins=[-np.inf, 30, 50, 70, np.inf],
                              labels=[3, 2, 1, 0]).astype(int)
        return df

    @classmethod
    def _train_model(cls) -> Tuple:
        df = cls._generate_synthetic_data(10000)
        X = df[FEATURE_NAMES]
        y = df["label"]

        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

        scaler = StandardScaler()
        X_train_scaled = scaler.fit_transform(X_train)
        X_test_scaled  = scaler.transform(X_test)

        model = GradientBoostingClassifier(
            n_estimators=200,
            learning_rate=0.1,
            max_depth=5,
            random_state=42,
        )
        model.fit(X_train_scaled, y_train)

        preds = model.predict(X_test_scaled)
        logger.info(f"Model accuracy: {accuracy_score(y_test, preds):.4f}")
        logger.info("\n" + classification_report(y_test, preds, target_names=["LOW", "MEDIUM", "HIGH", "CRITICAL"]))

        return model, scaler

    @classmethod
    def compute_features(cls, profile: Dict[str, Any]) -> Dict[str, float]:
        """Derive ML features from a raw financial profile dict."""
        income   = max(profile.get("monthly_income", 1), 1)
        expenses = profile.get("monthly_expenses", 0)
        savings  = profile.get("monthly_savings", 0)
        debt_pmt = profile.get("monthly_debt_payment", 0)
        ef       = profile.get("emergency_fund", 0)
        invest   = profile.get("investment_portfolio", 0)
        assets   = max(profile.get("total_assets", 1), 1)
        credit   = profile.get("credit_score", 650)
        cu       = profile.get("credit_utilization", 0.3)

        return {
            "expense_ratio":           expenses / income,
            "debt_to_income":          debt_pmt / income,
            "savings_rate":            savings  / income,
            "credit_utilization":      cu,
            "emergency_coverage":      ef / max(expenses, 1),
            "investment_ratio":        invest / assets,
            "credit_score_normalized": (credit - 300) / 550,   # normalize 300–850 → 0–1
        }

    @classmethod
    def predict(cls, profile: Dict[str, Any]) -> Dict[str, Any]:
        """Run ML inference on a financial profile."""
        if cls._model is None or cls._scaler is None:
            raise RuntimeError("Model not loaded. Call MLService.load_model() first.")

        features = cls.compute_features(profile)
        X = np.array([[features[f] for f in FEATURE_NAMES]])
        X_scaled = cls._scaler.transform(X)

        proba  = cls._model.predict_proba(X_scaled)[0]
        label  = int(np.argmax(proba))
        confidence = float(proba[label])

        # Convert label to stability score (0=LOW risk → high score)
        stability_score = round((1 - label / 3) * 100 * (0.7 + 0.3 * confidence), 1)
        stability_score = float(np.clip(stability_score, 0, 100))

        # Feature importances
        importances = dict(zip(FEATURE_NAMES, cls._model.feature_importances_))

        return {
            "stability_score":    stability_score,
            "risk_level":         RISK_LABELS[label],
            "confidence":         round(confidence, 4),
            "feature_importance": {k: round(v, 4) for k, v in sorted(importances.items(), key=lambda x: -x[1])},
            "features_used":      {k: round(v, 4) for k, v in features.items()},
        }
