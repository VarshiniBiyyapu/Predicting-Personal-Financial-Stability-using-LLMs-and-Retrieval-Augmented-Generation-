import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-hot-toast'
import { User, Bell, Shield, CreditCard, Trash2, Save, Eye, EyeOff } from 'lucide-react'
import { useAuthStore } from '../hooks/useAuthStore'
import api from '../utils/api'

function Toggle({ defaultOn = true, label }) {
  const [on, setOn] = useState(defaultOn)
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-gray-800 last:border-0">
      <span className="text-sm text-gray-300">{label}</span>
      <button
        onClick={() => setOn(!on)}
        aria-label={`Toggle ${label}`}
        className={`relative w-9 h-5 rounded-full transition-colors duration-200 ${on ? 'bg-green-500' : 'bg-gray-700'}`}
      >
        <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all duration-200 ${on ? 'left-4' : 'left-0.5'}`} />
      </button>
    </div>
  )
}

const TABS = [
  { id: 'profile',       label: 'Profile',       icon: User      },
  { id: 'notifications', label: 'Notifications', icon: Bell      },
  { id: 'security',      label: 'Security',      icon: Shield    },
  { id: 'billing',       label: 'Plan & billing', icon: CreditCard },
]

export default function Account() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [tab,     setTab]     = useState('profile')
  const [saving,  setSaving]  = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [form, setForm] = useState({
    full_name: user?.full_name || 'Arjun Rao',
    email:     user?.email     || 'arjun@example.com',
    currency:  'INR (₹)',
    language:  'English',
  })
  const [pwdForm, setPwdForm] = useState({ current: '', next: '', confirm: '' })

  const saveProfile = async () => {
    setSaving(true)
    try {
      await new Promise(r => setTimeout(r, 600))
      toast.success('Profile updated!')
    } catch {
      toast.error('Failed to save profile.')
    } finally {
      setSaving(false)
    }
  }

  const changePassword = async () => {
    if (pwdForm.next !== pwdForm.confirm) { toast.error('Passwords do not match.'); return }
    if (pwdForm.next.length < 8) { toast.error('Password must be at least 8 characters.'); return }
    setSaving(true)
    await new Promise(r => setTimeout(r, 600))
    toast.success('Password changed!')
    setPwdForm({ current: '', next: '', confirm: '' })
    setSaving(false)
  }

  const handleDelete = () => {
    if (window.confirm('Are you sure? This will permanently delete your account and all data.')) {
      logout(); navigate('/login')
    }
  }

  return (
    <div className="p-8 animate-fade-in">
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1">
          <User size={18} className="text-blue-400" />
          <h1 className="text-2xl font-bold text-gray-100">Account</h1>
        </div>
        <p className="text-gray-400 text-sm">Manage your profile, notifications, security, and billing</p>
      </div>

      <div className="grid grid-cols-4 gap-8">
        {/* Sidebar tabs */}
        <div className="col-span-1">
          <div className="card p-2 space-y-0.5">
            {TABS.map(t => {
              const Icon = t.icon
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all ${
                    tab === t.id
                      ? 'bg-green-500/15 text-green-400'
                      : 'text-gray-400 hover:text-gray-100 hover:bg-gray-800'
                  }`}
                >
                  <Icon size={15} />
                  {t.label}
                </button>
              )
            })}
          </div>

          {/* User card */}
          <div className="card mt-4 text-center">
            <div className="w-14 h-14 rounded-full bg-green-600 flex items-center justify-center text-white text-xl font-bold mx-auto mb-3">
              {(form.full_name?.[0] || 'A').toUpperCase()}
            </div>
            <p className="font-medium text-gray-100 text-sm">{form.full_name}</p>
            <p className="text-xs text-gray-400 mt-0.5">{form.email}</p>
            <span className="inline-block mt-2 text-xs bg-blue-500/20 text-blue-400 px-2.5 py-0.5 rounded-full">Pro plan</span>
          </div>
        </div>

        {/* Tab content */}
        <div className="col-span-3">

          {tab === 'profile' && (
            <div className="grid grid-cols-2 gap-6">
              <div className="card">
                <p className="text-sm font-medium text-gray-100 mb-5">Personal information</p>
                {[
                  { label: 'Full name',  key: 'full_name', type: 'text'  },
                  { label: 'Email',      key: 'email',     type: 'email' },
                ].map(f => (
                  <div key={f.key} className="mb-4">
                    <label className="block text-xs text-gray-400 mb-1.5">{f.label}</label>
                    <input type={f.type} value={form[f.key]}
                      onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                      className="input-field text-sm" />
                  </div>
                ))}
                <div className="mb-4">
                  <label className="block text-xs text-gray-400 mb-1.5">Currency preference</label>
                  <select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })}
                    className="input-field text-sm">
                    {['INR (₹)', 'USD ($)', 'EUR (€)', 'GBP (£)'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="mb-5">
                  <label className="block text-xs text-gray-400 mb-1.5">Language</label>
                  <select value={form.language} onChange={e => setForm({ ...form, language: e.target.value })}
                    className="input-field text-sm">
                    {['English', 'Hindi', 'Tamil', 'Telugu', 'Kannada'].map(l => <option key={l}>{l}</option>)}
                  </select>
                </div>
                <button onClick={saveProfile} disabled={saving}
                  className="btn-primary w-full flex items-center justify-center gap-2">
                  {saving ? <div className="w-4 h-4 border-2 border-gray-900/30 border-t-gray-900 rounded-full animate-spin" /> : <Save size={14} />}
                  {saving ? 'Saving…' : 'Save profile'}
                </button>
              </div>
              <div className="card">
                <p className="text-sm font-medium text-gray-100 mb-5">Usage statistics</p>
                {[
                  { label: 'Analyses this month', value: '6 / unlimited' },
                  { label: 'AI advisor messages',  value: '24 / unlimited' },
                  { label: 'Data exports',         value: '3 / 10' },
                  { label: 'Financial profiles',   value: '2 created' },
                  { label: 'Member since',         value: 'Jan 2026' },
                ].map(s => (
                  <div key={s.label} className="flex justify-between text-sm py-2.5 border-b border-gray-800 last:border-0">
                    <span className="text-gray-400">{s.label}</span>
                    <span className="font-medium text-gray-100">{s.value}</span>
                  </div>
                ))}
                <button
                  onClick={() => { logout(); navigate('/login') }}
                  className="w-full mt-5 flex items-center justify-center gap-2 py-2 rounded-xl text-sm text-red-400 hover:bg-red-500/10 border border-red-500/20 transition-all"
                >
                  Sign out of all devices
                </button>
              </div>
            </div>
          )}

          {tab === 'notifications' && (
            <div className="card max-w-lg">
              <p className="text-sm font-medium text-gray-100 mb-5">Notification preferences</p>
              <Toggle defaultOn={true}  label="Weekly score digest email" />
              <Toggle defaultOn={true}  label="Risk level change alerts" />
              <Toggle defaultOn={true}  label="AI advisor new suggestions" />
              <Toggle defaultOn={false} label="Monthly spending alerts" />
              <Toggle defaultOn={true}  label="Monthly PDF report" />
              <Toggle defaultOn={false} label="Product updates and tips" />
              <Toggle defaultOn={true}  label="Security alerts" />
              <button onClick={() => toast.success('Preferences saved!')}
                className="btn-primary mt-5 flex items-center gap-2">
                <Save size={14} /> Save preferences
              </button>
            </div>
          )}

          {tab === 'security' && (
            <div className="grid grid-cols-2 gap-6">
              <div className="card">
                <p className="text-sm font-medium text-gray-100 mb-5">Change password</p>
                {[
                  { label: 'Current password', key: 'current' },
                  { label: 'New password',     key: 'next'    },
                  { label: 'Confirm password', key: 'confirm' },
                ].map(f => (
                  <div key={f.key} className="mb-4">
                    <label className="block text-xs text-gray-400 mb-1.5">{f.label}</label>
                    <div className="relative">
                      <input
                        type={showPwd ? 'text' : 'password'}
                        value={pwdForm[f.key]}
                        onChange={e => setPwdForm({ ...pwdForm, [f.key]: e.target.value })}
                        placeholder="••••••••"
                        className="input-field text-sm pr-10"
                      />
                      {f.key === 'current' && (
                        <button type="button" onClick={() => setShowPwd(!showPwd)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-200">
                          {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                <button onClick={changePassword} disabled={saving}
                  className="btn-primary w-full flex items-center justify-center gap-2">
                  <Shield size={14} /> {saving ? 'Saving…' : 'Change password'}
                </button>
              </div>
              <div className="card">
                <p className="text-sm font-medium text-gray-100 mb-5">Data & privacy</p>
                <Toggle defaultOn={true}  label="Allow usage analytics" />
                <Toggle defaultOn={false} label="Share anonymised data" />
                <Toggle defaultOn={true}  label="Session activity logging" />
                <div className="mt-6 pt-4 border-t border-gray-800">
                  <p className="text-xs text-gray-400 mb-3">Danger zone</p>
                  <button onClick={handleDelete}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm text-red-400 border border-red-500/20 hover:bg-red-500/10 transition-all">
                    <Trash2 size={14} /> Delete account permanently
                  </button>
                </div>
              </div>
            </div>
          )}

          {tab === 'billing' && (
            <div className="grid grid-cols-2 gap-6">
              <div className="card">
                <p className="text-sm font-medium text-gray-100 mb-1">Current plan</p>
                <div className="flex items-center gap-3 my-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
                    <CreditCard size={18} className="text-blue-400" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-100">Pro plan</p>
                    <p className="text-xs text-gray-400">₹499 / month · Renews Jul 4, 2026</p>
                  </div>
                </div>
                {[
                  { label: 'Unlimited analyses',       ok: true  },
                  { label: 'Unlimited AI advisor chat', ok: true  },
                  { label: '10 data exports / month',  ok: true  },
                  { label: 'Priority support',         ok: true  },
                  { label: 'Custom ML model training', ok: false },
                  { label: 'Team access (5 seats)',    ok: false },
                ].map(f => (
                  <div key={f.label} className="flex items-center gap-2 py-1.5 text-sm">
                    <span className={f.ok ? 'text-green-400' : 'text-gray-600'}>
                      {f.ok ? '✓' : '✗'}
                    </span>
                    <span className={f.ok ? 'text-gray-300' : 'text-gray-600'}>{f.label}</span>
                  </div>
                ))}
                <button className="btn-secondary w-full mt-4 text-sm">Upgrade to Enterprise</button>
              </div>
              <div className="card">
                <p className="text-sm font-medium text-gray-100 mb-4">Payment history</p>
                {[
                  { date: 'Jun 4, 2026', amount: '₹499', status: 'Paid' },
                  { date: 'May 4, 2026', amount: '₹499', status: 'Paid' },
                  { date: 'Apr 4, 2026', amount: '₹499', status: 'Paid' },
                  { date: 'Mar 4, 2026', amount: '₹499', status: 'Paid' },
                ].map((p, i) => (
                  <div key={i} className="flex justify-between items-center py-2.5 border-b border-gray-800 last:border-0 text-sm">
                    <div>
                      <p className="text-gray-300">{p.date}</p>
                      <p className="text-xs text-gray-500">Pro plan monthly</p>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-gray-100">{p.amount}</p>
                      <span className="text-xs bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full">{p.status}</span>
                    </div>
                  </div>
                ))}
                <button className="btn-secondary w-full mt-4 text-sm">Download invoices</button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  )
}
