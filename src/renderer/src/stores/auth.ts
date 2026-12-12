import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import * as authApi from '../api/auth'
import { ApiError, setTokenProvider, setUnauthorizedHandler } from '../api/client'
import type { UserProfile } from '../api/types'
import { getDeviceId } from '../lib/device'

interface AuthState {
  token: string | null
  user: UserProfile | null
  status: 'idle' | 'loading' | 'ready'
  sendSmsCode: (phone: string, scene: 'register' | 'login') => Promise<void>
  register: (input: {
    phone: string
    password: string
    nickname: string
    code: string
  }) => Promise<void>
  loginByPassword: (phone: string, password: string) => Promise<void>
  loginBySms: (phone: string, code: string) => Promise<void>
  logout: () => Promise<void>
  restore: () => Promise<void>
  clearSession: () => void
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      user: null,
      status: 'idle',

      async sendSmsCode(phone, scene) {
        const deviceId = await getDeviceId()
        await authApi.sendSmsCode({ phone, scene, deviceId })
      },

      async register(input) {
        const deviceId = await getDeviceId()
        const { data } = await authApi.register({
          countryCode: '86',
          phone: input.phone,
          password: input.password,
          nickname: input.nickname,
          code: input.code,
          deviceId,
          deviceType: 1,
          deviceName: 'Electron'
        })
        await finishLogin(data.token)
      },

      async loginByPassword(phone, password) {
        const deviceId = await getDeviceId()
        const { data } = await authApi.loginByPassword({
          countryCode: '86',
          phone,
          password,
          deviceId,
          deviceType: 1,
          deviceName: 'Electron'
        })
        await finishLogin(data.token)
      },

      async loginBySms(phone, code) {
        const deviceId = await getDeviceId()
        const { data } = await authApi.loginBySms({
          countryCode: '86',
          phone,
          code,
          deviceId,
          deviceType: 1,
          deviceName: 'Electron'
        })
        await finishLogin(data.token)
      },

      async logout() {
        try {
          await authApi.logout()
        } catch {
          // 登出接口失败不影响本地会话清理
        }
        get().clearSession()
      },

      async restore() {
        if (!get().token) {
          set({ status: 'ready' })
          return
        }
        try {
          const { data } = await authApi.fetchMe()
          set({ user: data, status: 'ready' })
        } catch (error) {
          if (error instanceof ApiError && error.status === 401) {
            set({ token: null, user: null, status: 'ready' })
            return
          }
          // 网络异常时保留 token，允许用户之后重试
          set({ status: 'ready' })
        }
      },

      clearSession() {
        set({ token: null, user: null })
      }
    }),
    {
      name: 'wechat.auth',
      partialize: (state) => ({ token: state.token })
    }
  )
)

async function finishLogin(token: string): Promise<void> {
  useAuthStore.setState({ token, status: 'loading' })
  try {
    const { data } = await authApi.fetchMe()
    useAuthStore.setState({ user: data, status: 'ready' })
  } catch (error) {
    useAuthStore.setState({ token: null, user: null, status: 'ready' })
    throw error
  }
}

setTokenProvider(() => useAuthStore.getState().token)
setUnauthorizedHandler(() => useAuthStore.getState().clearSession())
