import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'

vi.mock('../utils/api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))
vi.mock('react-hot-toast', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
  Toaster: () => null,
}))
vi.mock('../hooks/useAuthStore', () => ({
  useAuthStore: vi.fn(() => ({
    user: { email: 'test@example.com', full_name: 'Test User' },
    token: 'mock-token',
    login: vi.fn(), logout: vi.fn(), fetchMe: vi.fn(), register: vi.fn(),
  })),
}))

const wrap = (ui) => render(<BrowserRouter>{ui}</BrowserRouter>)

/* ── Layout ────────────────────────────────────────────────── */
import Layout from '../components/Layout'
describe('Layout', () => {
  it('renders all nav sections', () => {
    wrap(<Layout />)
    expect(screen.getByText('Dashboard')).toBeInTheDocument()
    expect(screen.getByText('Risk analyzer')).toBeInTheDocument()
    expect(screen.getByText('Reports')).toBeInTheDocument()
    expect(screen.getByText('AI advisor')).toBeInTheDocument()
    expect(screen.getByText('Tools')).toBeInTheDocument()
    expect(screen.getByText('Account')).toBeInTheDocument()
  })
  it('shows brand name', () => {
    wrap(<Layout />)
    expect(screen.getByText('FinStabilityAI')).toBeInTheDocument()
  })
  it('shows user email', () => {
    wrap(<Layout />)
    expect(screen.getByText('test@example.com')).toBeInTheDocument()
  })
})

/* ── Dashboard ─────────────────────────────────────────────── */
import Dashboard from '../pages/Dashboard'
import api from '../utils/api'
describe('Dashboard', () => {
  beforeEach(() => {
    api.get.mockResolvedValue({ data: { total_predictions: 6, latest_score: 74, latest_risk: 'MEDIUM', avg_score_30d: 70.2, score_trend: 6, total_profiles: 2 } })
  })
  it('renders heading', async () => {
    wrap(<Dashboard />)
    await waitFor(() => expect(screen.getByText('Financial dashboard')).toBeInTheDocument())
  })
  it('shows metric cards', async () => {
    wrap(<Dashboard />)
    await waitFor(() => {
      expect(screen.getByText('Monthly income')).toBeInTheDocument()
      expect(screen.getByText('Credit score')).toBeInTheDocument()
    })
  })
  it('shows quick links', async () => {
    wrap(<Dashboard />)
    await waitFor(() => {
      expect(screen.getByText('Risk analyzer')).toBeInTheDocument()
      expect(screen.getByText('All tools')).toBeInTheDocument()
    })
  })
})

/* ── Analyzer ──────────────────────────────────────────────── */
import Analyzer from '../pages/Analyzer'
describe('Analyzer', () => {
  it('renders heading', () => {
    wrap(<Analyzer />)
    expect(screen.getByText('Risk analyzer')).toBeInTheDocument()
  })
  it('shows all input fields', () => {
    wrap(<Analyzer />)
    expect(screen.getByText('Monthly income (₹)')).toBeInTheDocument()
    expect(screen.getByText('Credit score (300–850)')).toBeInTheDocument()
    expect(screen.getByText('Emergency fund (₹)')).toBeInTheDocument()
  })
  it('shows live score panel', () => {
    wrap(<Analyzer />)
    expect(screen.getByText(/live preview score/i)).toBeInTheDocument()
  })
  it('shows run button', () => {
    wrap(<Analyzer />)
    expect(screen.getByRole('button', { name: /run full ai analysis/i })).toBeInTheDocument()
  })
  it('shows key ratios', () => {
    wrap(<Analyzer />)
    expect(screen.getByText('Expense ratio')).toBeInTheDocument()
    expect(screen.getByText('Savings rate')).toBeInTheDocument()
  })
})

/* ── Reports ───────────────────────────────────────────────── */
import Reports from '../pages/Reports'
describe('Reports', () => {
  beforeEach(() => {
    api.get.mockResolvedValue({ data: [] })
  })
  it('renders heading', async () => {
    wrap(<Reports />)
    await waitFor(() => expect(screen.getByText('Reports')).toBeInTheDocument())
  })
  it('shows stat cards', async () => {
    wrap(<Reports />)
    await waitFor(() => {
      expect(screen.getByText('Total analyses')).toBeInTheDocument()
      expect(screen.getByText('7-day trend')).toBeInTheDocument()
    })
  })
  it('renders table headers', async () => {
    wrap(<Reports />)
    await waitFor(() => {
      expect(screen.getByText('Score')).toBeInTheDocument()
      expect(screen.getByText('Confidence')).toBeInTheDocument()
    })
  })
})

/* ── Tools ─────────────────────────────────────────────────── */
import Tools from '../pages/Tools'
describe('Tools', () => {
  it('renders heading', () => {
    wrap(<Tools />)
    expect(screen.getByText('AI tools')).toBeInTheDocument()
  })
  it('shows all tool cards', () => {
    wrap(<Tools />)
    expect(screen.getByText('AI financial advisor')).toBeInTheDocument()
    expect(screen.getByText('Budget planner')).toBeInTheDocument()
    expect(screen.getByText('Debt payoff planner')).toBeInTheDocument()
    expect(screen.getByText('FIRE calculator')).toBeInTheDocument()
    expect(screen.getByText('Credit score advisor')).toBeInTheDocument()
  })
  it('shows system status panel', () => {
    wrap(<Tools />)
    expect(screen.getByText('System status')).toBeInTheDocument()
    expect(screen.getByText('ML model (XGBoost)')).toBeInTheDocument()
  })
  it('shows knowledge base panel', () => {
    wrap(<Tools />)
    expect(screen.getByText('RAG knowledge base')).toBeInTheDocument()
  })
  it('shows tech stack', () => {
    wrap(<Tools />)
    expect(screen.getByText('FastAPI')).toBeInTheDocument()
    expect(screen.getByText('ChromaDB')).toBeInTheDocument()
  })
})

/* ── Account ───────────────────────────────────────────────── */
import Account from '../pages/Account'
describe('Account', () => {
  it('renders heading', () => {
    wrap(<Account />)
    expect(screen.getByText('Account')).toBeInTheDocument()
  })
  it('shows profile tab by default', () => {
    wrap(<Account />)
    expect(screen.getByText('Personal information')).toBeInTheDocument()
  })
  it('shows all tabs', () => {
    wrap(<Account />)
    expect(screen.getByText('Profile')).toBeInTheDocument()
    expect(screen.getByText('Notifications')).toBeInTheDocument()
    expect(screen.getByText('Security')).toBeInTheDocument()
    expect(screen.getByText('Plan & billing')).toBeInTheDocument()
  })
  it('switches to notifications tab', async () => {
    wrap(<Account />)
    fireEvent.click(screen.getByText('Notifications'))
    await waitFor(() => expect(screen.getByText('Notification preferences')).toBeInTheDocument())
  })
  it('switches to billing tab', async () => {
    wrap(<Account />)
    fireEvent.click(screen.getByText('Plan & billing'))
    await waitFor(() => expect(screen.getByText('Current plan')).toBeInTheDocument())
  })
  it('switches to security tab', async () => {
    wrap(<Account />)
    fireEvent.click(screen.getByText('Security'))
    await waitFor(() => expect(screen.getByText('Change password')).toBeInTheDocument())
  })
})

/* ── Chat ──────────────────────────────────────────────────── */
import ChatAdvisor from '../pages/ChatAdvisor'
describe('ChatAdvisor', () => {
  it('renders heading', () => {
    wrap(<ChatAdvisor />)
    expect(screen.getByText('AI financial advisor')).toBeInTheDocument()
  })
  it('shows input and send button', () => {
    wrap(<ChatAdvisor />)
    expect(screen.getByPlaceholderText(/ask about budgeting/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /send/i })).toBeInTheDocument()
  })
  it('send button disabled when empty', () => {
    wrap(<ChatAdvisor />)
    expect(screen.getByRole('button', { name: /send/i })).toBeDisabled()
  })
  it('shows new chat button', () => {
    wrap(<ChatAdvisor />)
    expect(screen.getByText('New chat')).toBeInTheDocument()
  })
})

/* ── Login ─────────────────────────────────────────────────── */
import Login from '../pages/Login'
import { useAuthStore } from '../hooks/useAuthStore'
describe('Login', () => {
  it('renders form', () => {
    wrap(<Login />)
    expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
  })
  it('shows register link', () => {
    wrap(<Login />)
    expect(screen.getByText('Register')).toBeInTheDocument()
  })
  it('calls login on submit', async () => {
    const mockLogin = vi.fn().mockResolvedValue({})
    useAuthStore.mockReturnValue({ login: mockLogin, token: null })
    wrap(<Login />)
    await userEvent.type(screen.getByPlaceholderText('you@example.com'), 'test@example.com')
    await userEvent.type(screen.getByPlaceholderText('••••••••'), 'password123')
    fireEvent.submit(screen.getByRole('button', { name: /sign in/i }))
    await waitFor(() => expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'password123'))
  })
})
