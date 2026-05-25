import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

export type VoiceContext = {
  voiceMd: string
  examples: { name: string; content: string }[]
  bannedPhrases: string[]
}

export function loadVoice(shipDirPath: string): VoiceContext {
  const voicePath = path.join(shipDirPath, 'voice.md')
  const voiceMd = existsSync(voicePath) ? readFileSync(voicePath, 'utf8') : ''

  const examplesDir = path.join(shipDirPath, 'examples')
  const examples: { name: string; content: string }[] = []
  if (existsSync(examplesDir)) {
    const files = readdirSync(examplesDir)
      .filter((f) => f.endsWith('.md') && f.toLowerCase() !== 'readme.md')
      .sort()
    for (const f of files) {
      examples.push({
        name: f,
        content: readFileSync(path.join(examplesDir, f), 'utf8').trim(),
      })
    }
  }

  return { voiceMd, examples, bannedPhrases: extractBannedPhrases(voiceMd) }
}

export function extractBannedPhrases(voiceMd: string): string[] {
  const m = voiceMd.match(/##\s*Banned phrases\s*\n([\s\S]*?)(?:\n##\s|\n*$)/i)
  if (!m) return []
  const phrases: string[] = []
  for (const line of m[1]!.split('\n')) {
    const t = line.trim()
    if (!t.startsWith('-')) continue
    let phrase = t.slice(1).trim()
    phrase = phrase.replace(/^["']|["']$/g, '')
    phrase = phrase.replace(/^["']|[,"']$/g, '')
    phrase = phrase.replace(/^["']|["']$/g, '')
    if (phrase) phrases.push(phrase)
  }
  return phrases
}

export type ViolationReport = {
  bannedHits: { phrase: string; channel: 'linkedin' | 'twitter' }[]
  twitterTooLong: boolean
  twitterLength: number
}

export function checkViolations(
  linkedin: string,
  twitter: string,
  bannedPhrases: string[]
): ViolationReport {
  const hits: ViolationReport['bannedHits'] = []
  for (const phrase of bannedPhrases) {
    const needle = phrase.toLowerCase()
    if (!needle) continue
    if (linkedin.toLowerCase().includes(needle))
      hits.push({ phrase, channel: 'linkedin' })
    if (twitter.toLowerCase().includes(needle))
      hits.push({ phrase, channel: 'twitter' })
  }
  // Heuristic checks for special items mentioned in voice spec.
  if (/—/.test(linkedin)) hits.push({ phrase: 'em-dash', channel: 'linkedin' })
  if (/—/.test(twitter)) hits.push({ phrase: 'em-dash', channel: 'twitter' })
  if (/(^|\s)#[A-Za-z]/.test(linkedin))
    hits.push({ phrase: 'hashtag', channel: 'linkedin' })
  if (/(^|\s)#[A-Za-z]/.test(twitter))
    hits.push({ phrase: 'hashtag', channel: 'twitter' })

  return {
    bannedHits: hits,
    twitterTooLong: twitter.length > 280,
    twitterLength: twitter.length,
  }
}
