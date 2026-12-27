import { useEffect, useState } from 'react'

function untilNextTick(intervalMs: number, ticksFrom: number) {
  const intoInterval = (Date.now() - ticksFrom) % intervalMs

  return intoInterval < 0 ? -intoInterval : intervalMs - intoInterval
}

export function useNow(intervalMs: number, alignedTo?: number): number {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    const ticksFrom = alignedTo ?? Date.now()
    const refresh = () => setNow(Date.now())
    const refreshWhenVisible = () => document.visibilityState === 'visible' && refresh()
    let timer: ReturnType<typeof setTimeout>

    function scheduleTick() {
      timer = setTimeout(() => {
        refresh()
        scheduleTick()
      }, untilNextTick(intervalMs, ticksFrom))
    }

    scheduleTick()
    document.addEventListener('visibilitychange', refreshWhenVisible)

    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
    }
  }, [intervalMs, alignedTo])

  return now
}
