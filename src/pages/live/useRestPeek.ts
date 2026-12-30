import { useEffect, useState } from 'react'
import { saveRestOpen, useRestOpen } from '../../data/restSettings'
import { IS_IPHONE_APP, useRestAlarmOff } from '../../rest/restAlarm'
import { LIVE_COPY } from './copy'

const SOUND_NOTE_MS = 5000

export function useRestPeek() {
  const open = useRestOpen()
  const alarmOff = useRestAlarmOff()
  const [soundNoteAt, setSoundNoteAt] = useState<number | null>(null)

  useEffect(() => {
    if (soundNoteAt === null) {
      return
    }
    const timer = setTimeout(() => setSoundNoteAt(null), SOUND_NOTE_MS)

    return () => clearTimeout(timer)
  }, [soundNoteAt])

  const webNote = soundNoteAt === null ? null : LIVE_COPY.restSoundNeedsScreen
  const iphoneNote = alarmOff ? LIVE_COPY.restAlarmOff : null

  return {
    peeking: open,
    soundNote: IS_IPHONE_APP ? iphoneNote : webNote,
    toggle: () => saveRestOpen(!open),
    announceSound: () => setSoundNoteAt(Date.now()),
  }
}
