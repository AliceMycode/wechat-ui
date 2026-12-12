declare global {
  interface Window {
    api: {
      minimize(): Promise<void>
      toggleMaximize(): Promise<boolean>
      close(): Promise<void>
      getDeviceId(): Promise<string>
      platform: string
    }
  }
}

export {}
