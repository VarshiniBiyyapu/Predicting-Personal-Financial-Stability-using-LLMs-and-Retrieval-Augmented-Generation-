# FinStabilityAI — Deployment Guide

## Prerequisites
- Python 3.10+, Node.js 18+, Docker 24+, Docker Compose v2+
- Anthropic API Key (https://console.anthropic.com)

---

## Local Development Setup

### Step 1 — Clone and Configure
```bash
git clone https://github.com/your-org/FinStabilityAI.git
cd FinStabilityAI
cp .env.example .env
# Edit .env: fill in ANTHROPIC_API_KEY, passwords
```

### Step 2 — Start Databases
```bash
docker-compose up postgres redis -d
```

### Step 3 — Backend
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python scripts/init_db.py       # Create DB tables
python scripts/train_model.py   # Train ML model
python scripts/seed_rag.py      # Seed ChromaDB
uvicorn app.main:app --reload --port 8000
```

### Step 4 — Frontend
```bash
cd frontend && npm install && npm run dev
# Open http://localhost:3000
```

---

## Docker Deployment (Full Stack)
```bash
docker-compose up --build -d

# Services:
# Frontend  -> http://localhost:3000
# Backend   -> http://localhost:8000
# API Docs  -> http://localhost:8000/docs
```

---

## Running Tests

### Backend
```bash
cd backend && pytest tests/ -v --cov=app
```

### Frontend
```bash
cd frontend && npm run test
```

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| ANTHROPIC_API_KEY | YES | Claude LLM API key |
| DATABASE_URL | YES | PostgreSQL async URL |
| APP_SECRET_KEY | YES | App secret (32+ chars) |
| JWT_SECRET_KEY | YES | JWT secret (32+ chars) |
| REDIS_URL | NO | Redis connection URL |
| CLAUDE_MODEL | NO | Claude model name |
| CHROMA_PERSIST_DIR | NO | ChromaDB storage path |
| ML_MODEL_PATH | NO | XGBoost model path |

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/v1/auth/register | Register user |
| POST | /api/v1/auth/login | Login (JWT) |
| GET  | /api/v1/auth/me | Current user |
| POST | /api/v1/financial/profile | Create profile |
| GET  | /api/v1/financial/profiles | List profiles |
| POST | /api/v1/predict/ | ML + LLM prediction |
| POST | /api/v1/predict/quick | Quick prediction |
| POST | /api/v1/chat/message | AI chat (RAG) |
| GET  | /api/v1/reports/dashboard | Dashboard stats |
| GET  | /api/v1/reports/score-history | Score history |
| GET  | /health | Health check |

Full docs: http://localhost:8000/docs
