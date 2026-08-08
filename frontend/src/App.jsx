import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './hooks/useAuthStore'

import Layout      from './components/Layout'
import Dashboard   from './pages/Dashboard'
import Analyzer    from './pages/Analyzer'
import ChatAdvisor from './pages/ChatAdvisor'
import Reports     from './pages/Reports'
import Tools       from './pages/Tools'
import Account     from './pages/Account'
import Login       from './pages/Login'
import Register    from './pages/Register'

function ProtectedRoute({ children }) {
  const { token } = useAuthStore()
  return token ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login"    element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route index             element={<Dashboard />} />
        <Route path="analyzer"   element={<Analyzer />} />
        <Route path="chat"       element={<ChatAdvisor />} />
        <Route path="reports"    element={<Reports />} />
        <Route path="tools"      element={<Tools />} />
        <Route path="account"    element={<Account />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
