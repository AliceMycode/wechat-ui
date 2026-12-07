declare global {
  interface Window {
    api: {
      minimize(): Promise<void>
      toggleMaximize(): Promise<boolean>
      close(): Promise<void>
      platform: string
    }
  }
}

export {}
