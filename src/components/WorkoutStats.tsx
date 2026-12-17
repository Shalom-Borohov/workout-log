import { LIST_SEPARATOR } from '../domain/format'
import { type Change, changeTally } from '../domain/progress'
import { ChangeBadge } from './ChangeBadge'
import './WorkoutStats.css'

export function WorkoutStats({ line, changes }: { line: string; changes: Change[] }) {
  const tally = changeTally(changes)

  return (
    <>
      <span className="workout-stats-line">{line}</span>
      {tally.length > 0 && LIST_SEPARATOR}
      {tally.map(({ kind, count }) => (
        <ChangeBadge key={kind} kind={kind} label={String(count)} />
      ))}
    </>
  )
}
