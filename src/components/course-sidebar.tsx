'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { cn } from '@/lib/cn'
import { useProgress } from '@/lib/progress-store'
import type { NavModule } from '@/lib/types'
import { CourseProgress } from '@/components/course-progress'
import { ModuleAccordion } from '@/components/module-accordion'

interface Props { nav: NavModule[]; open: boolean; onClose: () => void }

export function CourseSidebar({ nav, open, onClose }: Props) {
  const pathname = usePathname()
  const { completed } = useProgress()

  const { moduleOf, ids } = useMemo(() => {
    const moduleOf = new Map<string, number>()
    const ids: string[] = []
    for (const m of nav) for (const l of m.lessons) { moduleOf.set(l.id, m.num); ids.push(l.id) }
    return { moduleOf, ids }
  }, [nav])

  const activeId = pathname.startsWith('/learn/') ? decodeURIComponent(pathname.slice('/learn/'.length).split('/')[0]) : undefined
  const modMatch = pathname.match(/^\/module\/(\d+)/)
  const activeModule = activeId ? moduleOf.get(activeId) : modMatch ? Number(modMatch[1]) : undefined

  // The module containing the current lesson is open from the first render (also on the server).
  const [openSet, setOpenSet] = useState<Set<number>>(() => new Set(activeModule !== undefined ? [activeModule] : []))
  useEffect(() => {
    if (activeModule !== undefined) setOpenSet((s) => (s.has(activeModule) ? s : new Set(s).add(activeModule)))
  }, [activeModule])

  // Keep the current lesson visible inside the independently scrolling sidebar.
  useEffect(() => {
    if (!activeId) return
    const t = setTimeout(() => document.getElementById(`nav-${activeId}`)?.scrollIntoView({ block: 'nearest' }), 220)
    return () => clearTimeout(t)
  }, [activeId, open])

  const toggle = (num: number) => setOpenSet((s) => { const n = new Set(s); n.has(num) ? n.delete(num) : n.add(num); return n })
  const doneCount = useMemo(() => ids.reduce((n, id) => n + (completed.has(id) ? 1 : 0), 0), [ids, completed])
  const allOpen = openSet.size === nav.length

  return (
    <>
      <div className={cn('fixed inset-0 top-14 z-30 bg-black/40 transition-opacity lg:hidden', open ? 'opacity-100' : 'pointer-events-none opacity-0')} onClick={onClose} aria-hidden />
      <aside
        className={cn(
          'fixed bottom-0 left-0 top-14 z-40 flex w-[19rem] max-w-[88vw] flex-col border-r border-line bg-subtle transition-transform duration-200 ease-out motion-reduce:transition-none lg:w-72 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Course navigation"
      >
        <div className="border-b border-line px-4 py-3.5">
          <CourseProgress done={doneCount} total={ids.length} />
        </div>
        <div className="flex items-center justify-between px-4 pb-1 pt-3 text-xs text-faint">
          <span>{nav.length} modules</span>
          <button type="button" className="rounded px-1 py-0.5 hover:text-fg" onClick={() => setOpenSet(allOpen ? new Set(activeModule !== undefined ? [activeModule] : []) : new Set(nav.map((m) => m.num)))}>
            {allOpen ? 'Collapse all' : 'Expand all'}
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto overscroll-contain pb-6" aria-label="Modules and lessons">
          {nav.map((m) => (
            <ModuleAccordion key={m.num} module={m} open={openSet.has(m.num)} onToggle={() => toggle(m.num)} activeId={activeId} completed={completed} />
          ))}
        </nav>
      </aside>
    </>
  )
}
