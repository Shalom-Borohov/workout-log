import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { EXERCISES_PATH } from '../../navigation/paths'

export function useFoldOnTabLeave() {
  const { pathname } = useLocation()
  const inExercisesTab = pathname.startsWith(EXERCISES_PATH)
  const [expanded, setExpanded] = useState(false)
  const [wasInExercisesTab, setWasInExercisesTab] = useState(inExercisesTab)

  if (wasInExercisesTab !== inExercisesTab) {
    setWasInExercisesTab(inExercisesTab)
    if (!inExercisesTab) {
      setExpanded(false)
    }
  }

  return { expanded, expand: () => setExpanded(true) }
}
