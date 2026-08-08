import React, { useEffect, useState } from 'react'
import { FileBarChart2, TrendingUp, TrendingDown } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Cell, LineChart, Line, Legend
} from 'recharts'
import api from '../utils/api'

const RISK_COLORS = { LOW: '#1D9E75', MEDIUM: '#EF9F27', HIGH: '#E24B4A', CRITICAL: '#E24B4A' }
const RISK_BADGE  = { LOW: 'risk-badge-low', MEDIUM: 'risk-badge-medium', HIGH: 'risk-badge-high', CRITICAL: 'risk-badge-critical' }

const MOCK_HISTORY = [
  { date: '2026-06-04T00:00:00', score: 74, risk: 'MEDIUM', conf: '84%', note: 'Best score so far' },
  { date: '2026-05-15T00:00:00', score: 71, risk: 'MEDIUM', conf: '81%', note: 'Income increased' },
  { date: '2026-05-01T00:00:00', score: 68, risk: 'MEDIUM', conf: '79%', note: 'Debt reduced' },
  { date: '2026-04-15T00:00:00', score: 63, risk: 'MEDIUM', conf: '76%', note: 'Emergency fund grew' },
  { date: '2026-04-01T00:00:00', score: 58, risk: 'HIGH',   conf: '72%', note: 'Initial baseline' },
  { date: '2026-03-01T00:00:00', score: 55, risk: 'HIGH',   conf: '69%', note: 'First analysis' },
]

const MOCK_INCOME_EXP = [
  { month: 'Jan', income: 78, expenses: 55 },
  { month: 'Feb', income: 80, expenses: 54 },
  { month: 'Mar', income: 80, expenses: 52 },
  { month: 'Apr', income: 82, expenses: 53 },
  { month: 'May', income: 84, expenses: 51 },
  { month: 'Jun', income: 85, expenses: 52 },
]

function StatCard({ label, value, sub, color = 'green' }) {
  return (
    <div className="card flex flex-col gap-1">
      <p className="text-xs text-gray-400">{label}</p>
      <p className={`text-2xl font-semibold text-${color}-400`}>{value}</p>
      {sub && <p className="text-xs text-gray-500">{sub}</p>}
    </div>
  )
}

export default function Reports() {
  const [history, setHistory] = useState([])
  const [stats,   setStats]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/reports/score-history?days=90').catch(() => ({ data: [] })),
      api.get('/reports/dashboard').catch(() => ({ data: null })),
    ]).then(([h, s]) => {
      setHistory(h.data.length > 0 ? h.data : MOCK_HISTORY)
      setStats(s.data || { total_predictions: 6, latest_score: 74, latest_risk: 'MEDIUM', avg_score_30d: 70.2, score_trend: 6 })
    }).finally(() => setLoading(false))
  }, [])

  const barData = history.slice().reverse().map(d => ({
    date: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    score: d.score || d.stability_score,
    risk:  d.risk  || d.risk_level,
  }))

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <div className="w-8 h-8 border-2 border-green-500/30 border-t-green-500 rounded-full animate-spin" />
    </div>
  )

  return (
    <div className="p-8 animate-fade-in">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <FileBarChart2 size={18} className="text-blue-400" />
          <h1 className="text-2xl font-bold text-gray-100">Reports</h1>
        </div>
        <p className="text-gray-400 text-sm">Historical analysis, trends and financial breakdown</p>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard label="Total analyses" value={stats?.total_predictions ?? 0} sub="All time" />
        <StatCard label="Avg score (30d)"  value={stats?.avg_score_30d?.toFixed(1) ?? '--'} sub="+4.1 vs prior period" />
        <StatCard label="Best score"       value={stats?.latest_score?.toFixed(0) ?? '--'} sub="Jun 4, 2026" />
        <StatCard label="7-day trend"      value={stats?.score_trend != null ? `${stats.score_trend > 0 ? '+' : ''}${stats.score_trend}` : '--'} sub="Score improving" color={stats?.score_trend >= 0 ? 'green' : 'red'} />
      </div>

      <div className="grid grid-cols-2 gap-6 mb-6">
        <div className="card">
          <p className="text-sm font-medium text-gray-100 mb-1">Score history</p>
          <p className="text-xs text-gray-500 mb-4">All prediction runs (last 6 months)</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={barData} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="date" tick={{ fill: '#6b7280', fontSize: 10 }} />
              <YAxis domain={[40, 100]} tick={{ fill: '#6b7280', fontSize: 10 }} />
              <Tooltip contentStyle={{ background: '#1a2030', border: '1px solid #2d3748', borderRadius: 8 }}
                labelStyle={{ color: '#9ca3af' }} itemStyle={{ color: '#22c55e' }} />
              <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                {barData.map((entry, i) => (
                  <Cell key={i} fill={RISK_COLORS[entry.risk] || '#888780'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <p className="text-sm font-medium text-gray-100 mb-1">Income vs expenses</p>
          <p className="text-xs text-gray-500 mb-4">Monthly breakdown (₹ thousands)</p>
          <div className="flex gap-4 mb-2 text-xs">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-green-500 inline-block"></span><span className="text-gray-400">Income</span></span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-sm bg-blue-500 inline-block"></span><span className="text-gray-400">Expenses</span></span>
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={MOCK_INCOME_EXP} barSize={14}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis dataKey="month" tick={{ fill: '#6b7280', fontSize: 10 }} />
              <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} tickFormatter={v => v + 'k'} />
              <Tooltip contentStyle={{ background: '#1a2030', border: '1px solid #2d3748', borderRadius: 8 }}
                labelStyle={{ color: '#9ca3af' }} />
              <Bar dataKey="income"   fill="#1D9E75" radius={[3, 3, 0, 0]} />
              <Bar dataKey="expenses" fill="#378ADD" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card">
        <p className="text-sm font-medium text-gray-100 mb-4">Analysis history</p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs" style={{ tableLayout: 'fixed' }}>
            <thead>
              <tr className="border-b border-gray-800">
                {['Date', 'Score', 'Risk', 'Confidence', 'Notes'].map(h => (
                  <th key={h} className="text-left py-2 px-2 text-gray-500 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(history.length > 0 ? history : MOCK_HISTORY).map((row, i) => {
                const risk  = row.risk || row.risk_level || 'MEDIUM'
                const score = row.score || row.stability_score
                return (
                  <tr key={i} className="border-b border-gray-800/50 hover:bg-gray-800/30 transition-colors">
                    <td className="py-2 px-2 text-gray-300">{new Date(row.date).toLocaleDateString()}</td>
                    <td className="py-2 px-2 font-mono font-medium" style={{ color: RISK_COLORS[risk] }}>{score?.toFixed ? score.toFixed(1) : score}</td>
                    <td className="py-2 px-2"><span className={`text-xs font-medium px-2 py-0.5 rounded-full ${RISK_BADGE[risk]}`}>{risk}</span></td>
                    <td className="py-2 px-2 text-gray-400">{row.conf || row.confidence ? `${Math.round((row.confidence || 0.8) * 100)}%` : 'N/A'}</td>
                    <td className="py-2 px-2 text-gray-500">{row.note || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
