import { formatTime, isoDate } from '../../domain/format'
import { DEFAULT_DURATION_MINUTES, MIN_DURATION_MINUTES } from '../../domain/pastTime'
import { HOUR_MS } from '../../domain/time'
import { summarize } from '../../domain/timeline'
import type { WorkoutRecord } from '../../domain/types'

export interface PastTime {
  date: string
  time: string
  duration: string
}

const pastTimeAt = (startedAt: number, minutes: number): PastTime => ({
  date: isoDate(startedAt),
  time: formatTime(startedAt),
  duration: String(minutes),
})

export const defaultPastTime = (now: number) => pastTimeAt(now - HOUR_MS, DEFAULT_DURATION_MINUTES)

export const pastTimeOf = (record: WorkoutRecord) => pastTimeAt(record.startedAt, Math.max(summarize(record).minutes, MIN_DURATION_MINUTES))

const CLOCK_TIME = /\d{2}:\d{2}/

export function clockTime(value: string | string[] | null | undefined): string | null {
  const match = typeof value === 'string' ? CLOCK_TIME.exec(value) : null

  return match && match[0]
}

export function readPastTime({ date, time, duration }: PastTime) {
  return { startedAt: new Date(`${date}T${time}`).getTime(), minutes: Number(duration) }
}
