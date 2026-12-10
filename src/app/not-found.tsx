import Link from 'next/link'
import { buttonClass } from '@/components/ui/button'

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold">We couldn’t find that lesson</h1>
      <p className="mt-3 text-muted">The link may be outdated, or the lesson was renamed in the course repository. Search for it or pick a module from the sidebar.</p>
      <Link href="/" className={buttonClass('primary', 'md', 'mt-6')}>Back to the course</Link>
    </div>
  )
}
