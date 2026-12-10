'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import type { NavModule } from '@/lib/types'
import { CourseHeader } from '@/components/course-header'
import { CourseSearch } from '@/components/course-search'
import { CourseSidebar } from '@/components/course-sidebar'
import { ReadingProgress } from '@/components/reading-progress'

interface Props { nav: NavModule[]; title: string; repoUrl: string; children: ReactNode }

export function AppShell({ nav, title, repoUrl, children }: Props) {
  const pathname = usePathname()
  const [drawer, setDrawer] = useState(false)
  const [search, setSearch] = useState(false)

  // Close the mobile drawer after navigating.
  useEffect(() => { setDrawer(false) }, [pathname])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(input|textarea|select)$/i.test((e.target as HTMLElement)?.tagName ?? '') || (e.target as HTMLElement)?.isContentEditable
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearch((s) => !s) }
      else if (e.key === '/' && !typing) { e.preventDefault(); setSearch(true) }
      else if (e.key === 'Escape') setDrawer(false)
    }
    // Copy buttons inside rendered articles use one delegated listener.
    const onClick = async (e: MouseEvent) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-copy]')
      if (!btn) return
      const code = btn.closest('figure')?.querySelector('pre')?.innerText ?? ''
      try { await navigator.clipboard.writeText(code); btn.textContent = 'Copied' } catch { btn.textContent = 'Press Ctrl+C' }
      setTimeout(() => { btn.textContent = 'Copy' }, 1600)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('click', onClick)
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick) }
  }, [])

  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [drawer])

  return (
    <>
      <a href="#content" className="sr-only z-[80] rounded bg-bg px-3 py-2 focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <ReadingProgress />
      <CourseHeader title={title} repoUrl={repoUrl} onMenu={() => setDrawer((d) => !d)} onSearch={() => setSearch(true)} />
      <CourseSidebar nav={nav} open={drawer} onClose={() => setDrawer(false)} />
      <main id="content" className="min-h-screen pt-14 lg:pl-72">{children}</main>
      <CourseSearch open={search} onClose={() => setSearch(false)} />
    </>
  )
}
