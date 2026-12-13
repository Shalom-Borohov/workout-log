export {}

declare global {
  const __APP_VERSION__: string
  const __BUILD_TIME__: string

  interface ImportMetaEnv {
    readonly VITE_POSTHOG_TOKEN?: string
  }
}
