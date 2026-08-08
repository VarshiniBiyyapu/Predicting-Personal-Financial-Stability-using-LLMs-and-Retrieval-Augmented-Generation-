import React from 'react'
import { Link } from 'react-router-dom'
import {
  MessageSquare, TrendingUp, Calculator, CreditCard,
  Target, Star, Zap, CheckCircle, AlertCircle, BookOpen
} from 'lucide-react'

const TOOLS = [
  {
    icon: MessageSquare, iconCls: 'bg-green-500/15 text-green-400',
    name: 'AI financial advisor',
    badge: 'RAG-powered',
    badgeCls: 'bg-purple-500/20 text-purple-400',
    desc: 'Chat with Claude — answers grounded in a knowledge base of financial best practices.',
    link: '/chat',
    cta: 'Open advisor',
  },
  {
    icon: TrendingUp, iconCls: 'bg-blue-500/15 text-blue-400',
    name: 'Risk analyzer',
    badge: 'ML model',
    badgeCls: 'bg-blue-500/20 text-blue-400',
    desc: 'XGBoost-powered stability scoring. Adjust inputs and watch your score update in real time.',
    link: '/analyzer',
    cta: 'Run analysis',
  },
  {
    icon: Calculator, iconCls: 'bg-amber-500/15 text-amber-400',
    name: 'Budget planner',
    badge: 'New',
    badgeCls: 'bg-amber-500/20 text-amber-400',
    desc: '50/30/20 and zero-based budgeting frameworks. Plan your monthly allocations instantly.',
    link: '/chat?q=budget',
    cta: 'Plan budget',
  },
  {
    icon: CreditCard, iconCls: 'bg-purple-500/15 text-purple-400',
    name: 'Debt payoff planner',
    badge: null,
    desc: 'Compare snowball vs avalanche strategies. Find the optimal path to becoming debt-free.',
    link: '/chat?q=debt',
    cta: 'Plan payoff',
  },
  {
    icon: Target, iconCls: 'bg-orange-500/15 text-orange-400',
    name: 'FIRE calculator',
    badge: null,
    desc: 'Calculate your financial independence number using the 4% rule. See when you can retire.',
    link: '/chat?q=fire',
    cta: 'Calculate FIRE',
  },
  {
    icon: Star, iconCls: 'bg-yellow-500/15 text-yellow-400',
    name: 'Credit score advisor',
    badge: null,
    desc: 'Step-by-step guidance to improve your credit score, reduce utilization, and build history.',
    link: '/chat?q=credit',
    cta: 'Improve score',
  },
]

const KB_CATEGORIES = [
  { name: 'Budgeting',  count: 3, color: 'bg-green-500' },
  { name: 'Debt',       count: 3, color: 'bg-blue-500'  },
  { name: 'Savings',    count: 2, color: 'bg-amber-500' },
  { name: 'Investing',  count: 2, color: 'bg-purple-500'},
  { name: 'Credit',     count: 1, color: 'bg-orange-500'},
  { name: 'Risk',       count: 1, color: 'bg-red-500'   },
]

const SYSTEM_STATUS = [
  { label: 'ML model (XGBoost)',        status: 'Active',       ok: true },
  { label: 'RAG pipeline',             status: 'Active',       ok: true },
  { label: 'ChromaDB vector store',    status: '12 chunks',    ok: true },
  { label: 'LLM (Claude)',             status: 'Connected',    ok: true },
  { label: 'Sentence Transformers',    status: 'all-MiniLM-L6', ok: true },
  { label: 'API version',              status: 'v1.0.0',       ok: null  },
]

export default function Tools() {
  return (
    <div className="p-8 animate-fade-in">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <Zap size={18} className="text-amber-400" />
          <h1 className="text-2xl font-bold text-gray-100">AI tools</h1>
        </div>
        <p className="text-gray-400 text-sm">All tools powered by ML, RAG, and Claude LLM</p>
      </div>

      <div className="grid grid-cols-2 gap-8">
        {/* ── Tool grid ── */}
        <div>
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">Available tools</p>
          <div className="space-y-2">
            {TOOLS.map(tool => {
              const Icon = tool.icon
              return (
                <Link
                  key={tool.name}
                  to={tool.link}
                  className="flex items-start gap-3 p-3 rounded-xl border border-gray-800 bg-gray-900 hover:border-green-500/30 hover:bg-gray-800/60 transition-all group"
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${tool.iconCls}`}>
                    <Icon size={17} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="text-sm font-medium text-gray-100">{tool.name}</p>
                      {tool.badge && (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${tool.badgeCls}`}>
                          {tool.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 leading-relaxed">{tool.desc}</p>
                  </div>
                  <span className="text-xs text-green-400 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 mt-0.5">
                    {tool.cta} →
                  </span>
                </Link>
              )
            })}
          </div>
        </div>

        {/* ── Sidebar panels ── */}
        <div className="flex flex-col gap-5">
          {/* Knowledge base */}
          <div className="card">
            <div className="flex items-center gap-2 mb-4">
              <BookOpen size={15} className="text-purple-400" />
              <p className="text-sm font-medium text-gray-100">RAG knowledge base</p>
            </div>
            <div className="space-y-2">
              {KB_CATEGORIES.map(c => (
                <div key={c.name} className="flex items-center gap-3">
                  <span className="text-xs text-gray-400 w-20">{c.name}</span>
                  <div className="flex-1 bg-gray-800 rounded-full h-1.5">
                    <div className={`h-1.5 rounded-full ${c.color}`} style={{ width: `${(c.count / 3) * 100}%` }} />
                  </div>
                  <span className="text-xs text-gray-500 w-6 text-right">{c.count}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-3 border-t border-gray-800 pt-3">
              12 financial knowledge chunks indexed in ChromaDB using all-MiniLM-L6-v2 embeddings.
            </p>
          </div>

          {/* System status */}
          <div className="card">
            <p className="text-sm font-medium text-gray-100 mb-4">System status</p>
            <div className="space-y-0">
              {SYSTEM_STATUS.map(s => (
                <div key={s.label} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0">
                  <span className="text-xs text-gray-400">{s.label}</span>
                  <div className="flex items-center gap-1.5">
                    {s.ok === true  && <CheckCircle size={11} className="text-green-400" />}
                    {s.ok === false && <AlertCircle size={11} className="text-red-400"   />}
                    <span className={`text-xs font-medium ${
                      s.ok === true ? 'text-green-400' :
                      s.ok === false ? 'text-red-400' : 'text-gray-400'
                    }`}>{s.status}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tech stack */}
          <div className="card">
            <p className="text-sm font-medium text-gray-100 mb-3">Tech stack</p>
            <div className="flex flex-wrap gap-2">
              {['FastAPI', 'XGBoost', 'ChromaDB', 'Claude API', 'LangChain', 'Sentence Transformers',
                'PostgreSQL', 'Redis', 'React 18', 'Vite', 'TailwindCSS', 'Docker'].map(t => (
                <span key={t} className="text-xs bg-gray-800 text-gray-300 px-2 py-1 rounded-lg border border-gray-700">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
