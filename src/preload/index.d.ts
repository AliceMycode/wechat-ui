export interface HttpRequestOptions {
  path: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  headers?: Record<string, string>
  body?: unknown
}

export interface HttpResponsePayload {
  status: number
  body: unknown
}

declare global {
  interface Window {
    api: {
      request(options: HttpRequestOptions): Promise<HttpResponsePayload>
      minimize(): Promise<void>
      toggleMaximize(): Promise<boolean>
      close(): Promise<void>
      platform: string
    }
  }
}

export {}
