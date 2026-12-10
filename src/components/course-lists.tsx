'use client'

import Link from 'next/link'
import { ArrowRight, CheckCircle2, ExternalLink, FileText, PlayCircle } from 'lucide-react'
import { useMemo } from 'react'
import { CourseProgress } from '@/components/course-progress'
import { buttonClass } from '@/components/ui/button'
import { useCompletedCount, useProgress } from '@/lib/progress-store'
import type { LessonKind } from '@/lib/types'

/** "Start learning" for new visitors, "Continue" once a lesson has been opened. */
export function ResumeButton({ lessons }: { lessons: [id: string, title: string][] }) {
  const { last } = useProgress()
  const titles = useMemo(() => new Map(lessons), [lessons])
  const target = last && titles.has(last) ? last : undefined
  const id = target ?? lessons[0][0]
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link href={`/learn/${id}`} className={buttonClass('primary', 'md')}>
        {target ? 'Continue where you left off' : 'Start learning'} <ArrowRight className="h-4 w-4" />
      </Link>
      {target && <span className="max-w-xs truncate text-sm text-muted">{titles.get(target)}</span>}
    </div>
  )
}

export function OverallProgress({ ids }: { ids: string[] }) {
  const done = useCompletedCount(ids)
  return <CourseProgress done={done} total={ids.length} />
}

export interface ModuleRowData { num: number; title: string; description: string; ids: string[] }

export function ModuleRows({ modules }: { modules: ModuleRowData[] }) {
  const { completed } = useProgress()
  return (
    <ol className="divide-y divide-line border-y border-line">
      {modules.map((m) => {
        const done = m.ids.reduce((n, id) => n + (completed.has(id) ? 1 : 0), 0)
        const complete = done === m.ids.length && done > 0
        return (
          <li key={m.num}>
            <Link href={`/module/${m.num}`} className="group grid grid-cols-[2.25rem_minmax(0,1fr)] gap-x-3 gap-y-1 py-4 transition-colors hover:bg-subtle sm:grid-cols-[2.75rem_minmax(0,1fr)_auto] sm:px-2">
              <span className="pt-0.5 text-right text-sm tabular-nums text-faint sm:text-base">{m.num}</span>
              <span className="min-w-0">
                <span className="block text-[15px] font-semibold leading-snug group-hover:text-accent-fg">{m.title}</span>
                {m.description && <span className="mt-1 line-clamp-2 block text-sm leading-relaxed text-muted">{m.description}</span>}
              </span>
              <span className="col-start-2 flex items-center gap-2 pt-1 text-xs tabular-nums text-muted sm:col-start-3 sm:row-start-1 sm:flex-col sm:items-end sm:gap-1 sm:pt-0.5">
                {complete && <CheckCircle2 className="h-4 w-4 text-accent" aria-label="Module completed" />}
                <span>{done > 0 ? `${done}/${m.ids.length}` : m.ids.length} {done > 0 ? 'done' : m.ids.length === 1 ? 'lesson' : 'lessons'}</span>
              </span>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}

export interface LessonRowData { id: string; title: string; number: string; kind: LessonKind }

export function LessonRows({ lessons }: { lessons: LessonRowData[] }) {
  const { completed } = useProgress()
  return (
    <ol className="divide-y divide-line border-y border-line">
      {lessons.map((l) => {
        const done = completed.has(l.id)
        const Icon = done ? CheckCircle2 : l.kind === 'video' ? PlayCircle : l.kind === 'external' ? ExternalLink : FileText
        return (
          <li key={l.id}>
            <Link href={`/learn/${l.id}`} prefetch={false} className="group flex items-start gap-3 px-1 py-3 transition-colors hover:bg-subtle sm:px-2">
              <span className="w-9 shrink-0 pt-0.5 text-right text-sm tabular-nums text-faint">{l.number}</span>
              <span className="min-w-0 flex-1 text-[15px] leading-snug group-hover:text-accent-fg">{l.title}</span>
              <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${done ? 'text-accent' : 'text-faint'}`} aria-label={done ? 'Completed' : undefined} />
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
