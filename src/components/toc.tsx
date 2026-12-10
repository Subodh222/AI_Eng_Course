'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'

export function Toc({ items }: { items: { id: string; text: string; level: 2 | 3 }[] }) {
  const [active, setActive] = useState(items[0]?.id)

  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e)
    if (!els.length) return
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setActive(visible[0].target.id)
      },
      { rootMargin: '-72px 0px -70% 0px' },
    )
    els.forEach((e) => io.observe(e))
    return () => io.disconnect()
  }, [items])

  return (
    <nav aria-label="On this page" className="max-h-[calc(100vh-7rem)] overflow-y-auto pr-1 text-[13px]">
      <p className="mb-2.5 font-semibold">On this page</p>
      <ul className="space-y-1.5 border-l border-line">
        {items.map((i) => (
          <li key={i.id}>
            <a
              href={`#${i.id}`}
              className={cn('-ml-px block border-l py-0.5 leading-snug transition-colors', i.level === 3 ? 'pl-6' : 'pl-3', active === i.id ? 'border-accent font-medium text-accent-fg' : 'border-transparent text-muted hover:text-fg')}
            >
              {i.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
