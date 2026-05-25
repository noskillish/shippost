export type Frontmatter = Record<string, string | number | string[]>

export function parseFrontmatter(content: string): {
  data: Frontmatter
  body: string
} {
  if (!content.startsWith('---\n')) return { data: {}, body: content }
  const end = content.indexOf('\n---', 4)
  if (end === -1) return { data: {}, body: content }
  const yaml = content.slice(4, end)
  const body = content.slice(end + 4).replace(/^\n/, '')
  const data: Frontmatter = {}
  for (const line of yaml.split('\n')) {
    const m = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/)
    if (!m) continue
    const key = m[1]!
    let val: string | string[] = m[2]!.trim()
    if (val.startsWith('[') && val.endsWith(']')) {
      val = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean)
    } else {
      val = val.replace(/^["']|["']$/g, '')
    }
    data[key] = val
  }
  return { data, body }
}

export function serializeFrontmatter(data: Frontmatter, body: string): string {
  const lines = ['---']
  for (const [k, v] of Object.entries(data)) {
    if (Array.isArray(v)) {
      lines.push(`${k}: [${v.map((s) => `"${s}"`).join(', ')}]`)
    } else {
      const s = String(v)
      const needsQuote = /[:#]/.test(s)
      lines.push(`${k}: ${needsQuote ? `"${s.replace(/"/g, '\\"')}"` : s}`)
    }
  }
  lines.push('---', '')
  return lines.join('\n') + body
}
