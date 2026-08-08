-- ============================================================
-- FinStabilityAI — PostgreSQL Initialization Schema
-- Runs automatically on first container start
-- ============================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";   -- for text search

-- Ensure UTF-8
SET client_encoding = 'UTF8';

-- ── Users ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    email           VARCHAR(255) UNIQUE NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    full_name       VARCHAR(255),
    is_active       BOOLEAN DEFAULT TRUE,
    is_verified     BOOLEAN DEFAULT FALSE,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ── Financial Profiles ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS financial_profiles (
    id                    SERIAL PRIMARY KEY,
    user_id               INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    monthly_income        NUMERIC(12,2) NOT NULL,
    monthly_expenses      NUMERIC(12,2) NOT NULL,
    monthly_savings       NUMERIC(12,2) NOT NULL,
    total_debt            NUMERIC(12,2) DEFAULT 0,
    monthly_debt_payment  NUMERIC(12,2) DEFAULT 0,
    total_assets          NUMERIC(12,2) DEFAULT 0,
    emergency_fund        NUMERIC(12,2) DEFAULT 0,
    investment_portfolio  NUMERIC(12,2) DEFAULT 0,
    credit_score          INTEGER DEFAULT 650,
    credit_utilization    NUMERIC(5,4)  DEFAULT 0.3,
    -- Derived
    expense_ratio         NUMERIC(8,4),
    debt_to_income        NUMERIC(8,4),
    savings_rate          NUMERIC(8,4),
    emergency_coverage    NUMERIC(8,2),
    -- Meta
    profile_date          TIMESTAMPTZ DEFAULT NOW(),
    notes                 TEXT
);

CREATE INDEX IF NOT EXISTS idx_fp_user_id ON financial_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_fp_date    ON financial_profiles(profile_date DESC);

-- ── Predictions ───────────────────────────────────────────────
CREATE TYPE risk_level AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

CREATE TABLE IF NOT EXISTS predictions (
    id                    SERIAL PRIMARY KEY,
    user_id               INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    financial_profile_id  INTEGER NOT NULL REFERENCES financial_profiles(id) ON DELETE CASCADE,
    stability_score       NUMERIC(6,2) NOT NULL,
    risk_level            risk_level   NOT NULL,
    confidence            NUMERIC(6,4) NOT NULL,
    feature_importance    JSONB,
    llm_analysis          TEXT,
    recommendations       JSONB,
    rag_context_used      JSONB,
    predicted_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pred_user_id    ON predictions(user_id);
CREATE INDEX IF NOT EXISTS idx_pred_date       ON predictions(predicted_at DESC);
CREATE INDEX IF NOT EXISTS idx_pred_risk       ON predictions(risk_level);

-- ── Chat Sessions ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS chat_sessions (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title      VARCHAR(255) DEFAULT 'Financial Chat',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS chat_messages (
    id          SERIAL PRIMARY KEY,
    session_id  INTEGER NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    role        VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
    content     TEXT NOT NULL,
    rag_sources JSONB,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_msgs_session ON chat_messages(session_id);

-- Trigger: update chat_sessions.updated_at on new message
CREATE OR REPLACE FUNCTION update_session_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE chat_sessions SET updated_at = NOW() WHERE id = NEW.session_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_session ON chat_messages;
CREATE TRIGGER trg_update_session
    AFTER INSERT ON chat_messages
    FOR EACH ROW EXECUTE FUNCTION update_session_timestamp();

-- Seed a test user (password: TestPassword123!)
-- bcrypt hash for 'TestPassword123!'
INSERT INTO users (email, hashed_password, full_name, is_verified)
VALUES (
    'demo@finstabilityai.com',
    '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36PcT5R3nwMRqe3T3wMByYu',
    'Demo User',
    TRUE
) ON CONFLICT (email) DO NOTHING;

COMMENT ON TABLE users               IS 'Platform user accounts';
COMMENT ON TABLE financial_profiles  IS 'User financial snapshots for ML analysis';
COMMENT ON TABLE predictions         IS 'ML stability predictions with LLM explanations';
COMMENT ON TABLE chat_sessions       IS 'AI advisor conversation sessions';
COMMENT ON TABLE chat_messages       IS 'Individual messages within chat sessions';
