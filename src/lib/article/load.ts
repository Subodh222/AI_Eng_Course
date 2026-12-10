import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import { getLessonByUrl, lessonHref } from '../course'
import { buildArticle, type Article } from './build'

export type FailureReason = 'disabled' | 'robots' | 'http' | 'network' | 'empty'

export class ArticleError extends Error {
  constructor(public reason: FailureReason, message: string) {
    super(message)
    this.name = 'ArticleError'
  }
}

const UA = 'AIEngineeringCourseReader/1.0 (+https://github.com/amitshekhariitbhu/ai-engineering-course)'
const TIMEOUT_MS = 12_000
const MAX_BYTES = 4_000_000
const REVALIDATE = Number(process.env.ARTICLE_REVALIDATE_SECONDS) || 86_400

/** Minimal robots.txt evaluation for `User-agent: *` and our own UA (longest match wins). */
const robotsCache = new Map<string, { at: number; rules: { allow: boolean; path: string }[] }>()
async function robotsAllows(url: URL): Promise<boolean> {
  const hit = robotsCache.get(url.origin)
  let entry = hit && Date.now() - hit.at < 3_600_000 ? hit : undefined
  if (!entry) {
    const rules: { allow: boolean; path: string }[] = []
    try {
      const res = await fetch(`${url.origin}/robots.txt`, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(6000), cache: 'no-store' })
      if (res.ok) {
        let applies = false
        let groupStart = true
        for (const line of (await res.text()).split(/\r?\n/)) {
          const [k, ...rest] = line.replace(/#.*/, '').split(':')
          const key = k.trim().toLowerCase()
          const val = rest.join(':').trim()
          if (key === 'user-agent') {
            const ua = val.toLowerCase()
            const match = ua === '*' || UA.toLowerCase().includes(ua)
            applies = groupStart ? match : applies || match
            groupStart = false
          } else if (key === 'allow' || key === 'disallow') {
            groupStart = true
            if (applies && val) rules.push({ allow: key === 'allow', path: val })
          }
        }
      }
    } catch { /* unreachable robots.txt = no restrictions known */ }
    entry = { at: Date.now(), rules }
    robotsCache.set(url.origin, entry)
  }
  const target = url.pathname + url.search
  let best: { allow: boolean; path: string } | undefined
  for (const r of entry.rules) {
    if (target.startsWith(r.path.replace(/\*$/, '')) && (!best || r.path.length > best.path.length)) best = r
  }
  return best ? best.allow : true
}

async function fetchArticle(url: string): Promise<Article> {
  if (process.env.ARTICLE_EMBED === 'false') throw new ArticleError('disabled', 'Inline articles are turned off.')
  const target = new URL(url)
  if (!(await robotsAllows(target))) throw new ArticleError('robots', 'The publisher’s robots.txt does not allow automated fetching.')

  let res: Response
  try {
    res = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml' }, signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'follow', cache: 'no-store' })
  } catch (e) {
    throw new ArticleError('network', `Could not reach ${target.host}: ${(e as Error).message}`)
  }
  if (!res.ok) throw new ArticleError('http', `The publisher responded with HTTP ${res.status}.`)
  const type = res.headers.get('content-type') ?? ''
  if (!type.includes('html')) throw new ArticleError('http', `Unexpected content type: ${type || 'unknown'}.`)
  const html = await res.text()
  if (html.length > MAX_BYTES) throw new ArticleError('empty', 'The page is too large to render inline.')

  const article = await buildArticle(html, res.url || url, {
    mapLink: (abs) => {
      const lesson = getLessonByUrl(abs)
      if (!lesson) return null
      const hash = new URL(abs).hash
      return lessonHref(lesson.id) + hash
    },
  })
  if (!article) throw new ArticleError('empty', 'No readable article content was found on the page.')
  return article
}

// Successful results are cached on the server; thrown errors are never cached, so a retry always refetches.
const cached = unstable_cache(fetchArticle, ['article-v1'], { revalidate: REVALIDATE, tags: ['articles'] })

/** De-duplicated per request so the body and the table of contents share a single fetch. */
export const loadArticle = cache(async (url: string): Promise<{ article: Article } | { error: ArticleError }> => {
  try {
    return { article: await cached(url) }
  } catch (e) {
    if (e instanceof ArticleError || (e as { reason?: FailureReason }).reason) {
      const err = e as ArticleError
      return { error: new ArticleError(err.reason, err.message) }
    }
    return { error: new ArticleError('network', (e as Error).message || 'Unknown error') }
  }
})
