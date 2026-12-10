/**
 * Offline tests for the article extractor/sanitizer. Run: npm run test:extract
 * Uses a synthetic fixture shaped like a typical blog page (header chrome, .prose body,
 * KaTeX math, highlighted code with per-line spans, tables, optimizer image URLs) plus hostile input.
 */
import assert from 'node:assert/strict'
import { buildArticle } from '../src/lib/article/build'

const BASE = 'https://outcomeschool.com/blog/demo'
const filler = 'This is a long explanatory sentence about neural networks and how they learn from data. '.repeat(8)

const fixture = `<!doctype html><html><head><title>Demo</title><script>window.evil=1</script></head><body>
<nav>Home | Blog</nav>
<article>
  <header><h1>What is Demo?</h1><dl><dt>Authors</dt><dd>Amit Shekhar</dd><dt>Published on</dt><dd>2026</dd></dl></header>
  <div class="prose hidden fixed">
    <p>${filler}</p>
    <h2 id="why-it-matters"><a class="anchor" href="#why-it-matters"><span class="icon icon-link"></span></a>Why it matters</h2>
    <p onclick="alert(1)">Click <a href="javascript:alert(1)">bad</a> and <a href="/blog/self-attention-in-transformers#qkv">lesson link</a> and <a href="https://example.com/x">external</a>.</p>
    <h3>Sub heading</h3>
    <h2>Why it matters</h2>
    <p>Inline math: <span class="katex"><span class="katex-mathml"><math xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>x</mi></mrow><annotation encoding="application/x-tex">x</annotation></semantics></math></span><span class="katex-html" aria-hidden="true"><span class="base" style="height:0.43em;vertical-align:0em;position:fixed;"><span class="mord mathnormal evil-class">x</span></span></span></span></p>
    <figure><img src="/_next/image?url=%2Fstatic%2Fdiagram.png&w=1200&q=75" alt="diagram" srcset="a.png 1x"/></figure>
    <img data-src="https://cdn.example.com/lazy.png" alt="lazy">
    <table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>
    <pre class="language-python"><code class="language-python"><span class="code-line">def f(x):\n</span><span class="code-line">    return x * 2\n</span><span class="code-line">print(f(2))</span></code></pre>
    <pre><code class="language-notarealthing">plain &lt;b&gt; text</code></pre>
    <iframe src="https://www.youtube.com/embed/abc123" title="v"></iframe>
    <iframe src="https://evil.example.com/x"></iframe>
    <form action="/x"><input name="email"><button>Subscribe</button></form>
    <p style="position:absolute">${filler}</p>
    <ul><li>one</li><li>two</li></ul>
  </div>
  <footer>Comments</footer>
</article></body></html>`

const article = await buildArticle(fixture, BASE, {
  mapLink: (abs) => (abs.startsWith('https://outcomeschool.com/blog/self-attention-in-transformers') ? '/learn/self-attention-in-transformers#qkv' : null),
})
assert.ok(article, 'article should be extracted')
const { html, toc, words } = article
let passed = 0
const t = (name: string, fn: () => void) => { fn(); passed++; console.log('  ✓', name) }

t('picks the .prose body and drops chrome/title/byline', () => {
  assert.ok(!html.includes('Home | Blog')); assert.ok(!html.includes('What is Demo?')); assert.ok(!html.includes('Amit Shekhar')); assert.ok(!html.includes('Comments'))
  assert.ok(words > 100)
})
t('strips scripts, handlers, forms and javascript: links', () => {
  assert.ok(!/<script|onclick|javascript:|<form|<input|<button>Subscribe|window\.evil/i.test(html))
})
t('removes untrusted iframes but keeps YouTube', () => {
  assert.ok(html.includes('youtube.com/embed/abc123')); assert.ok(!html.includes('evil.example.com'))
})
t('drops source-page classes (e.g. hidden/fixed) but keeps KaTeX classes', () => {
  assert.ok(!/class="[^"]*\b(hidden|fixed|evil-class)\b/.test(html)); assert.ok(html.includes('class="katex"')); assert.ok(html.includes('mord mathnormal'))
})
t('keeps safe KaTeX inline styles and removes dangerous ones', () => {
  assert.ok(/height:0\.43em/.test(html)); assert.ok(!/position\s*:/.test(html))
})
t('keeps MathML', () => { assert.ok(html.includes('<math') && html.includes('<annotation')) })
t('rewrites images: optimizer URL unwrapped, absolute, lazy attr honoured', () => {
  assert.ok(html.includes('src="https://outcomeschool.com/static/diagram.png"')); assert.ok(html.includes('src="https://cdn.example.com/lazy.png"')); assert.ok(!html.includes('srcset') && !html.includes('_next/image'))
})
t('links: lesson link stays in-app, external opens in new tab', () => {
  assert.ok(html.includes('href="/learn/self-attention-in-transformers#qkv"'))
  assert.ok(/href="https:\/\/example\.com\/x"[^>]*target="_blank"[^>]*rel="noopener noreferrer"/.test(html))
})
t('headings: anchor icons removed, ids unique, TOC built from h2/h3', () => {
  assert.deepEqual(toc.map((x) => [x.level, x.id]), [[2, 'why-it-matters'], [3, 'sub-heading'], [2, 'why-it-matters-2']])
  assert.ok(!html.includes('icon-link'))
})
t('tables are wrapped for horizontal scroll', () => { assert.ok(html.includes('<div class="table-wrap"><table>')) })
t('code: per-line spans become real newlines and are highlighted (dual theme)', () => {
  assert.ok(html.includes('class="code-block"')); assert.ok(html.includes('--shiki-light')); assert.ok(html.includes('--shiki-dark'))
  assert.ok(/def<\/span>|def/.test(html)); assert.ok(html.split('class="line"').length - 1 >= 3, 'expected >=3 highlighted lines')
})
t('unknown code language falls back to plain text and escapes HTML', () => {
  assert.ok(/&(lt|#x3C);b>/.test(html)); assert.ok(!/<b>\s*text/.test(html))
})
assert.equal(await buildArticle('<html><body><div>Sign in to continue</div></body></html>', BASE), null)
passed++
console.log('  ✓ returns null for pages with no readable content')
console.log(`\n${passed} checks passed`)
