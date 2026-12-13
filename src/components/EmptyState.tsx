import { NO_CAPTURE_CLASS } from '../usage/usageTracking'

const EMPTY_STATE_CLASS = 'empty-state'

type EmptyStateProps = { title: string; body: string; showsTypedText?: boolean }

export function EmptyState({ title, body, showsTypedText = false }: EmptyStateProps) {
  return (
    <div className={showsTypedText ? `${EMPTY_STATE_CLASS} ${NO_CAPTURE_CLASS}` : EMPTY_STATE_CLASS}>
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  )
}
