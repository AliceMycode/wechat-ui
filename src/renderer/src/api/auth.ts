import { request } from './client'
import type {
  PasswordLoginRequest,
  RegisterRequest,
  Result,
  SendSmsCodeRequest,
  SmsLoginRequest,
  TokenData,
  UserProfile,
  VerifySmsCodeRequest
} from './types'

export function sendSmsCode(payload: SendSmsCodeRequest): Promise<Result<void>> {
  return request<void>('/api/sms/code', { method: 'POST', body: payload, withToken: false })
}

export function verifySmsCode(payload: VerifySmsCodeRequest): Promise<Result<void>> {
  return request<void>('/api/sms/verify', { method: 'POST', body: payload, withToken: false })
}

export function register(payload: RegisterRequest): Promise<Result<TokenData>> {
  return request<TokenData>('/api/user/register', {
    method: 'POST',
    body: payload,
    withToken: false
  })
}

export function loginByPassword(payload: PasswordLoginRequest): Promise<Result<TokenData>> {
  return request<TokenData>('/api/auth/login/password', {
    method: 'POST',
    body: payload,
    withToken: false
  })
}

export function loginBySms(payload: SmsLoginRequest): Promise<Result<TokenData>> {
  return request<TokenData>('/api/auth/login/sms', {
    method: 'POST',
    body: payload,
    withToken: false
  })
}

export function logout(): Promise<Result<void>> {
  return request<void>('/api/auth/logout', { method: 'POST' })
}

export function fetchMe(): Promise<Result<UserProfile>> {
  return request<UserProfile>('/api/user/me')
}
