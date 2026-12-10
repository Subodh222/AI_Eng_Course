import 'katex/dist/katex.min.css'
import { ArrowUpRight, Github, PlayCircle } from 'lucide-react'
import { Suspense } from 'react'
import { loadArticle } from '@/lib/article/load'
import { youtubeId } from '@/lib/course'
import type { Lesson } from '@/lib/types'
import { buttonClass } from '@/components/ui/button'
import { Toc } from '@/components/toc'

const host = (url: string) => new URL(url).hostname.replace(/^www\./, '')

function Skeleton() {
  return (
    <div className="space-y-4 py-2" aria-busy="true" aria-label="Loading lesson">
      {[92, 100, 84, 96, 60].map((w, i) => <div key={i} className="h-4 animate-pulse rounded bg-line" style={{ width: `${w}%` }} />)}
      <div className="h-40 animate-pulse rounded-xl bg-line/70" />
      {[98, 88, 70].map((w, i) => <div key={i} className="h-4 animate-pulse rounded bg-line" style={{ width: `${w}%` }} />)}
    </div>
  )
}

function OriginalLink({ lesson, label }: { lesson: Lesson; label?: string }) {
  return (
    <a href={lesson.url} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'md')}>
      {label ?? `Read on ${host(lesson.url)}`} <ArrowUpRight className="h-4 w-4" />
    </a>
  )
}

function Videos({ lesson }: { lesson: Lesson }) {
  if (!lesson.videos?.length) return null
  return (
    <section className="mt-10 rounded-xl border border-line p-4">
      <h2 className="mb-2 text-sm font-semibold">Video version</h2>
      <ul className="space-y-1.5">
        {lesson.videos.map((v) => (
          <li key={v.url}>
            <a href={v.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm text-accent-fg underline decoration-accent/30 underline-offset-4 hover:decoration-current">
              <PlayCircle className="h-4 w-4" /> {v.title}
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}

const REASONS: Record<string, string> = {
  disabled: 'Inline reading is turned off for this site, so this lesson is read on the original site.',
  robots: 'The publisher’s site asks automated tools not to fetch its pages, so this lesson is read on the original site.',
  http: 'The original site did not return the article just now.',
  network: 'The original site could not be reached just now.',
  empty: 'The article could not be read from the original page.',
}

/** Shown when the article cannot be embedded. Uses only the course repository's own summary — nothing is invented. */
function Fallback({ lesson, reason, detail }: { lesson: Lesson; reason: string; detail?: string }) {
  const retryable = reason === 'http' || reason === 'network' || reason === 'empty'
  return (
    <div>
      <div className="rounded-xl border border-line bg-subtle p-5">
        <p className="text-[15px] font-medium">{REASONS[reason] ?? REASONS.network}</p>
        {detail && retryable && <p className="mt-1 text-sm text-muted">{detail}</p>}
        <div className="mt-4 flex flex-wrap gap-2">
          <OriginalLink lesson={lesson} />
          {retryable && <a href={`/learn/${lesson.id}`} className={buttonClass('ghost', 'md')}>Try again</a>}
        </div>
      </div>
      {(lesson.summary || lesson.outline) && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">About this lesson</h2>
          {lesson.summary && <p className="mt-2 font-read text-[1.0625rem] leading-relaxed text-muted">{lesson.summary}</p>}
          {lesson.outline && (
            <>
              <h3 className="mt-5 text-sm font-semibold">What it covers</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] text-muted marker:text-faint">
                {lesson.outline.map((o) => <li key={o}>{o}</li>)}
              </ul>
            </>
          )}
        </section>
      )}
      <Videos lesson={lesson} />
    </div>
  )
}

async function ArticleBody({ lesson }: { lesson: Lesson }) {
  const res = await loadArticle(lesson.url)
  if ('error' in res) return <Fallback lesson={lesson} reason={res.error.reason} detail={res.error.message} />
  const { article } = res
  const minutes = Math.max(1, Math.round(article.words / 220))
  return (
    <>
      <p className="mb-7 text-sm text-muted">{minutes} min read · from {host(lesson.url)}</p>
      <div className="prose-course" dangerouslySetInnerHTML={{ __html: article.html }} />
      <Videos lesson={lesson} />
      <aside className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-subtle px-4 py-3 text-sm text-muted">
        <span>This lesson is published by Outcome School on {host(lesson.url)}.</span>
        <a href={lesson.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-accent-fg hover:underline">
          View the original <ArrowUpRight className="h-3.5 w-3.5" />
        </a>
      </aside>
    </>
  )
}

/** Table of contents for the right rail; shares the (request-deduplicated) article load with the body. */
export async function LessonToc({ lesson }: { lesson: Lesson }) {
  if (lesson.kind !== 'article') return null
  const res = await loadArticle(lesson.url)
  if ('error' in res || res.article.toc.length < 2) return null
  return <Toc items={res.article.toc} />
}

export function LessonContent({ lesson }: { lesson: Lesson }) {
  if (lesson.kind === 'video') {
    const id = youtubeId(lesson.url)
    return (
      <div>
        {id && (
          <div className="aspect-video overflow-hidden rounded-xl border border-line bg-black">
            <iframe className="h-full w-full" src={`https://www.youtube-nocookie.com/embed/${id}`} title={lesson.title} loading="lazy" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          </div>
        )}
        <div className="mt-4"><OriginalLink lesson={lesson} label="Watch on YouTube" /></div>
      </div>
    )
  }
  if (lesson.kind === 'external') {
    return (
      <div className="rounded-xl border border-line bg-subtle p-6">
        <Github className="mb-3 h-6 w-6 text-muted" />
        <p className="text-[15px] text-muted">This part of the course lives in its own repository, so it opens on {host(lesson.url)}.</p>
        <div className="mt-4"><OriginalLink lesson={lesson} label="Open the repository" /></div>
      </div>
    )
  }
  return (
    <Suspense fallback={<Skeleton />}>
      <ArticleBody lesson={lesson} />
    </Suspense>
  )
}
