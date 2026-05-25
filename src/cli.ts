import { Command } from 'commander'
import chalk from 'chalk'
import { runInit } from './commands/init.js'
import { runDraft } from './commands/draft.js'
import { runRender } from './commands/render.js'
import { runRevise } from './commands/revise.js'
import { runCopy } from './commands/copy.js'
import { runPath } from './commands/pathCmd.js'
import { ShipPostError } from './lib/errors.js'

const program = new Command()

program
  .name('ship-post')
  .description('Draft a LinkedIn post, a tweet, and a social image after you ship code.')
  .version('0.1.0')

program
  .command('init')
  .description('Scaffold .ship/ in the current repo')
  .option('-f, --force', 'overwrite an existing .ship/')
  .action(async (opts) => {
    await guard(() => runInit(opts))
  })

program
  .command('draft', { isDefault: true })
  .description('Draft a brief, LinkedIn post, tweet, and image for the latest ship')
  .option('--angle <text>', 'optional angle hint to bias the draft')
  .option('--days <n>', 'on first run, how many days of commits to use', '7')
  .action(async (opts) => {
    await guard(() => runDraft(opts))
  })

program
  .command('render')
  .description('Render image.png from image-spec.md for the latest (or specified) post')
  .option('--post <slug>', 'target a specific post folder')
  .action(async (opts) => {
    await guard(() => runRender(opts))
  })

program
  .command('revise <artifact> <note>')
  .description('Revise one artifact: brief | linkedin | twitter | image')
  .option('--post <slug>', 'target a specific post folder')
  .action(async (artifact: string, note: string, opts) => {
    await guard(() => runRevise(artifact, note, opts))
  })

program
  .command('copy <channel>')
  .description('Copy linkedin or twitter markdown to the clipboard')
  .option('--post <slug>', 'target a specific post folder')
  .action(async (channel: string, opts) => {
    await guard(() => runCopy(channel, opts))
  })

program
  .command('path')
  .description("Print the current post's directory")
  .option('--post <slug>', 'target a specific post folder')
  .action(async (opts) => {
    await guard(() => runPath(opts))
  })

program.parseAsync(process.argv).catch((err) => {
  console.error(chalk.red(err?.message ?? String(err)))
  process.exit(1)
})

async function guard(fn: () => Promise<void>) {
  try {
    await fn()
  } catch (err) {
    if (err instanceof ShipPostError) {
      console.error(chalk.red(`\n✗ ${err.message}`))
      if (err.hint) console.error(chalk.dim(`  ${err.hint}`))
      process.exit(1)
    }
    throw err
  }
}
