import React, { useEffect } from 'react'
import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, TrendingUp, MessageSquare,
  FileBarChart2, LogOut, Sparkles, Wrench, UserCircle
} from 'lucide-react'
import { useAuthStore } from '../hooks/useAuthStore'
import clsx from 'clsx'

const NAV_SECTIONS = [
  {
    label: 'Overview',
    items: [
      { to: '/',          label: 'Dashboard',    icon: LayoutDashboard, exact: true },
      { to: '/analyzer',  label: 'Risk analyzer', icon: TrendingUp },
      { to: '/reports',   label: 'Reports',       icon: FileBarChart2 },
    ],
  },
  {
    label: 'AI tools',
    items: [
      { to: '/tools', label: 'Tools',       icon: Wrench },
      { to: '/chat',  label: 'AI advisor',  icon: MessageSquare },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/account', label: 'Account', icon: UserCircle },
    ],
  },
]

export default function Layout() {
  const { user, logout, fetchMe } = useAuthStore()
  const navigate = useNavigate()

  useEffect(() => { fetchMe() }, [])

  const handleLogout = () => { logout(); navigate('/login') }

  return (
    <div className="flex h-screen bg-gray-950 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-56 flex-shrink-0 flex flex-col bg-gray-900 border-r border-gray-800">
        <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-800">
          <div className="w-8 h-8 rounded-xl bg-green-500/20 flex items-center justify-center">
            <Sparkles size={16} className="text-green-400" />
          </div>
          <div>
            <p className="font-semibold text-gray-100 text-sm leading-tight">FinStabilityAI</p>
            <p className="text-xs text-gray-500">Financial Intelligence</p>
          </div>
        </div>

        <nav className="flex-1 px-2 py-3 overflow-y-auto space-y-4">
          {NAV_SECTIONS.map(section => (
            <div key={section.label}>
              <p className="text-xs font-medium text-gray-600 uppercase tracking-wider px-2 mb-1">
                {section.label}
              </p>
              {section.items.map(({ to, label, icon: Icon, exact }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={exact}
                  className={({ isActive }) => clsx(
                    'flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all duration-150 mb-0.5',
                    isActive
                      ? 'bg-green-500/15 text-green-400 border border-green-500/20'
                      : 'text-gray-400 hover:text-gray-100 hover:bg-gray-800'
                  )}
                >
                  <Icon size={15} />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-gray-800">
          <div className="flex items-center gap-2.5 mb-2 px-1">
            <div className="w-7 h-7 rounded-full bg-green-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {(user?.full_name?.[0] || user?.email?.[0] || 'U').toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-gray-100 truncate">{user?.full_name || 'User'}</p>
              <p className="text-xs text-gray-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button onClick={handleLogout}
            className="flex items-center gap-2 w-full px-3 py-1.5 rounded-lg text-xs text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all">
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-auto bg-gray-950">
        <Outlet />
      </main>
    </div>
  )
}
