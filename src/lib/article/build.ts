import { bundledLanguages, codeToHtml } from 'shiki'
import { extractArticle, type ExtractOptions, type TocItem } from './extract'

export interface Article { html: string; toc: TocItem[]; words: number }

const ALIAS: Record<string, string> = {
  py: 'python', python3: 'python', js: 'javascript', ts: 'typescript', sh: 'bash', shell: 'bash', zsh: 'bash',
  console: 'bash', yml: 'yaml', md: 'markdown', kt: 'kotlin', 'c++': 'cpp', 'c#': 'csharp', plaintext: 'text', txt: 'text',
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

async function highlight(code: string, rawLang: string) {
  const key = rawLang.toLowerCase()
  const lang = ALIAS[key] ?? key
  const use = lang !== 'text' && lang in bundledLanguages ? lang : 'text'
  let body: string
  try {
    body = await codeToHtml(code, { lang: use, themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false })
  } catch {
    body = `<pre class="shiki"><code>${esc(code)}</code></pre>`
  }
  const label = use === 'text' ? '' : use
  return (
    `<figure class="code-block">` +
    `<figcaption><span>${esc(label)}</span><button type="button" data-copy aria-label="Copy code">Copy</button></figcaption>` +
    `${body}</figure>`
  )
}

/** Extract + sanitize an article page and syntax-highlight its code blocks. */
export async function buildArticle(html: string, baseUrl: string, opts?: ExtractOptions): Promise<Article | null> {
  const ex = extractArticle(html, baseUrl, opts)
  if (!ex) return null
  const blocks = await Promise.all(ex.codes.map((c) => highlight(c.code, c.lang)))
  const out = ex.html.replace(/<div data-code="(\d+)"><\/div>/g, (_, i) => blocks[Number(i)] ?? '')
  return { html: out, toc: ex.toc, words: ex.words }
}
