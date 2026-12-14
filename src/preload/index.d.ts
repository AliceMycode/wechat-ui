declare global {
  interface Window {
    api: {
      minimize(): Promise<void>
      toggleMaximize(): Promise<boolean>
      close(): Promise<void>
      setNativeTheme(mode: 'system' | 'light' | 'dark'): Promise<boolean>
      getDeviceId(): Promise<string>
      platform: string
    }
  }
}

export {}
