import { request } from './client'
import type {
  PasswordLoginRequest,
  RegisterRequest,
  SendSmsCodeRequest,
  SmsLoginRequest,
  TokenData,
  UserProfile,
  VerifySmsCodeRequest
} from './types'

export function sendSmsCode(payload: SendSmsCodeRequest): Promise<void> {
  return request<void>('/api/sms/code', { method: 'POST', body: payload, withToken: false })
}

export function verifySmsCode(payload: VerifySmsCodeRequest): Promise<void> {
  return request<void>('/api/sms/verify', { method: 'POST', body: payload, withToken: false })
}

export function register(payload: RegisterRequest): Promise<TokenData> {
  return request<TokenData>('/api/user/register', {
    method: 'POST',
    body: payload,
    withToken: false
  })
}

export function loginByPassword(payload: PasswordLoginRequest): Promise<TokenData> {
  return request<TokenData>('/api/auth/login/password', {
    method: 'POST',
    body: payload,
    withToken: false
  })
}

export function loginBySms(payload: SmsLoginRequest): Promise<TokenData> {
  return request<TokenData>('/api/auth/login/sms', {
    method: 'POST',
    body: payload,
    withToken: false
  })
}

export function logout(): Promise<void> {
  return request<void>('/api/auth/logout', { method: 'POST' })
}

export function fetchMe(): Promise<UserProfile> {
  return request<UserProfile>('/api/user/me')
}
