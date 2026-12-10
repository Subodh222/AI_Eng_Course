'use client'

import { useEffect } from 'react'
import { setLastVisited } from '@/lib/progress-store'

/** Remembers the last visited lesson (used by "Continue where you left off"). */
export function LessonTracker({ id }: { id: string }) {
  useEffect(() => { setLastVisited(id) }, [id])
  return null
}
