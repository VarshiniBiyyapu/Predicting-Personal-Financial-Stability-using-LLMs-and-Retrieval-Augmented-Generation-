# 💰 FinStabilityAI — Predicting Personal Financial Stability using LLMs & RAG

> An end-to-end AI-powered platform that combines **Machine Learning**, **Large Language Models (LLMs)**, and **Retrieval-Augmented Generation (RAG)** to assess, predict, and advise on personal financial stability.

---

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (React + Vite)              │
│  Dashboard │ Risk Analyzer │ Chat Advisor │ Reports         │
└────────────────────────┬────────────────────────────────────┘
                         │ REST API / WebSocket
┌────────────────────────▼────────────────────────────────────┐
│                   Backend (FastAPI)                         │
│  Auth │ Financial API │ ML Inference │ RAG Pipeline         │
└──────┬──────────┬────────────┬──────────────────────────────┘
       │          │            │
  ┌────▼───┐ ┌───▼────┐ ┌────▼────────────────┐
  │PostgreSQL│ │ Redis  │ │  ML Model (XGBoost) │
  │(User DB) │ │(Cache) │ │  + LLM (Claude API) │
  └─────────┘ └────────┘ └────────┬────────────┘
                                  │
                         ┌────────▼────────┐
                         │  RAG Pipeline   │
                         │  ChromaDB +     │
                         │  Embeddings     │
                         └─────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Docker & Docker Compose
- Anthropic API Key

### 1. Clone & Setup
```bash
git clone https://github.com/your-org/FinStabilityAI.git
cd FinStabilityAI
cp .env.example .env
# Fill in your API keys in .env
```

### 2. Start with Docker (Recommended)
```bash
docker-compose up --build
```
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

### 3. Manual Setup (Development)
```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python scripts/init_db.py
uvicorn app.main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

---

## 📁 Project Structure

```
FinStabilityAI/
├── backend/                  # FastAPI application
│   ├── app/
│   │   ├── api/             # Route handlers
│   │   ├── core/            # Config, security, settings
│   │   ├── models/          # SQLAlchemy ORM models
│   │   ├── services/        # Business logic
│   │   └── utils/           # Helpers
│   ├── tests/               # Pytest test suite
│   └── requirements.txt
├── frontend/                 # React + Vite SPA
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Route pages
│   │   ├── hooks/           # Custom React hooks
│   │   └── utils/           # API clients, helpers
│   └── package.json
├── ml/                       # ML model training & serving
│   ├── notebooks/           # Jupyter exploration notebooks
│   └── models/              # Trained model artifacts
├── rag/                      # RAG pipeline
│   ├── vectorstore/         # ChromaDB persistence
│   ├── embeddings/          # Embedding utilities
│   └── retrievers/          # Retrieval chains
├── database/                 # DB schemas & migrations
├── docker/                   # Dockerfiles
├── .github/workflows/        # CI/CD pipelines
└── docker-compose.yml
```

---

## 🔧 Key Features

| Feature | Technology |
|---|---|
| Financial Risk Score | XGBoost ML Model |
| AI Financial Advisor | Claude (Anthropic LLM) |
| Knowledge Retrieval | RAG with ChromaDB + Sentence Transformers |
| Backend API | FastAPI + SQLAlchemy |
| Frontend | React 18 + Vite + TailwindCSS |
| Database | PostgreSQL + Redis |
| Auth | JWT + bcrypt |
| Testing | Pytest + Vitest |
| CI/CD | GitHub Actions |
| Containerization | Docker + Docker Compose |

---

## 🧪 Testing
```bash
# Backend tests
cd backend && pytest tests/ -v --cov=app

# Frontend tests
cd frontend && npm run test

# E2E tests
npm run test:e2e
```

---

## 📊 ML Model

The financial stability predictor uses XGBoost trained on:
- Income vs. Expense Ratio
- Debt-to-Income Ratio
- Savings Rate
- Credit Utilization
- Emergency Fund Coverage
- Investment Diversification Score

**Output**: Stability Score (0–100) + Risk Category (Low/Medium/High/Critical)

---

## 🤖 RAG Pipeline

Financial knowledge base includes:
- Personal finance best practices
- Budgeting frameworks (50/30/20 rule, Zero-based)
- Debt management strategies
- Investment principles
- Emergency fund guidelines

Retrieved context is injected into LLM prompts for grounded, accurate financial advice.

---

![image alt](https://github.com/GANGALAPUDIVENKATESH/Predicting-Personal-Financial-Stability-using-LLMs-and-Retrieval-Augmented-Generation/blob/be4efed42882c3dd81f5e76b40f8bcdfdbb92b0c/FinStabilityAI_Dashboard.png)

## 📄 License
MIT License — see [LICENSE](LICENSE)
