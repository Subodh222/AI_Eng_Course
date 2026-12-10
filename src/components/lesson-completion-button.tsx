'use client'

import { Check, Circle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toggleCompleted, useProgress } from '@/lib/progress-store'

export function LessonCompletionButton({ id, size = 'md' }: { id: string; size?: 'sm' | 'md' }) {
  const { completed } = useProgress()
  const done = completed.has(id)
  return (
    <Button variant={done ? 'secondary' : 'primary'} size={size} onClick={() => toggleCompleted(id)} aria-pressed={done}>
      {done ? <Check className="h-4 w-4 text-accent" /> : <Circle className="h-4 w-4" />}
      {done ? 'Completed' : 'Mark as completed'}
    </Button>
  )
}
