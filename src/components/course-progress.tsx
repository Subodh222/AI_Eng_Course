import { cn } from '@/lib/cn'

/** Presentational progress summary: completed lessons versus total. */
export function CourseProgress({ done, total, className }: { done: number; total: number; className?: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between text-xs">
        <span className="font-medium text-fg">Your progress</span>
        <span className="tabular-nums text-muted">{done} of {total} lessons · {pct}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label="Course progress">
        <div className={cn('h-full rounded-full bg-accent transition-[width] duration-500')} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
