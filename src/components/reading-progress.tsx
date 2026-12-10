'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

/** Thin bar at the top of the viewport showing how far through the lesson the reader is. */
export function ReadingProgress() {
  const pathname = usePathname()
  const bar = useRef<HTMLDivElement>(null)
  const active = pathname.startsWith('/learn/')

  useEffect(() => {
    if (!active) return
    let raf = 0
    const update = () => {
      raf = 0
      const el = document.documentElement
      const max = el.scrollHeight - el.clientHeight
      const p = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 0
      if (bar.current) bar.current.style.transform = `scaleX(${p})`
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf) }
  }, [active, pathname])

  if (!active) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5" aria-hidden>
      <div ref={bar} className="h-full origin-left bg-accent" style={{ transform: 'scaleX(0)' }} />
    </div>
  )
}
