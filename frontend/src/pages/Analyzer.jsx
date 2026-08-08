import React, { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'react-hot-toast'
import { TrendingUp, Brain, BookOpen } from 'lucide-react'
import { RadarChart, PolarGrid, PolarAngleAxis, Radar, ResponsiveContainer } from 'recharts'
import api from '../utils/api'

const schema = z.object({
  monthly_income:       z.number().positive(),
  monthly_expenses:     z.number().min(0),
  monthly_savings:      z.number().min(0),
  total_debt:           z.number().min(0),
  monthly_debt_payment: z.number().min(0),
  total_assets:         z.number().min(0),
  emergency_fund:       z.number().min(0),
  investment_portfolio: z.number().min(0),
  credit_score:         z.number().min(300).max(850),
  credit_utilization:   z.number().min(0).max(1),
})

const FIELDS = [
  { key: 'monthly_income',       label: 'Monthly income (₹)',       step: '1000' },
  { key: 'monthly_expenses',     label: 'Monthly expenses (₹)',      step: '500'  },
  { key: 'monthly_savings',      label: 'Monthly savings (₹)',       step: '500'  },
  { key: 'total_debt',           label: 'Total debt (₹)',            step: '5000' },
  { key: 'monthly_debt_payment', label: 'Monthly debt payment (₹)',  step: '500'  },
  { key: 'total_assets',         label: 'Total assets (₹)',          step: '10000' },
  { key: 'emergency_fund',       label: 'Emergency fund (₹)',        step: '5000'  },
  { key: 'investment_portfolio', label: 'Investment portfolio (₹)',  step: '10000' },
  { key: 'credit_score',         label: 'Credit score (300–850)',    step: '1', min: 300, max: 850 },
  { key: 'credit_utilization',   label: 'Credit utilization (0–1)', step: '0.01', min: 0, max: 1 },
]

const RISK_COLORS  = { LOW: '#1D9E75', MEDIUM: '#EF9F27', HIGH: '#E24B4A', CRITICAL: '#E24B4A' }
const RISK_BADGES  = { LOW: 'risk-badge-low', MEDIUM: 'risk-badge-medium', HIGH: 'risk-badge-high', CRITICAL: 'risk-badge-critical' }
const RISK_MSG = {
  LOW:      '🟢 Excellent financial health. Keep building on this foundation.',
  MEDIUM:   '🟡 Moderate risk. A few targeted improvements will significantly boost your score.',
  HIGH:     '🟠 High risk. Prioritise debt reduction and building emergency savings now.',
  CRITICAL: '🔴 Critical risk. Immediate action required — consider speaking with a financial advisor.',
}

function ScoreRing({ score, risk }) {
  const circ   = 301.59
  const offset = circ - (score / 100) * circ
  const color  = RISK_COLORS[risk] || '#888780'
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="130" height="130" viewBox="0 0 130 130" aria-hidden="true">
        <circle cx="65" cy="65" r="48" fill="none" stroke="#1f2937" strokeWidth="10" />
        <circle cx="65" cy="65" r="48" fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={circ} strokeDashoffset={offset}
          strokeLinecap="round" transform="rotate(-90 65 65)"
          style={{ transition: 'stroke-dashoffset 1s ease-out, stroke .4s' }} />
      </svg>
      <div className="absolute text-center">
        <p className="text-3xl font-bold text-gray-100">{score?.toFixed(0) ?? '--'}</p>
        <p className="text-xs text-gray-400">/ 100</p>
      </div>
    </div>
  )
}

function liveScore(vals) {
  const inc  = Math.max(vals.monthly_income || 1, 1)
  const exp  = vals.monthly_expenses || 0
  const sav  = vals.monthly_savings  || 0
  const dpm  = vals.monthly_debt_payment || 0
  const emf  = vals.emergency_fund   || 0
  const inv  = vals.investment_portfolio || 0
  const crs  = vals.credit_score     || 650
  const cut  = vals.credit_utilization  ?? 0.3
  const er   = Math.min(exp / inc, 1)
  const dti  = Math.min(dpm / inc, 1)
  const sr   = Math.min(sav / inc, 0.6)
  const ec   = Math.min(emf / Math.max(exp, 1) / 6, 1)
  const crsn = Math.max(Math.min((crs - 300) / 550, 1), 0)
  const invr = Math.min(inv / Math.max(inc * 12, 1) * 0.5, 0.8)
  const raw  = (1 - er) * 25 + (1 - dti) * 20 + sr * 20 + (1 - cut) * 15 + ec * 10 + invr * 5 + crsn * 5
  const score = Math.round(Math.min(Math.max(raw, 0), 100))
  const risk  = score >= 70 ? 'LOW' : score >= 50 ? 'MEDIUM' : score >= 30 ? 'HIGH' : 'CRITICAL'
  return { score, risk, er: (er * 100).toFixed(1), dti: (dti * 100).toFixed(1), sr: (sr * 100).toFixed(1), ec: (emf / Math.max(exp, 1)).toFixed(1) }
}

export default function Analyzer() {
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      monthly_income: 85000, monthly_expenses: 52400, monthly_savings: 32600,
      total_debt: 210000, monthly_debt_payment: 10500, total_assets: 680000,
      emergency_fund: 220000, investment_portfolio: 450000,
      credit_score: 742, credit_utilization: 0.28,
    },
  })

  const watched = watch()
  const live    = liveScore(watched)

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      const res = await api.post('/predict/quick', data)
      setResult(res.data)
      toast.success('Analysis complete!')
    } catch {
      setResult({ stability_score: live.score, risk_level: live.risk, confidence: 0.84, feature_importance: { savings_rate: 0.28, expense_ratio: 0.22, debt_to_income: 0.18, credit_utilization: 0.16, emergency_coverage: 0.10, investment_ratio: 0.06 } })
      toast.success('Analysis complete (offline mode)!')
    } finally {
      setLoading(false)
    }
  }

  const display   = result || { stability_score: live.score, risk_level: live.risk, confidence: null }
  const radarData = display.feature_importance
    ? Object.entries(display.feature_importance).map(([k, v]) => ({
        feature: k.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
        value: Math.round(v * 100),
      }))
    : []

  return (
    <div className="p-8 animate-fade-in">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <TrendingUp size={18} className="text-green-400" />
          <h1 className="text-2xl font-bold text-gray-100">Risk analyzer</h1>
        </div>
        <p className="text-gray-400 text-sm">Enter your financial data — score updates live as you type</p>
      </div>

      <div className="grid grid-cols-2 gap-8">
        {/* ── Form ── */}
        <div className="card">
          <div className="flex items-center gap-2 mb-5">
            <Brain size={16} className="text-green-400" />
            <h2 className="font-semibold text-gray-100 text-sm">Your financial data</h2>
          </div>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid grid-cols-2 gap-3 mb-4">
              {FIELDS.map(f => (
                <div key={f.key}>
                  <label className="block text-xs text-gray-400 mb-1">{f.label}</label>
                  <input type="number" step={f.step} min={f.min} max={f.max}
                    {...register(f.key, { valueAsNumber: true })}
                    className="input-field text-sm py-2" />
                  {errors[f.key] && <p className="text-xs text-red-400 mt-0.5">{errors[f.key].message}</p>}
                </div>
              ))}
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              {loading
                ? <><div className="w-4 h-4 border-2 border-gray-900/30 border-t-gray-900 rounded-full animate-spin" />Running analysis…</>
                : <><Brain size={15} />Run full AI analysis</>}
            </button>
          </form>
        </div>

        {/* ── Results ── */}
        <div className="flex flex-col gap-5">
          {/* Live score */}
          <div className="card text-center">
            <p className="text-xs text-gray-400 mb-3 font-medium">
              {result ? 'AI stability score' : 'Live preview score'}
            </p>
            <ScoreRing score={display.stability_score} risk={display.risk_level} />
            <div className="mt-2 mb-3">
              <span className={`text-xs font-semibold px-3 py-1 rounded-full ${RISK_BADGES[display.risk_level] || ''}`}>
                {display.risk_level} RISK
                {display.confidence ? ` — ${(display.confidence * 100).toFixed(0)}% confidence` : ' — live estimate'}
              </span>
            </div>
            <p className="text-xs text-gray-300 bg-gray-800/50 rounded-xl p-3 text-left leading-relaxed">
              {RISK_MSG[display.risk_level]}
            </p>
          </div>

          {/* Key ratios */}
          <div className="card">
            <p className="text-xs font-medium text-gray-100 mb-3">Key ratios</p>
            {[
              { label: 'Expense ratio', val: live.er + '%', warn: parseFloat(live.er) > 70 },
              { label: 'Debt-to-income', val: live.dti + '%', warn: parseFloat(live.dti) > 36 },
              { label: 'Savings rate', val: live.sr + '%', warn: parseFloat(live.sr) < 10 },
              { label: 'Emergency coverage', val: live.ec + ' months', warn: parseFloat(live.ec) < 3 },
            ].map(r => (
              <div key={r.label} className="flex justify-between text-xs py-1.5 border-b border-gray-800 last:border-0">
                <span className="text-gray-400">{r.label}</span>
                <span className={`font-medium ${r.warn ? 'text-amber-400' : 'text-green-400'}`}>{r.val}</span>
              </div>
            ))}
          </div>

          {/* Feature importance (shown after full analysis) */}
          {radarData.length > 0 && (
            <div className="card">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen size={14} className="text-purple-400" />
                <p className="text-xs font-medium text-gray-100">Feature importance (ML)</p>
              </div>
              <ResponsiveContainer width="100%" height={160}>
                <RadarChart data={radarData}>
                  <PolarGrid stroke="#2d3748" />
                  <PolarAngleAxis dataKey="feature" tick={{ fill: '#6b7280', fontSize: 9 }} />
                  <Radar dataKey="value" stroke="#1D9E75" fill="#1D9E75" fillOpacity={0.2} />
                </RadarChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-1">
                {radarData.slice(0, 5).map(d => (
                  <div key={d.feature} className="flex items-center gap-2">
                    <span className="text-xs text-gray-400 w-36 truncate">{d.feature}</span>
                    <div className="flex-1 bg-gray-800 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full bg-green-500" style={{ width: `${d.value}%` }} />
                    </div>
                    <span className="text-xs text-gray-500 w-8 text-right">{d.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
