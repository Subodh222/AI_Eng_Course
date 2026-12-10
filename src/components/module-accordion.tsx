'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { CheckCircle2, ChevronRight, ExternalLink, FileText, Folder, FolderOpen, PlayCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import type { NavLesson, NavModule } from '@/lib/types'

const lessonIcon = (l: NavLesson) => (l.kind === 'video' ? PlayCircle : l.kind === 'external' ? ExternalLink : FileText)

interface Props {
  module: NavModule
  open: boolean
  onToggle: () => void
  activeId?: string
  completed: Set<string>
}

export function ModuleAccordion({ module: m, open, onToggle, activeId, completed }: Props) {
  const done = m.lessons.reduce((n, l) => n + (completed.has(l.id) ? 1 : 0), 0)
  const pct = m.lessons.length ? (done / m.lessons.length) * 100 : 0
  const Icon = open ? FolderOpen : Folder
  const panelId = `module-panel-${m.num}`
  const hasActive = m.lessons.some((l) => l.id === activeId)

  // Lessons are mounted the first time a module opens (keeps the DOM small: ~20 items instead of 349),
  // then the height animates from 0fr to 1fr on the following frames.
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(open)
  useEffect(() => {
    if (!open) { setShown(false); return }
    setMounted(true)
    let r2 = 0
    const r1 = requestAnimationFrame(() => { r2 = requestAnimationFrame(() => setShown(true)) })
    return () => { cancelAnimationFrame(r1); cancelAnimationFrame(r2) }
  }, [open])

  return (
    <div className="px-2">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className={cn('group flex w-full items-start gap-2.5 rounded-lg px-2 py-2 text-left transition-colors hover:bg-fg/5', hasActive && 'text-fg')}
      >
        <Icon className={cn('mt-[3px] h-4 w-4 shrink-0', hasActive ? 'text-accent' : 'text-faint group-hover:text-muted')} />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-medium leading-snug">
            <span className="mr-1.5 tabular-nums text-faint">{m.num}</span>
            {m.title}
          </span>
          {done > 0 && (
            <span className="mt-1.5 flex items-center gap-2">
              <span className="h-[3px] flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${pct}%` }} /></span>
              <span className="text-[11px] tabular-nums text-faint">{done}/{m.lessons.length}</span>
            </span>
          )}
        </span>
        <ChevronRight className={cn('mt-[3px] h-4 w-4 shrink-0 text-faint transition-transform duration-200', open && 'rotate-90')} />
      </button>

      {/* grid-rows 0fr → 1fr animates height without measuring content */}
      <div id={panelId} className={cn('grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none', shown ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
        <div className="overflow-hidden" inert={!open}>
          {mounted && <ul className="mb-1 ml-[1.15rem] mt-0.5 border-l border-line py-0.5">
            {m.lessons.map((l) => {
              const active = l.id === activeId
              const isDone = completed.has(l.id)
              const LIcon = isDone ? CheckCircle2 : lessonIcon(l)
              return (
                <li key={l.id}>
                  <Link
                    href={`/learn/${l.id}`}
                    id={`nav-${l.id}`}
                    prefetch={false}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      '-ml-px flex items-start gap-2 border-l py-1.5 pl-3 pr-2 text-[13px] leading-snug transition-colors',
                      active ? 'border-accent bg-accent/10 font-medium text-accent-fg' : 'border-transparent text-muted hover:border-faint hover:text-fg',
                    )}
                  >
                    <LIcon className={cn('mt-[2px] h-3.5 w-3.5 shrink-0', isDone ? 'text-accent' : 'opacity-70')} />
                    <span className="min-w-0">{l.title}</span>
                  </Link>
                </li>
              )
            })}
          </ul>}
        </div>
      </div>
    </div>
  )
}
