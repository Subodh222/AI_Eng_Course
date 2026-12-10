'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CornerDownLeft, FileText, Folder, PlayCircle, Search, ExternalLink } from 'lucide-react'
import { cn } from '@/lib/cn'

interface Entry { type: 'lesson' | 'module'; id: string; title: string; module: number; moduleTitle: string; kind?: string; keywords: string }

const href = (e: Entry) => (e.type === 'module' ? `/module/${e.module}` : `/learn/${e.id}`)

function score(e: Entry, tokens: string[]): number {
  const title = e.title.toLowerCase()
  const mod = e.moduleTitle.toLowerCase()
  let total = 0
  for (const t of tokens) {
    let s = 0
    if (title.startsWith(t)) s = 8
    else if (new RegExp(`\\b${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(title)) s = 5
    else if (title.includes(t)) s = 3
    else if (mod.includes(t)) s = 1.5
    else if (e.keywords.includes(t)) s = 1
    else return 0 // every word must match somewhere
    total += s
  }
  if (tokens.length > 1 && title.includes(tokens.join(' '))) total += 6
  if (e.type === 'module') total += 0.5
  return total
}

export function CourseSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()
  const [entries, setEntries] = useState<Entry[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery(''); setActive(0)
    requestAnimationFrame(() => input.current?.focus())
    if (!entries && !failed) {
      fetch('/search-index.json').then((r) => r.json()).then((d) => setEntries(d.entries)).catch(() => setFailed(true))
    }
  }, [open, entries, failed])

  const results = useMemo(() => {
    if (!entries) return []
    const tokens = query.toLowerCase().split(/\s+/).filter(Boolean)
    if (!tokens.length) return entries.filter((e) => e.type === 'module')
    return entries
      .map((e) => ({ e, s: score(e, tokens) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 30)
      .map((x) => x.e)
  }, [entries, query])

  useEffect(() => { setActive(0) }, [query])
  useEffect(() => { list.current?.children[active]?.scrollIntoView({ block: 'nearest' }) }, [active])

  if (!open) return null

  const go = (e: Entry) => { onClose(); router.push(href(e)) }
  const onKey = (ev: React.KeyboardEvent) => {
    if (ev.key === 'Escape') { ev.preventDefault(); onClose() }
    else if (ev.key === 'ArrowDown') { ev.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)) }
    else if (ev.key === 'ArrowUp') { ev.preventDefault(); setActive((a) => Math.max(a - 1, 0)) }
    else if (ev.key === 'Enter' && results[active]) { ev.preventDefault(); go(results[active]) }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center px-3 pt-[10vh]" role="dialog" aria-modal="true" aria-label="Search the course" onKeyDown={onKey}>
      <div className="absolute inset-0 bg-black/45" onClick={onClose} aria-hidden />
      <div className="relative w-full max-w-xl overflow-hidden rounded-xl border border-line bg-bg shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search className="h-4 w-4 shrink-0 text-faint" />
          <input
            ref={input}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons and modules…"
            className="h-12 w-full bg-transparent text-[15px] outline-none placeholder:text-faint"
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `search-opt-${active}` : undefined}
            aria-label="Search"
          />
          <kbd className="rounded border border-line px-1.5 py-0.5 text-[11px] text-faint">Esc</kbd>
        </div>
        <ul id="search-results" ref={list} role="listbox" className="max-h-[52vh] overflow-y-auto p-1.5">
          {failed && <li className="px-3 py-6 text-center text-sm text-muted">Search is unavailable right now. Try reloading the page.</li>}
          {!failed && !entries && <li className="px-3 py-6 text-center text-sm text-muted">Loading…</li>}
          {entries && !results.length && <li className="px-3 py-6 text-center text-sm text-muted">No lessons match “{query}”. Try a shorter or different term.</li>}
          {results.map((e, i) => {
            const Icon = e.type === 'module' ? Folder : e.kind === 'video' ? PlayCircle : e.kind === 'external' ? ExternalLink : FileText
            return (
              <li key={`${e.type}-${e.id}`} id={`search-opt-${i}`} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseMove={() => setActive(i)}
                  onClick={() => go(e)}
                  className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left', i === active ? 'bg-accent/10' : '')}
                >
                  <Icon className={cn('h-4 w-4 shrink-0', i === active ? 'text-accent' : 'text-faint')} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{e.title}</span>
                    <span className="block truncate text-xs text-muted">{e.type === 'module' ? `Module ${e.module}` : `Module ${e.module} · ${e.moduleTitle}`}</span>
                  </span>
                  {i === active && <CornerDownLeft className="h-3.5 w-3.5 text-faint" />}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
