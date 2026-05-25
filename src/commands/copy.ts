import { readFileSync } from 'node:fs'
import path from 'node:path'
import chalk from 'chalk'
import clipboard from 'clipboardy'
import { findRepoRoot, latestPostDir } from '../lib/paths.js'
import { errNoChannel } from '../lib/errors.js'

export async function runCopy(
  channel: string,
  opts: { post?: string }
): Promise<void> {
  if (channel !== 'linkedin' && channel !== 'twitter') {
    throw errNoChannel(channel)
  }
  const repoRoot = findRepoRoot()
  const dir = latestPostDir(repoRoot, opts.post)
  const file = path.join(dir, `${channel}.md`)
  const content = readFileSync(file, 'utf8').trim()
  await clipboard.write(content)
  console.log(
    chalk.green('✓') +
      ` Copied ${channel}.md (${content.length} chars) to clipboard.`
  )
}
