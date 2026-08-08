# ============================================================
# FinStabilityAI — Makefile
# Usage: make <target>
# ============================================================

.PHONY: help setup dev build test clean docker-up docker-down

# Colors
GREEN  := \033[0;32m
YELLOW := \033[0;33m
NC     := \033[0m

help:
	@echo ""
	@echo "$(GREEN)FinStabilityAI — Available Commands$(NC)"
	@echo "──────────────────────────────────────"
	@echo "  $(YELLOW)make setup$(NC)        Install all dependencies"
	@echo "  $(YELLOW)make dev$(NC)          Start development servers"
	@echo "  $(YELLOW)make docker-up$(NC)    Start full stack with Docker"
	@echo "  $(YELLOW)make docker-down$(NC)  Stop Docker stack"
	@echo "  $(YELLOW)make test$(NC)         Run all tests"
	@echo "  $(YELLOW)make test-back$(NC)    Run backend tests"
	@echo "  $(YELLOW)make test-front$(NC)   Run frontend tests"
	@echo "  $(YELLOW)make train$(NC)        Train ML model"
	@echo "  $(YELLOW)make seed-rag$(NC)     Seed RAG knowledge base"
	@echo "  $(YELLOW)make init-db$(NC)      Initialize database"
	@echo "  $(YELLOW)make clean$(NC)        Remove build artifacts"
	@echo ""

# ── Setup ─────────────────────────────────────────────────────
setup:
	@echo "$(GREEN)Setting up backend...$(NC)"
	cd backend && python -m venv venv && ./venv/bin/pip install -r requirements.txt
	@echo "$(GREEN)Setting up frontend...$(NC)"
	cd frontend && npm install
	@echo "$(GREEN)Copying .env...$(NC)"
	cp -n .env.example .env || true
	@echo "$(GREEN)Setup complete! Edit .env and run: make dev$(NC)"

# ── Development ───────────────────────────────────────────────
dev:
	@echo "$(GREEN)Starting development servers...$(NC)"
	docker-compose up postgres redis -d
	sleep 3
	$(MAKE) -j2 dev-back dev-front

dev-back:
	cd backend && ./venv/bin/uvicorn app.main:app --reload --port 8000

dev-front:
	cd frontend && npm run dev

# ── Docker ───────────────────────────────────────────────────
docker-up:
	docker-compose up --build -d
	@echo "$(GREEN)Stack running!"
	@echo "  Frontend: http://localhost:3000"
	@echo "  Backend:  http://localhost:8000"
	@echo "  API Docs: http://localhost:8000/docs$(NC)"

docker-down:
	docker-compose down

docker-logs:
	docker-compose logs -f

# ── Database ─────────────────────────────────────────────────
init-db:
	cd backend && ./venv/bin/python scripts/init_db.py

# ── ML ───────────────────────────────────────────────────────
train:
	cd backend && ./venv/bin/python scripts/train_model.py

seed-rag:
	cd backend && ./venv/bin/python scripts/seed_rag.py

# ── Tests ─────────────────────────────────────────────────────
test: test-back test-front

test-back:
	@echo "$(GREEN)Running backend tests...$(NC)"
	cd backend && ./venv/bin/pytest tests/ -v --cov=app

test-front:
	@echo "$(GREEN)Running frontend tests...$(NC)"
	cd frontend && npm run test

# ── Build ─────────────────────────────────────────────────────
build:
	cd frontend && npm run build
	@echo "$(GREEN)Frontend built to frontend/dist/$(NC)"

# ── Clean ─────────────────────────────────────────────────────
clean:
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null || true
	find . -type f -name "*.pyc" -delete 2>/dev/null || true
	rm -rf backend/.coverage backend/coverage_html backend/.pytest_cache
	rm -rf frontend/dist frontend/node_modules/.cache
	@echo "$(GREEN)Clean complete!$(NC)"
