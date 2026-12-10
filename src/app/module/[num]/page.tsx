import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArrowUpRight } from 'lucide-react'
import { Breadcrumbs } from '@/components/breadcrumbs'
import { LessonRows } from '@/components/course-lists'
import { getCourse, getModule, getModules } from '@/lib/course'

type Props = { params: Promise<{ num: string }> }

export const generateStaticParams = () => getModules().map((m) => ({ num: String(m.num) }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = getModule(Number((await params).num))
  return m ? { title: `Module ${m.num}: ${m.title}`, description: m.description } : { title: 'Module not found' }
}

export default async function ModulePage({ params }: Props) {
  const m = getModule(Number((await params).num))
  if (!m) notFound()
  return (
    <div className="mx-auto max-w-3xl px-5 py-8 sm:px-8">
      <Breadcrumbs course={getCourse().title} module={m} />
      <p className="text-sm text-muted">Module {m.num}</p>
      <h1 className="mt-1.5 text-balance text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{m.title}</h1>
      {m.description && <p className="mt-4 font-read text-lg leading-relaxed text-muted">{m.description}</p>}
      {m.outcome && <p className="mt-2 font-read text-lg leading-relaxed text-muted">{m.outcome}</p>}

      <h2 className="mb-3 mt-10 text-lg font-semibold">{m.lessons.length === 1 ? 'Lesson' : `${m.lessons.length} lessons`}</h2>
      <LessonRows lessons={m.lessons.map((l) => ({ id: l.id, title: l.title, number: l.number, kind: l.kind }))} />

      {m.resources.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-lg font-semibold">Videos and more resources</h2>
          <ul className="space-y-2">
            {m.resources.map((r) => (
              <li key={r.url}>
                <a href={r.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[15px] text-accent-fg underline decoration-accent/30 underline-offset-4 hover:decoration-current">
                  {r.title} <span className="text-xs text-faint no-underline">({r.type})</span> <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
