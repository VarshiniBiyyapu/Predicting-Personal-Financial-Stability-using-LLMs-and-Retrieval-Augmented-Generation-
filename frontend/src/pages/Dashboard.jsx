import React, { useEffect, useState } from 'react'
import { TrendingUp, TrendingDown, Minus, Activity, Zap, MessageSquare, Wrench, FileBarChart2 } from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Link } from 'react-router-dom'
import api from '../utils/api'

const RISK_COLORS = { LOW: '#1D9E75', MEDIUM: '#EF9F27', HIGH: '#E24B4A', CRITICAL: '#E24B4A' }
const RISK_BADGE  = { LOW: 'risk-badge-low', MEDIUM: 'risk-badge-medium', HIGH: 'risk-badge-high', CRITICAL: 'risk-badge-critical' }

const MOCK_STATS = { total_predictions: 6, latest_score: 74, latest_risk: 'MEDIUM', avg_score_30d: 70.2, score_trend: 6, total_profiles: 2 }
const MOCK_HISTORY = [
  { score: 55, risk: 'HIGH',   date: '2026-03-01T00:00:00' },
  { score: 58, risk: 'HIGH',   date: '2026-04-01T00:00:00' },
  { score: 63, risk: 'MEDIUM', date: '2026-04-15T00:00:00' },
  { score: 68, risk: 'MEDIUM', date: '2026-05-01T00:00:00' },
  { score: 71, risk: 'MEDIUM', date: '2026-05-15T00:00:00' },
  { score: 74, risk: 'MEDIUM', date: '2026-06-04T00:00:00' },
]

function ScoreRing({ score, risk }) {
  const circ   = 251.33
  const offset = circ - (score / 100) * circ
  const color  = RISK_COLORS[risk] || '#888780'
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="120" height="120" viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r="40" fill="none" stroke="#1f2937" strokeWidth="9" />
        <circle cx="60" cy="60" r="40" fill="none" stroke={color} strokeWidth="9"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round" transform="rotate(-90 60 60)"
          style={{ transition: 'stroke-dashoffset 1.2s ease-out' }} />
      </svg>
      <div className="absolute text-center">
        <p className="text-2xl font-bold text-gray-100">{score?.toFixed(0) ?? '--'}</p>
        <p className="text-xs text-gray-400">/ 100</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const [stats,   setStats]   = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/reports/dashboard').catch(() => ({ data: MOCK_STATS })),
      api.get('/reports/score-history?days=60').catch(() => ({ data: [] })),
    ]).then(([s, h]) => {
      setStats(s.data || MOCK_STATS)
      const raw = h.data.length > 0 ? h.data : MOCK_HISTORY
      setHistory(raw.map(d => ({
        ...d,
        label: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        score: d.score || d.stability_score,
      })))
    }).finally(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-2 border-green-500/30 border-t-green-500 rounded-full animate-spin" />
    </div>
  )

  const trend     = stats?.score_trend
  const TrendIcon = !trend ? Minus : trend > 0 ? TrendingUp : TrendingDown

  return (
    <div className="p-8 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-100 mb-0.5">Financial dashboard</h1>
          <p className="text-gray-400 text-xs">Last updated Jun 4, 2026</p>
        </div>
        <Link to="/analyzer" className="btn-primary flex items-center gap-2 text-sm">
          <Activity size={15} /> New analysis
        </Link>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Monthly income',  value: '₹85,000', sub: '+12% vs last month', up: true  },
          { label: 'Monthly expenses',value: '₹52,400', sub: '+5% vs last month',  up: false },
          { label: 'Savings rate',    value: '38.4%',   sub: '+2.1pp this month',  up: true  },
          { label: 'Credit score',    value: '742',     sub: '+8 pts this quarter',up: true  },
        ].map(m => (
          <div key={m.label} className="card">
            <p className="text-xs text-gray-400 mb-2">{m.label}</p>
            <p className="text-2xl font-semibold text-gray-100">{m.value}</p>
            <p className="text-xs mt-1">
              <span className={m.up ? 'text-green-400' : 'text-amber-400'}>
                {m.up ? '↑' : '↑'} {m.sub}
              </span>
            </p>
          </div>
        ))}
      </div>

      {/* Score + trend row */}
      <div className="grid grid-cols-3 gap-6 mb-6">
        {/* Score card */}
        <div className="card flex flex-col items-center text-center gap-2">
          <p className="text-xs text-gray-400 font-medium">Stability score</p>
          <ScoreRing score={stats?.latest_score} risk={stats?.latest_risk} />
          {stats?.latest_risk && (
            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${RISK_BADGE[stats.latest_risk]}`}>
              {stats.latest_risk} RISK
            </span>
          )}
          <div className="w-full text-left border-t border-gray-800 pt-3 mt-1 space-y-1.5">
            <div className="flex justify-between text-xs"><span className="text-gray-400">Expense ratio</span><span className="text-gray-200">61.6%</span></div>
            <div className="flex justify-between text-xs"><span className="text-gray-400">Debt-to-income</span><span className="text-gray-200">12.4%</span></div>
            <div className="flex justify-between text-xs"><span className="text-gray-400">Emergency coverage</span><span className="text-green-400">4.2 months</span></div>
          </div>
        </div>

        {/* Trend chart */}
        <div className="card col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-gray-100">Score trend — 60 days</p>
              <p className="text-xs text-gray-500">ML model prediction history</p>
            </div>
            <div className="flex items-center gap-1">
              <TrendIcon size={14} className={trend > 0 ? 'text-green-400' : 'text-red-400'} />
              <span className={`text-sm font-medium ${trend > 0 ? 'text-green-400' : 'text-red-400'}`}>
                {trend != null ? `${trend > 0 ? '+' : ''}${trend}` : '—'}
              </span>
              <span className="text-xs text-gray-500 ml-1">vs 7 days ago</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <AreaChart data={history}>
              <defs>
                <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#1D9E75" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#1D9E75" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="label" tick={{ fill: '#6b7280', fontSize: 10 }} />
              <YAxis domain={[40, 100]} tick={{ fill: '#6b7280', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: '#1a2030', border: '1px solid #2d3748', borderRadius: 8 }}
                labelStyle={{ color: '#9ca3af' }} itemStyle={{ color: '#1D9E75' }} />
              <Area type="monotone" dataKey="score" stroke="#1D9E75" fill="url(#sg)" strokeWidth={2} dot={{ fill: '#1D9E75', r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { to: '/analyzer',  icon: Activity,     color: 'green',  label: 'Risk analyzer',  sub: 'Run ML prediction'     },
          { to: '/chat',      icon: MessageSquare,color: 'purple', label: 'AI advisor',     sub: 'Chat with FinBot'      },
          { to: '/reports',   icon: FileBarChart2, color: 'blue',   label: 'Reports',       sub: 'View score history'    },
          { to: '/tools',     icon: Wrench,       color: 'amber',  label: 'All tools',     sub: 'Budget, debt & more'   },
        ].map(q => {
          const Icon = q.icon
          return (
            <Link key={q.to} to={q.to}
              className="card hover:border-gray-600 transition-colors group cursor-pointer">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl bg-${q.color}-500/15 flex items-center justify-center group-hover:bg-${q.color}-500/25 transition-colors`}>
                  <Icon size={16} className={`text-${q.color}-400`} />
                </div>
                <div>
                  <p className="font-medium text-gray-100 text-sm">{q.label}</p>
                  <p className="text-xs text-gray-500">{q.sub}</p>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
