export interface Result<T> {
  code: string
  message: string
  data: T
  /** 分页字段：仅分页接口返回，与 code / message 同级 */
  pageNum?: number
  pageSize?: number
  total?: number
  pages?: number
}

export interface TokenData {
  token: string
}

export interface UserProfile {
  userId: string
  nickname: string
  avatarFileId: string | null
  signature: string | null
  gender: 0 | 1 | 2
  area: string | null
  birthday: string | null
  createTime: string
}

export type SmsScene = 'register' | 'login' | 'reset'

export interface SendSmsCodeRequest {
  phone: string
  scene: SmsScene
  deviceId: string
}

export interface VerifySmsCodeRequest {
  phone: string
  scene: SmsScene
  code: string
}

export interface DeviceInfo {
  deviceId: string
  deviceType?: number
  deviceName?: string
}

export interface PasswordLoginRequest extends DeviceInfo {
  countryCode?: string
  phone: string
  password: string
}

export interface SmsLoginRequest extends DeviceInfo {
  countryCode?: string
  phone: string
  code: string
}

export interface RegisterRequest extends DeviceInfo {
  countryCode?: string
  phone: string
  password: string
  nickname: string
  code: string
}
