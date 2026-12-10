import Link from 'next/link'
import { ChevronRight } from 'lucide-react'

export function Breadcrumbs({ course, module, lesson }: { course: string; module: { num: number; title: string }; lesson?: string }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] text-muted">
      <Link href="/" className="hover:text-fg">{course}</Link>
      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint" />
      <Link href={`/module/${module.num}`} className={`max-w-[16rem] truncate hover:text-fg sm:max-w-none`} title={module.title}>Module {module.num}: {module.title}</Link>
      {lesson && (
        <>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-faint" />
          <span className="max-w-[14rem] truncate text-fg sm:max-w-md" aria-current="page" title={lesson}>{lesson}</span>
        </>
      )}
    </nav>
  )
}
