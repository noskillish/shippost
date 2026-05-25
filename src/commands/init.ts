import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import chalk from 'chalk'
import { findRepoRoot } from '../lib/paths.js'
import { errShipDirExists } from '../lib/errors.js'
import {
  DEFAULT_VOICE_MD,
  DEFAULT_EXAMPLES_README,
  DEFAULT_TEMPLATE_HTML,
} from '../assets/defaults.js'

export async function runInit(opts: { force?: boolean }): Promise<void> {
  const repoRoot = findRepoRoot()
  const dir = path.join(repoRoot, '.ship')

  if (existsSync(dir) && !opts.force) {
    throw errShipDirExists()
  }

  mkdirSync(dir, { recursive: true })
  mkdirSync(path.join(dir, 'examples'), { recursive: true })
  mkdirSync(path.join(dir, 'posts'), { recursive: true })

  writeFileSync(path.join(dir, 'voice.md'), DEFAULT_VOICE_MD)
  writeFileSync(path.join(dir, 'template.html'), DEFAULT_TEMPLATE_HTML)
  writeFileSync(
    path.join(dir, 'examples', 'README.md'),
    DEFAULT_EXAMPLES_README
  )

  console.log(chalk.green('✓') + ' Created .ship/voice.md')
  console.log(chalk.green('✓') + ' Created .ship/template.html')
  console.log(chalk.green('✓') + ' Created .ship/examples/README.md')
  console.log(chalk.green('✓') + ' Created .ship/posts/')
  console.log()
  console.log(chalk.bold('Next steps:'))
  console.log('  1. Drop 3-5 of your past posts into .ship/examples/ (one per .md file)')
  console.log('  2. Edit .ship/voice.md if you want to tweak the voice')
  console.log(
    '  3. ' + chalk.dim('.ship/ is meant to be committed. It is your voice memory.')
  )
  console.log('  4. After your next commit, run ' + chalk.cyan('ship-post'))
}
