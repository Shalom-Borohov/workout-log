import { useEffect, useState } from 'react'
import { saveRestOpen, useRestOpen } from '../../data/restSettings'

const SOUND_NOTE_MS = 5000

export function useRestPeek() {
  const open = useRestOpen()
  const [soundNoteAt, setSoundNoteAt] = useState<number | null>(null)

  useEffect(() => {
    if (soundNoteAt === null) {
      return
    }
    const timer = setTimeout(() => setSoundNoteAt(null), SOUND_NOTE_MS)

    return () => clearTimeout(timer)
  }, [soundNoteAt])

  return {
    peeking: open,
    showSoundNote: soundNoteAt !== null,
    toggle: () => saveRestOpen(!open),
    announceSound: () => setSoundNoteAt(Date.now()),
  }
}
