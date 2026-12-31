import { useState } from 'react'

export function useTickPop(done: boolean) {
  const [justTicked, setJustTicked] = useState(false)

  if (justTicked && !done) {
    setJustTicked(false)
  }

  return {
    popping: justTicked && done,
    toggled: () => setJustTicked(!done),
    reset: () => setJustTicked(false),
  }
}
