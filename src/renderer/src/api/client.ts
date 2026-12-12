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

/**
 * 把任意错误统一转换成 ApiError。
 * 由响应拦截器的错误分支调用，实际收到的通常是 AxiosError
 * （HTTP 非 2xx、超时、断网等「HTTP 层失败」，不含 2xx 的业务错误）。
 */
function toApiError(error: unknown): ApiError {
  // 已经是 ApiError 时直接返回，避免被重复包装（防御性判断）
  if (error instanceof ApiError) {
    return error
  }
  // 只有 axios 抛出的错误才带有 response / code 等细节，可进一步区分原因
  if (axios.isAxiosError(error)) {
    // 有 response：请求到达了服务端并返回了 4xx / 5xx，可读取响应体
    const response = error.response
    if (response) {
      // 后端统一响应结构：{ code, message, data }
      const result = response.data as Result<unknown> | null
      // 401：登录态失效，先通知外部清理会话（跳转登录），再抛业务错误
      if (response.status === 401) {
        unauthorizedHandler?.()
        return new ApiError(
          result?.message ?? '登录已过期，请重新登录',
          result?.code ?? 'A0301',
          401
        )
      }
      // 其他 4xx / 5xx：优先用后端返回的 message / code，缺失时回退到通用文案和 HTTP_xxx
      return new ApiError(
        result?.message ?? '请求失败',
        result?.code ?? `HTTP_${response.status}`,
        response.status
      )
    }
    // 无 response：请求没到达服务端，通过 axios 错误码区分超时和网络故障
    if (error.code === AxiosError.ECONNABORTED || error.code === AxiosError.ETIMEDOUT) {
      // 超时（axios 超时控制触发）
      return new ApiError('请求超时，请稍后重试', 'TIMEOUT', 0)
    }
  }
  // 兜底：非 axios 错误，或 axios 错误但无响应且非超时（DNS 解析失败、连接被拒、断网等），
  // 统一归一为网络故障，保证调用方永远只会收到 ApiError
  return new ApiError('网络连接失败，请确认后端服务已启动', 'NETWORK_ERROR', 0)
}

/**
 * 发起请求并返回后端统一响应。
 * 所有接口都返回完整外壳（code / message / data 及同级分页字段，分页参数仅分页接口存在），
 * 由调用方自行决定取 data、message 还是分页信息。
 * HTTP 层失败由拦截器转成 ApiError，2xx 下的业务失败（结构异常 / code 非 00000）在本函数内抛出 ApiError。
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<Result<T>> {
  // 发起请求：非 2xx 会在此处抛错并中断函数，后续代码不会执行；
  // 能正常返回说明 HTTP 状态是 2xx
  const response = await http.request<Result<T>>({
    url: path,
    method: options.method ?? 'GET',
    data: options.body,
    withToken: options.withToken !== false
  })
  // 取出后端统一响应体
  const result = response.data
  // 结构校验：响应体缺失或 code 不是字符串，视为服务端确实异常
  if (!result || typeof result.code !== 'string') {
    throw new ApiError('服务端响应异常', 'INVALID_RESPONSE', response.status)
  }
  // 业务校验：HTTP 虽是 2xx，但业务上算失败（如参数校验不通过）
  if (result.code !== '00000') {
    throw new ApiError(result.message || '请求失败', result.code, response.status)
  }
  return result
}
