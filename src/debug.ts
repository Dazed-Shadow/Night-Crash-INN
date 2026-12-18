type DebugFn = (...a: any[]) => any

declare global {
  interface Window {
    __RACE_DEBUG__?: Record<string, DebugFn>
  }
}

export function registerDebug(name: string, fn: DebugFn): void {
  const table = (window.__RACE_DEBUG__ ??= {})
  table[name] = fn
}
