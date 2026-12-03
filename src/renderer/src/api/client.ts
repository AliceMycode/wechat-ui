import axios, { AxiosError } from 'axios'
import type { Result } from './types'

declare module 'axios' {
  interface AxiosRequestConfig {
    /** 是否自动附加 Authorization 头，默认 true */
    withToken?: boolean
  }
}

export class ApiError extends Error {
  readonly code: string
  readonly status: number

  constructor(message: string, code: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.status = status
  }
}

let tokenProvider: (() => string | null) | null = null
let unauthorizedHandler: (() => void) | null = null

export function setTokenProvider(provider: () => string | null): void {
  tokenProvider = provider
}

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  withToken?: boolean
}

const PROD_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? 'http://localhost:8080'

const http = axios.create({
  // 开发环境用相对路径，经 Vite 代理转发；生产环境直连后端（需要后端开启 CORS）
  baseURL: import.meta.env.DEV ? '' : PROD_BASE,
  timeout: 15000
})

http.interceptors.request.use((config) => {
  if (config.withToken !== false) {
    const token = tokenProvider?.() ?? null
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`)
    }
  }
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error))
)

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error
  }
  if (axios.isAxiosError(error)) {
    const response = error.response
    if (response) {
      const result = response.data as Result<unknown> | null
      if (response.status === 401) {
        unauthorizedHandler?.()
        return new ApiError(
          result?.message ?? '登录已过期，请重新登录',
          result?.code ?? 'A0301',
          401
        )
      }
      return new ApiError(
        result?.message ?? '请求失败',
        result?.code ?? `HTTP_${response.status}`,
        response.status
      )
    }
    if (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT) {
      return new ApiError('请求超时，请稍后重试', 'TIMEOUT', 0)
    }
    return new ApiError('网络连接失败，请确认后端服务已启动', 'NETWORK_ERROR', 0)
  }
  return new ApiError('网络连接失败，请确认后端服务已启动', 'NETWORK_ERROR', 0)
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const response = await http.request<Result<T>>({
    url: path,
    method: options.method ?? 'GET',
    data: options.body,
    withToken: options.withToken !== false
  })

  const result = response.data
  if (!result || typeof result.code !== 'string') {
    throw new ApiError('服务端响应异常', 'INVALID_RESPONSE', response.status)
  }
  if (result.code !== '00000') {
    throw new ApiError(result.message || '请求失败', result.code, response.status)
  }
  return result.data as T
}
