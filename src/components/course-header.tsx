'use client'

import Link from 'next/link'
import { Github, Menu, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ThemeToggle } from '@/components/theme-toggle'

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
      <path d="M4 6h16" /><path d="M4 12h11" /><path d="M4 18h6" />
    </svg>
  )
}

export function CourseHeader({ title, repoUrl, onMenu, onSearch }: { title: string; repoUrl: string; onMenu: () => void; onSearch: () => void }) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 flex h-14 items-center gap-2 border-b border-line bg-bg/85 px-3 backdrop-blur sm:px-4">
      <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMenu} aria-label="Open course navigation">
        <Menu className="h-5 w-5" />
      </Button>
      <Link href="/" className="flex items-center gap-2.5 rounded-md px-1 py-1 font-semibold tracking-tight">
        <span className="grid h-7 w-7 place-items-center rounded-md bg-accent text-white dark:text-black"><Logo className="h-4 w-4" /></span>
        <span className="hidden text-[15px] sm:inline">{title}</span>
      </Link>
      <div className="ml-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={onSearch}
          className="flex h-9 items-center gap-2 rounded-lg border border-line bg-subtle px-2.5 text-sm text-muted transition-colors hover:text-fg sm:w-64 sm:px-3"
          aria-label="Search lessons"
        >
          <Search className="h-4 w-4" />
          <span className="hidden flex-1 text-left sm:inline">Search lessons…</span>
          <kbd className="hidden rounded border border-line bg-bg px-1.5 py-0.5 font-sans text-[11px] text-faint sm:inline">Ctrl K</kbd>
        </button>
        <a href={repoUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors hover:bg-fg/5 hover:text-fg" aria-label="Course repository on GitHub" title="Course repository">
          <Github className="h-[18px] w-[18px]" />
        </a>
        <ThemeToggle />
      </div>
    </header>
  )
}
