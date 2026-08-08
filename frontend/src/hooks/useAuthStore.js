import { create } from 'zustand'
import api from '../utils/api'

export const useAuthStore = create((set, get) => ({
  user:  null,
  token: localStorage.getItem('access_token') || null,

  login: async (email, password) => {
    const formData = new FormData()
    formData.append('username', email)
    formData.append('password', password)

    const { data } = await api.post('/auth/login', formData)
    localStorage.setItem('access_token',  data.access_token)
    localStorage.setItem('refresh_token', data.refresh_token)
    set({ token: data.access_token })

    // Fetch user profile
    const me = await api.get('/auth/me', {
      headers: { Authorization: `Bearer ${data.access_token}` }
    })
    set({ user: me.data })
    return me.data
  },

  register: async (email, password, fullName) => {
    await api.post('/auth/register', { email, password, full_name: fullName })
  },

  logout: () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    set({ user: null, token: null })
  },

  fetchMe: async () => {
    try {
      const { data } = await api.get('/auth/me')
      set({ user: data })
    } catch {
      get().logout()
    }
  },
}))
