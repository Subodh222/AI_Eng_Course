import * as cheerio from 'cheerio'
import sanitizeHtml from 'sanitize-html'

export interface TocItem { id: string; text: string; level: 2 | 3 }
export interface CodeBlock { lang: string; code: string }
export interface Extracted {
  /** Sanitized HTML; code blocks are replaced by `<div data-code="N"></div>` placeholders. */
  html: string
  codes: CodeBlock[]
  toc: TocItem[]
  words: number
}
export interface ExtractOptions {
  /** Map an absolute URL to an in-app path (or null to treat it as an external link). */
  mapLink?: (absoluteUrl: string) => string | null
}

const slugify = (s: string) =>
  s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 64) || 'section'

const MATHML = [
  'math', 'semantics', 'mrow', 'mi', 'mo', 'mn', 'ms', 'mtext', 'msup', 'msub', 'msubsup', 'mfrac', 'msqrt',
  'mroot', 'munder', 'mover', 'munderover', 'mtable', 'mtr', 'mtd', 'mspace', 'mstyle', 'mpadded', 'mphantom',
  'menclose', 'annotation',
]

// Class names that KaTeX emits (kept so server-rendered math displays correctly).
// Every other class from the source page is dropped so it cannot collide with this app's styles.
const KATEX_CLASS =
  /^(katex.*|base|strut|mord|mbin|mrel|mopen|mclose|mpunct|minner|mop|mop-.*|mathnormal|mathit|mathbf|mathrm|mathbb|mathcal|mathfrak|mathsf|mathtt|mathscr|mathdefault|textbf|textit|textrm|mainrm|boldsymbol|amsrm|vlist.*|pstrut|sizing|reset-size\d+|size\d+|mtight|msupsub|mfrac|frac-line|sqrt|svg-align|nulldelimiter|mspace|delimsizing.*|delimcenter|mtable|col-align-.*|arraycolsep|arraystretch|op-symbol.*|op-limits|large-op|small-op|accent.*|overline.*|underline.*|stretchy|hide-tail|brace-.*|x-arrow.*|cancel.*|fbox|boxpad|text|nobreak|allowbreak|newline|llap|rlap|clap|inner|fix|thinbox|rule|vbox|hbox|ord|root|small-delims|mtext|language-\w+)$/

const EM = /^-?[\d.]+(em|px|%)$/

/** Largest candidate from a srcset string (by w/x descriptor). */
function fromSrcset(v?: string): string | undefined {
  if (!v) return undefined
  const parts = v.split(',').map((x) => x.trim().split(/\s+/)).filter((p) => p[0])
  if (!parts.length) return undefined
  const weight = (d?: string) => (d ? parseFloat(d) || 0 : 0)
  return parts.sort((a, b) => weight(b[1]) - weight(a[1]))[0][0]
}
const isPlaceholder = (u?: string) => !u || (u.startsWith('data:') && u.length < 1000)

export function extractArticle(html: string, baseUrl: string, opts: ExtractOptions = {}): Extracted | null {
  const $ = cheerio.load(html)

  // 1. Find the article body.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let container: cheerio.Cheerio<any> = $('body')
  for (const sel of ['article .prose', '.prose', 'article', 'main', '[role="main"]']) {
    const el = $(sel).first()
    if (el.length && el.text().trim().length > 400) { container = el; break }
  }
  const root = container.clone()

    // 2a. Lazy-loaded images often keep the real <img> inside <noscript>; surface it and drop the placeholder before it.
  root.find('noscript').each((_, el) => {
    const inner = cheerio.load($(el).text() || $(el).html() || '', null, false)
    const img = inner('img').first()
    if (!img.length) return
    const prev = $(el).prev('img')
    if (prev.length && isPlaceholder(prev.attr('src'))) prev.remove()
    $(el).replaceWith(inner.html(img) ?? '')
  })

  // 2. Remove page chrome and anything interactive.
  root.find('script, style, noscript, nav, form, button, input, select, textarea, aside, footer, header, template, object, embed, link, meta').remove()
  root.find('iframe').each((_, el) => { if (!/youtube(-nocookie)?\.com\/embed\//.test($(el).attr('src') ?? '')) $(el).remove() })
  root.find('dl').each((_, el) => { if (/Published on|Authors?/i.test($(el).text())) $(el).remove() })
  root.find('h1').first().remove()

    // 3. Images: pick the real source (not a lazy-load placeholder), make it absolute, unwrap Next.js optimizer URLs.
  root.find('img').each((_, el) => {
    const $img = $(el)
    const picture = $img.parent('picture').find('source').first()
    const candidates = [
      $img.attr('data-src'), $img.attr('data-lazy-src'), $img.attr('data-original'),
      fromSrcset($img.attr('data-srcset')), $img.attr('src'), fromSrcset($img.attr('srcset')), fromSrcset(picture.attr('srcset')),
    ]
    // An <img> whose only source is a placeholder (e.g. the empty SVG spacer Next.js <Image> emits) is dropped.
    let src = candidates.find((c) => !isPlaceholder(c)) ?? ''
    if (!src) { $img.remove(); return }
    if (!src.startsWith('data:')) {
      try {
        let abs = new URL(src, baseUrl)
        if (abs.pathname.startsWith('/_next/image') && abs.searchParams.get('url')) abs = new URL(abs.searchParams.get('url')!, baseUrl)
        src = abs.toString()
      } catch { $img.remove(); return }
    }
    $img.attr('src', src).attr('loading', 'lazy').removeAttr('srcset').removeAttr('data-src')
  })

  // 4. Links: absolute, in-app where the target is a course lesson, otherwise new tab.
  root.find('a').each((_, el) => {
    const $a = $(el)
    const href = $a.attr('href')
    if (!href || href.startsWith('#')) return
    try {
      const abs = new URL(href, baseUrl).toString()
      const inApp = opts.mapLink?.(abs)
      if (inApp) $a.attr('href', inApp)
      else $a.attr('href', abs).attr('target', '_blank').attr('rel', 'noopener noreferrer')
    } catch { $a.removeAttr('href') }
  })

  // 5. Headings: stable ids + table of contents.
  const toc: TocItem[] = []
  const seen = new Set<string>()
  root.find('h1, h2, h3, h4, h5, h6').each((_, el) => {
    const $h = $(el)
    $h.find('a').each((__, a) => {
      const $a = $(a)
      if (!$a.text().trim()) $a.remove()
      else if (($a.attr('href') ?? '').startsWith('#')) $a.replaceWith($a.contents())
    })
    const text = $h.text().replace(/\s+/g, ' ').trim()
    if (!text) { $h.remove(); return }
    let id = slugify($h.attr('id') || text)
    for (let n = 2; seen.has(id); n++) id = `${id.replace(/-\d+$/, '')}-${n}`
    seen.add(id)
    $h.attr('id', id)
    const level = Number(el.tagName.slice(1))
    if (level === 2 || level === 3) toc.push({ id, text, level })
  })

  // 6. Code blocks are pulled out (re-highlighted later) and replaced with placeholders.
  const codes: CodeBlock[] = []
  root.find('pre').each((_, el) => {
    const $pre = $(el)
    const $code = $pre.find('code').first()
    const hint = [$code.attr('class'), $pre.attr('class'), $pre.attr('data-language'), $code.attr('data-language')].filter(Boolean).join(' ')
    const lang = hint.match(/(?:language|lang)-([\w+#.-]+)/)?.[1] ?? $pre.attr('data-language') ?? $code.attr('data-language') ?? 'text'
    const lineEls = $pre.find('.code-line, span.line')
    const code = lineEls.length > 1
      ? lineEls.toArray().map((l) => $(l).text().replace(/\n$/, '')).join('\n')
      : $pre.text()
    const trimmed = code.replace(/^\n+|\s+$/g, '')
    if (!trimmed) { $pre.remove(); return }
    codes.push({ lang, code: trimmed })
    $pre.replaceWith(`<div data-code="${codes.length - 1}"></div>`)
  })

  // 7. Sanitize with an allow-list.
  const clean = sanitizeHtml(root.html() ?? '', {
    allowedTags: [
      'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr', 'blockquote', 'ul', 'ol', 'li', 'dl', 'dt', 'dd',
      'strong', 'em', 'b', 'i', 'u', 's', 'del', 'ins', 'mark', 'sub', 'sup', 'small', 'abbr', 'kbd', 'code',
      'a', 'img', 'figure', 'figcaption', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td', 'caption',
      'span', 'div', 'details', 'summary', 'iframe', ...MATHML,
    ],
    allowedAttributes: {
      a: ['href', 'id', 'title', 'target', 'rel'],
      img: ['src', 'alt', 'title', 'width', 'height', 'loading', 'referrerpolicy'],
      iframe: ['src', 'title', 'allowfullscreen', 'width', 'height'],
      div: ['data-code', 'style'],
      span: ['style', 'aria-hidden'],
      th: ['colspan', 'rowspan', 'align'],
      td: ['colspan', 'rowspan', 'align'],
      ol: ['start'],
      abbr: ['title'],
      math: ['xmlns', 'display'],
      annotation: ['encoding'],
      mo: ['stretchy', 'fence', 'separator', 'accent', 'lspace', 'rspace'],
      mi: ['mathvariant'],
      mstyle: ['displaystyle', 'scriptlevel'],
      mspace: ['width', 'height'],
      mtd: ['columnalign'],
      '*': ['id'],
    },
    allowedClasses: { '*': [KATEX_CLASS] },
    allowedStyles: {
      '*': {
        height: [EM], width: [EM], 'min-width': [EM], top: [EM], 'vertical-align': [EM],
        'margin-left': [EM], 'margin-right': [EM], 'margin-top': [EM], 'margin-bottom': [EM],
        'padding-left': [EM], 'border-bottom-width': [EM],
      },
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: { img: ['http', 'https', 'data'] },
    allowedIframeHostnames: ['www.youtube.com', 'www.youtube-nocookie.com'],
    allowProtocolRelative: false,
  })

  // 8. Wrap tables so wide ones scroll instead of breaking the layout.
  const wrapped = clean.replace(/<img /g, '<img referrerpolicy="no-referrer" ').replace(/<table/g, '<div class="table-wrap"><table').replace(/<\/table>/g, '</table></div>')
  const words = cheerio.load(wrapped).text().split(/\s+/).filter(Boolean).length
  if (words < 40) return null
  return { html: wrapped, codes, toc, words }
}
