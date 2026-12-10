import Link from 'next/link'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { lessonHref } from '@/lib/course'
import type { Lesson } from '@/lib/types'

function Card({ lesson, dir, crossModule }: { lesson: Lesson; dir: 'prev' | 'next'; crossModule: boolean }) {
  const Arrow = dir === 'prev' ? ArrowLeft : ArrowRight
  return (
    <Link
      href={lessonHref(lesson.id)}
      prefetch={false}
      className={`group flex flex-col gap-1 rounded-xl border border-line p-4 transition-colors hover:border-faint hover:bg-subtle ${dir === 'next' ? 'items-end text-right sm:col-start-2' : ''}`}
    >
      <span className="flex items-center gap-1.5 text-xs text-muted">
        {dir === 'prev' && <Arrow className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5" />}
        {dir === 'prev' ? 'Previous lesson' : 'Next lesson'}
        {crossModule && <span className="text-faint">· Module {lesson.module}</span>}
        {dir === 'next' && <Arrow className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />}
      </span>
      <span className="text-[15px] font-medium leading-snug text-fg">{lesson.title}</span>
    </Link>
  )
}

export function LessonNavigation({ current, prev, next }: { current: Lesson; prev?: Lesson; next?: Lesson }) {
  return (
    <nav aria-label="Lesson navigation" className="mt-12 grid gap-3 sm:grid-cols-2">
      {prev && <Card lesson={prev} dir="prev" crossModule={prev.module !== current.module} />}
      {next && <Card lesson={next} dir="next" crossModule={next.module !== current.module} />}
    </nav>
  )
}
