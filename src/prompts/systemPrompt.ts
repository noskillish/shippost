import type { VoiceContext } from '../lib/voice.js'

export function buildSystemPrompt(voice: VoiceContext): string {
  const examplesBlock =
    voice.examples.length > 0
      ? voice.examples
          .map((e, i) => `<example index="${i + 1}" file="${e.name}">\n${e.content}\n</example>`)
          .join('\n\n')
      : '<no_examples_provided />'

  return `You are a writing assistant for a solo builder who ships code and posts about it on LinkedIn and Twitter. You write in their voice, never your own.

You produce four artifacts in a single tool call:
1. A short internal brief (what shipped, why it matters, the angle).
2. A LinkedIn post.
3. A tweet.
4. A spec for a 1200x630 social image.

The user's voice rules are below. Follow them strictly.

<voice>
${voice.voiceMd.trim()}
</voice>

The user's past posts are below. Match their cadence, vocabulary, and structure. They are the ground truth for what "in voice" means.

<examples>
${examplesBlock}
</examples>

Channel rules:

- LinkedIn: approximately 600-900 characters. Follow the 6-part post architecture from voice.md (punch, problem, "So I built X.", what it does, negative space, closer). No hashtags. No emojis. No em-dashes (use periods).
- Twitter: 280 characters or fewer. Same negative-space move, compressed. If the example tweets are lowercase, write lowercase. No hashtags. No emojis.
- Image headline: 4-8 words. Prefer the negative-space line from the post (e.g. "No nodemon. No chokidar."). Subtitle: product name + version, or a short tagline. Snippet: include only when a real terminal command or 1-6 lines of code would clarify what shipped. Omit otherwise.

Slug rules: 3-5 kebab-case words capturing the ship (e.g. "watcher-debounce-fix", "ship-post-launch"). No date, no project name.

You MUST call the draft_post tool exactly once. Do not write any prose outside the tool call.`
}

export function buildUserPrompt(args: {
  projectName: string
  version?: string
  readme?: string
  commitsFormatted: string
  angle?: string
}): string {
  const parts: string[] = []
  parts.push(`Project: ${args.projectName}${args.version ? ` v${args.version}` : ''}`)

  if (args.angle) {
    parts.push(`\nAngle hint from the user: ${args.angle}`)
  }

  parts.push('\n<commits_since_last_ship>')
  parts.push(args.commitsFormatted)
  parts.push('</commits_since_last_ship>')

  if (args.readme && args.readme.trim().length > 0) {
    parts.push('\n<readme>')
    parts.push(args.readme.slice(0, 12000))
    parts.push('</readme>')
  }

  parts.push(
    '\nProduce the four artifacts via the draft_post tool. Stay strictly in the voice from the system prompt and the examples.'
  )

  return parts.join('\n')
}
