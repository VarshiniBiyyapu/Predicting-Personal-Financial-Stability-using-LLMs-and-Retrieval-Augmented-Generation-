"""
FinStabilityAI — RAG Service
ChromaDB vector store + sentence-transformers embeddings + Claude LLM
"""

import os
from pathlib import Path
from typing import List, Dict, Any, Optional
from loguru import logger
import anthropic

# ── Financial Knowledge Base ──────────────────────────────────
FINANCIAL_KNOWLEDGE = [
    {
        "id": "budget_503020",
        "text": "The 50/30/20 budget rule: allocate 50% of after-tax income to needs (rent, food, utilities), 30% to wants (entertainment, dining out), and 20% to savings and debt repayment. This is one of the most widely recommended personal finance frameworks.",
        "category": "budgeting",
    },
    {
        "id": "emergency_fund",
        "text": "Financial experts recommend maintaining an emergency fund covering 3–6 months of living expenses. High-risk professions or variable income earners should target 6–12 months. The emergency fund should be kept in a liquid, accessible account like a high-yield savings account.",
        "category": "savings",
    },
    {
        "id": "debt_snowball",
        "text": "The Debt Snowball method: list all debts from smallest to largest balance. Pay minimum payments on all debts except the smallest. Throw every extra dollar at the smallest debt until it's gone, then roll that payment to the next smallest. This provides psychological wins to stay motivated.",
        "category": "debt",
    },
    {
        "id": "debt_avalanche",
        "text": "The Debt Avalanche method: focus extra payments on the debt with the highest interest rate first, regardless of balance. This minimizes total interest paid over time. It is mathematically optimal compared to the snowball method but requires more discipline.",
        "category": "debt",
    },
    {
        "id": "credit_utilization",
        "text": "Credit utilization — the ratio of your credit card balance to your credit limit — should ideally be kept below 30% to maintain a good credit score. Below 10% is considered excellent. High utilization (above 50%) significantly hurts your credit score and signals financial stress to lenders.",
        "category": "credit",
    },
    {
        "id": "dti_ratio",
        "text": "Debt-to-Income (DTI) ratio is calculated by dividing monthly debt payments by gross monthly income. A DTI below 36% is considered healthy. A DTI above 43% typically makes it difficult to qualify for mortgages. A DTI above 50% indicates serious financial stress requiring immediate action.",
        "category": "debt",
    },
    {
        "id": "investment_diversification",
        "text": "Diversification spreads investments across asset classes (stocks, bonds, real estate, cash) to reduce risk. A common guideline: your bond percentage should roughly equal your age (e.g., 30% bonds at age 30). Index funds provide instant diversification at low cost, making them ideal for most investors.",
        "category": "investing",
    },
    {
        "id": "savings_rate",
        "text": "A savings rate of 20% of gross income is considered the baseline for long-term financial security. Savings rates of 30–50% significantly accelerate wealth building and financial independence. Even a 1% increase in savings rate can shave years off your working career.",
        "category": "savings",
    },
    {
        "id": "net_worth_tracking",
        "text": "Net worth (total assets minus total liabilities) is the most comprehensive measure of financial health. Track it monthly to see trends. A positive net worth growing over time, even slowly, indicates financial stability. A decreasing net worth signals the need for immediate budget corrections.",
        "category": "general",
    },
    {
        "id": "zero_based_budget",
        "text": "Zero-Based Budgeting (ZBB): assign every dollar of income a specific purpose so income minus expenses equals zero. Unlike traditional budgets that track past spending, ZBB starts from zero each month. It forces intentional spending decisions and prevents money from silently leaking into unplanned categories.",
        "category": "budgeting",
    },
    {
        "id": "high_risk_signs",
        "text": "Signs of critical financial instability: using credit cards to pay for basic necessities, missing or making minimum-only debt payments, no emergency fund, DTI above 50%, relying on payday loans, frequent overdraft fees. These require immediate action: reduce expenses, increase income, seek debt counseling.",
        "category": "risk",
    },
    {
        "id": "financial_independence",
        "text": "Financial Independence (FI) is achieved when passive income (investments, rentals) covers all living expenses. The FIRE movement targets a 4% withdrawal rate — meaning you need 25× your annual expenses invested. For example, $40,000/year expenses requires $1,000,000 invested.",
        "category": "investing",
    },
]


class RAGService:
    """Retrieval-Augmented Generation pipeline for financial advice."""

    _collection = None
    _client_anthropic = None
    _embedding_model = None
    _initialized = False

    @classmethod
    async def initialize(cls):
        """Initialize ChromaDB, load embeddings, seed knowledge base."""
        if cls._initialized:
            return

        try:
            import chromadb
            from sentence_transformers import SentenceTransformer

            persist_dir = os.getenv("CHROMA_PERSIST_DIR", "./rag/vectorstore/chroma_db")
            Path(persist_dir).mkdir(parents=True, exist_ok=True)

            chroma_client = chromadb.PersistentClient(path=persist_dir)

            cls._embedding_model = SentenceTransformer(
                os.getenv("EMBEDDING_MODEL", "all-MiniLM-L6-v2")
            )

            cls._collection = chroma_client.get_or_create_collection(
                name="financial_knowledge",
                metadata={"hnsw:space": "cosine"},
            )

            # Seed knowledge base if empty
            if cls._collection.count() == 0:
                logger.info("Seeding financial knowledge base...")
                texts     = [doc["text"]     for doc in FINANCIAL_KNOWLEDGE]
                ids       = [doc["id"]       for doc in FINANCIAL_KNOWLEDGE]
                metadatas = [{"category": doc["category"]} for doc in FINANCIAL_KNOWLEDGE]
                embeddings = cls._embedding_model.encode(texts).tolist()

                cls._collection.add(
                    ids=ids,
                    embeddings=embeddings,
                    documents=texts,
                    metadatas=metadatas,
                )
                logger.info(f"✅ Seeded {len(ids)} knowledge chunks into ChromaDB")

            cls._client_anthropic = anthropic.Anthropic(
                api_key=os.getenv("ANTHROPIC_API_KEY", "")
            )
            cls._initialized = True
            logger.info("✅ RAG pipeline initialized")

        except ImportError as e:
            logger.warning(f"RAG dependencies not installed: {e}. Using fallback mode.")
            cls._initialized = True   # Mark as initialized even in fallback mode

    @classmethod
    def retrieve(cls, query: str, top_k: int = 5) -> List[Dict[str, Any]]:
        """Retrieve relevant financial knowledge chunks for a query."""
        if cls._collection is None or cls._embedding_model is None:
            return []

        query_embedding = cls._embedding_model.encode([query]).tolist()
        results = cls._collection.query(
            query_embeddings=query_embedding,
            n_results=min(top_k, cls._collection.count()),
            include=["documents", "metadatas", "distances"],
        )

        chunks = []
        for doc, meta, dist in zip(
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0],
        ):
            score = 1 - dist  # cosine distance → similarity
            if score >= float(os.getenv("RAG_SCORE_THRESHOLD", 0.3)):
                chunks.append({"text": doc, "category": meta.get("category"), "score": round(score, 4)})

        return chunks

    @classmethod
    async def generate_advice(
        cls,
        user_query: str,
        financial_profile: Optional[Dict[str, Any]] = None,
        prediction_result: Optional[Dict[str, Any]] = None,
        conversation_history: Optional[List[Dict]] = None,
    ) -> Dict[str, Any]:
        """Full RAG pipeline: retrieve → augment prompt → generate."""

        # 1. Retrieve relevant chunks
        rag_chunks = cls.retrieve(user_query)

        # 2. Build context string
        context_str = "\n\n".join(
            [f"[{c['category'].upper()}] {c['text']}" for c in rag_chunks]
        ) if rag_chunks else "No specific knowledge retrieved."

        # 3. Build financial context
        fin_ctx = ""
        if financial_profile:
            fin_ctx = f"""
User's Current Financial Snapshot:
- Monthly Income: ${financial_profile.get('monthly_income', 0):,.0f}
- Monthly Expenses: ${financial_profile.get('monthly_expenses', 0):,.0f}
- Monthly Savings: ${financial_profile.get('monthly_savings', 0):,.0f}
- Total Debt: ${financial_profile.get('total_debt', 0):,.0f}
- Emergency Fund: ${financial_profile.get('emergency_fund', 0):,.0f}
- Credit Score: {financial_profile.get('credit_score', 'N/A')}
"""
        if prediction_result:
            fin_ctx += f"""
ML Stability Analysis:
- Stability Score: {prediction_result.get('stability_score', 'N/A')}/100
- Risk Level: {prediction_result.get('risk_level', 'N/A')}
- Confidence: {prediction_result.get('confidence', 0) * 100:.1f}%
"""

        # 4. System prompt
        system_prompt = f"""You are FinStabilityAI, an expert personal financial advisor.
You provide personalized, actionable financial advice grounded in proven financial principles.

KNOWLEDGE BASE (retrieved):
{context_str}

{fin_ctx}

Guidelines:
- Be concise, warm, and actionable
- Always reference specific numbers from the user's profile when available
- Prioritize the most impactful recommendations
- Flag critical risks clearly
- Never give investment advice without acknowledging market risk
- Format key recommendations as a numbered list"""

        # 5. Build messages
        messages = []
        if conversation_history:
            messages.extend(conversation_history[-6:])  # Last 3 turns
        messages.append({"role": "user", "content": user_query})

        # 6. Call LLM
        try:
            response = cls._client_anthropic.messages.create(
                model=os.getenv("CLAUDE_MODEL", "claude-sonnet-4-20250514"),
                max_tokens=1024,
                system=system_prompt,
                messages=messages,
            )
            answer = response.content[0].text
        except Exception as e:
            logger.error(f"LLM call failed: {e}")
            answer = "I apologize, I'm temporarily unable to generate advice. Please check your financial metrics manually."

        return {
            "answer": answer,
            "rag_sources": rag_chunks,
            "model_used": os.getenv("CLAUDE_MODEL", "claude-sonnet-4-20250514"),
        }
