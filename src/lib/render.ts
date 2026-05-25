import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { DEFAULT_TEMPLATE_HTML } from '../assets/defaults.js'

export type ImageSpec = {
  headline: string
  subtitle: string
  snippet?: string
}

export function loadTemplate(shipDirPath: string): string {
  const p = path.join(shipDirPath, 'template.html')
  if (existsSync(p)) return readFileSync(p, 'utf8')
  return DEFAULT_TEMPLATE_HTML
}

export function applyTemplate(template: string, spec: ImageSpec): string {
  let out = template
  const hasSnippet = !!(spec.snippet && spec.snippet.trim().length > 0)
  out = out.replace(
    /\{\{#snippet\}\}([\s\S]*?)\{\{\/snippet\}\}/g,
    hasSnippet ? '$1' : ''
  )
  out = out.replaceAll('{{headline}}', escapeHtml(spec.headline))
  out = out.replaceAll('{{subtitle}}', escapeHtml(spec.subtitle))
  out = out.replaceAll('{{snippet}}', escapeHtml(spec.snippet ?? ''))
  return out
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function renderImage(args: {
  html: string
  outputPath: string
}): Promise<void> {
  const browser = await chromium.launch({ headless: true })
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 2,
    })
    const page = await ctx.newPage()
    await page.setContent(args.html, { waitUntil: 'networkidle' })
    await page.evaluate(() => (globalThis as any).document?.fonts?.ready)
    await page.screenshot({ path: args.outputPath, omitBackground: false })
    await ctx.close()
  } finally {
    await browser.close()
  }
}

export function parseImageSpecMd(md: string): ImageSpec {
  const headline = matchSection(md, 'Headline') ?? ''
  const subtitle = matchSection(md, 'Subtitle') ?? ''
  const snippet = matchSection(md, 'Snippet') ?? undefined
  return { headline: headline.trim(), subtitle: subtitle.trim(), snippet: snippet?.trim() || undefined }
}

export function imageSpecToMd(spec: ImageSpec): string {
  const parts = [
    '# Image spec',
    '',
    '## Headline',
    spec.headline,
    '',
    '## Subtitle',
    spec.subtitle,
    '',
  ]
  if (spec.snippet && spec.snippet.trim().length > 0) {
    parts.push('## Snippet', '```', spec.snippet, '```', '')
  }
  return parts.join('\n')
}

function matchSection(md: string, heading: string): string | null {
  const re = new RegExp(`##\\s+${heading}\\s*\\n([\\s\\S]*?)(?=\\n##\\s|$)`, 'i')
  const m = md.match(re)
  if (!m) return null
  let body = m[1]!.trim()
  // Strip code fences if present.
  body = body.replace(/^```[a-zA-Z]*\n?/, '').replace(/\n?```\s*$/, '')
  return body
}
