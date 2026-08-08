import React, { useState, useRef, useEffect } from 'react'
import { Send, Bot, User, BookOpen, Sparkles, RefreshCw } from 'lucide-react'
import { toast } from 'react-hot-toast'
import api from '../utils/api'

const SUGGESTIONS = [
  "How can I build a 6-month emergency fund?",
  "What's the best way to pay off ₹2 lakh in debt?",
  "Explain the 50/30/20 budgeting rule",
  "How do I improve my credit score from 742?",
  "Should I invest or pay off debt first?",
  "What is the FIRE number and how do I calculate mine?",
]

function Message({ msg }) {
  const isUser = msg.role === 'user'
  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 flex-shrink-0 rounded-full flex items-center justify-center ${isUser ? 'bg-green-600' : 'bg-purple-600/50 border border-purple-500/30'}`}>
        {isUser ? <User size={13} className="text-white" /> : <Bot size={13} className="text-purple-300" />}
      </div>
      <div className={`max-w-[80%] ${isUser ? 'chat-bubble-user' : 'chat-bubble-ai'}`}>
        <p className="text-sm text-gray-100 whitespace-pre-wrap leading-relaxed">{msg.content}</p>
        {msg.rag_sources?.length > 0 && (
          <div className="mt-2 pt-2 border-t border-gray-700/50">
            <p className="text-xs text-gray-500 flex items-center gap-1 mb-1.5">
              <BookOpen size={10} /> Retrieved from knowledge base
            </p>
            <div className="flex flex-wrap gap-1">
              {msg.rag_sources.map((s, i) => (
                <span key={i} className="text-xs bg-gray-700/50 text-gray-400 px-2 py-0.5 rounded-full capitalize">
                  {s.category} · {(s.score * 100).toFixed(0)}%
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function ChatAdvisor() {
  const [messages,  setMessages]  = useState([])
  const [input,     setInput]     = useState('')
  const [loading,   setLoading]   = useState(false)
  const [sessionId, setSessionId] = useState(null)
  const endRef = useRef(null)

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  useEffect(() => {
    setMessages([{
      role: 'assistant',
      content: "Hi! I'm FinBot, your AI-powered financial advisor.\n\nI use a knowledge base of proven financial principles combined with your personal data to give you grounded, actionable advice.\n\nWhat financial question can I help you with today?",
      rag_sources: [],
    }])
    const q = new URLSearchParams(window.location.search).get('q')
    if (q) {
      const prompts = { budget: 'Help me build a personalised budget plan', debt: 'What is the best strategy to pay off my debt?', credit: 'How can I improve my credit score?', fire: 'Calculate my FIRE number and financial independence target' }
      if (prompts[q]) setTimeout(() => send(prompts[q]), 300)
    }
  }, [])

  const send = async (text) => {
    const msg = (text || input).trim()
    if (!msg) return
    setMessages(prev => [...prev, { role: 'user', content: msg }])
    setInput('')
    setLoading(true)
    try {
      const { data } = await api.post('/chat/message', { message: msg, session_id: sessionId || undefined })
      setSessionId(data.session_id)
      setMessages(prev => [...prev, { role: 'assistant', content: data.answer, rag_sources: data.rag_sources || [] }])
    } catch {
      const fallback = "I'm running in offline mode right now. Based on your query, here are some general principles:\n\n1. Build an emergency fund covering 3–6 months of expenses first.\n2. Pay down high-interest debt (above 7%) before investing.\n3. Aim for a savings rate of at least 20% of your income.\n4. Keep credit utilization below 30% to maintain a healthy credit score.\n\nConnect your backend and add your ANTHROPIC_API_KEY for personalised AI advice!"
      setMessages(prev => [...prev, { role: 'assistant', content: fallback, rag_sources: [] }])
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setSessionId(null)
    setMessages([{
      role: 'assistant',
      content: "New conversation started! What financial question can I help you with?",
      rag_sources: [],
    }])
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-8 py-4 border-b border-gray-800 flex-shrink-0">
        <div>
          <div className="flex items-center gap-2">
            <Sparkles size={16} className="text-purple-400" />
            <h1 className="text-lg font-bold text-gray-100">AI financial advisor</h1>
            <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">RAG + Claude</span>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">Grounded in financial best practices · ChromaDB knowledge base</p>
        </div>
        <button onClick={reset} className="btn-secondary text-xs flex items-center gap-1.5">
          <RefreshCw size={12} /> New chat
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-8 py-5 space-y-5">
        {messages.map((msg, i) => <Message key={i} msg={msg} />)}
        {loading && (
          <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-purple-600/50 border border-purple-500/30 flex items-center justify-center">
              <Bot size={13} className="text-purple-300" />
            </div>
            <div className="chat-bubble-ai flex items-center gap-2">
              <div className="flex gap-1">
                {[0, 1, 2].map(i => (
                  <div key={i} className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 150}ms` }} />
                ))}
              </div>
              <span className="text-xs text-gray-400">Retrieving context & thinking…</span>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Suggestions */}
      {messages.length <= 1 && (
        <div className="px-8 pb-3 flex gap-2 flex-wrap">
          {SUGGESTIONS.map(s => (
            <button key={s} onClick={() => send(s)}
              className="text-xs bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-1.5 rounded-full border border-gray-700 transition-colors">
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <div className="px-8 pb-6 pt-2 flex gap-3 flex-shrink-0 border-t border-gray-800">
        <input
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }}
          placeholder="Ask about budgeting, debt management, investing, credit score…"
          className="input-field flex-1 text-sm"
          disabled={loading}
        />
        <button onClick={() => send()} disabled={loading || !input.trim()} className="btn-primary px-4 flex items-center gap-2">
          <Send size={14} /> Send
        </button>
      </div>
    </div>
  )
}
