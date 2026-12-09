import { useEffect, useState } from 'react'
import { useRestOpen } from '../../data/restSettings'

const REST_PEEK_MS = 5000

export function useRestPeek(startCount: number) {
  const keepOpen = useRestOpen()
  const [peekedAt, setPeekedAt] = useState<number | null>(null)
  const [hiddenForStart, setHiddenForStart] = useState<number | null>(null)

  useEffect(() => {
    if (peekedAt === null) {
      return
    }
    const timer = setTimeout(() => setPeekedAt(null), REST_PEEK_MS)

    return () => clearTimeout(timer)
  }, [peekedAt])

  const keep = () => setPeekedAt(Date.now())

  if (keepOpen) {
    return {
      peeking: hiddenForStart !== startCount,
      showSoundNote: peekedAt !== null,
      toggle: () => setHiddenForStart((hidden) => (hidden === startCount ? null : startCount)),
      keep: () => {},
      announceSound: keep,
    }
  }

  return {
    peeking: peekedAt !== null,
    showSoundNote: true,
    toggle: () => setPeekedAt((current) => (current === null ? Date.now() : null)),
    keep,
    announceSound: keep,
  }
}
