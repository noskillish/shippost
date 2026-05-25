import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import readline from 'node:readline/promises'
import chalk from 'chalk'
import ora from 'ora'
import { findRepoRoot, shipDir, listPosts, postsDir } from '../lib/paths.js'
import { commitsSince, commitExists, formatCommitsForPrompt } from '../lib/git.js'
import { loadVoice, checkViolations } from '../lib/voice.js'
import { buildSystemPrompt, buildUserPrompt } from '../prompts/systemPrompt.js'
import { callDraft, callDraftWithRetry } from '../lib/anthropic.js'
import { parseFrontmatter, serializeFrontmatter } from '../lib/frontmatter.js'
import { kebabSlug, todayYMD } from '../lib/slug.js'
import { renderImage, applyTemplate, loadTemplate, imageSpecToMd } from '../lib/render.js'
import { openInEditor, openWithSystem } from '../lib/openInEditor.js'
import type { DraftToolInput } from '../prompts/draftTool.js'

export async function runDraft(opts: {
  angle?: string
  days?: string
}): Promise<void> {
  const repoRoot = findRepoRoot()
  const ship = shipDir(repoRoot)

  const allPosts = listPosts(repoRoot)
  const last = allPosts[allPosts.length - 1]
  let lastSha: string | null = null
  if (last) {
    const briefPath = path.join(postsDir(repoRoot), last, 'brief.md')
    if (existsSync(briefPath)) {
      const { data } = parseFrontmatter(readFileSync(briefPath, 'utf8'))
      const sha = typeof data.last_commit === 'string' ? data.last_commit : null
      if (sha && commitExists(repoRoot, sha)) lastSha = sha
    }
  }

  const days = Number(opts.days ?? '7') || 7
  let commits = commitsSince(repoRoot, lastSha, days)

  if (commits.length === 0) {
    const proceed = await confirm(
      chalk.yellow('No new commits since last post. ') +
        `Draft from the last ${days} days of commits anyway? [y/N] `
    )
    if (!proceed) {
      console.log(chalk.dim('Aborted.'))
      return
    }
    commits = commitsSince(repoRoot, null, days)
    if (commits.length === 0) {
      console.log(chalk.red('Still no commits. Nothing to draft.'))
      return
    }
  }

  const voice = loadVoice(ship)
  if (voice.examples.length === 0) {
    console.log(
      chalk.yellow(
        '⚠ No examples in .ship/examples/. Drafts will be weaker without them.'
      )
    )
  }

  const pkgInfo = readPackageJson(repoRoot)
  const readmePath = path.join(repoRoot, 'README.md')
  const readme = existsSync(readmePath) ? readFileSync(readmePath, 'utf8') : ''

  const system = buildSystemPrompt(voice)
  const user = buildUserPrompt({
    projectName: pkgInfo.name ?? path.basename(repoRoot),
    version: pkgInfo.version,
    readme,
    commitsFormatted: formatCommitsForPrompt(commits),
    angle: opts.angle,
  })

  const spinner = ora('Drafting with Claude...').start()
  let draft: DraftToolInput
  try {
    draft = await callDraft({ system, user })
  } catch (e) {
    spinner.fail('Draft call failed.')
    throw e
  }

  let report = checkViolations(draft.linkedin, draft.twitter, voice.bannedPhrases)
  if (report.bannedHits.length > 0 || report.twitterTooLong) {
    spinner.text = 'Re-prompting once to fix issues...'
    const violations = formatViolations(report)
    try {
      draft = await callDraftWithRetry({ system, user, violations })
    } catch (e) {
      spinner.warn('Retry failed; keeping first draft.')
    }
    report = checkViolations(draft.linkedin, draft.twitter, voice.bannedPhrases)
  }
  spinner.succeed('Draft ready.')

  if (report.twitterTooLong) {
    console.log(
      chalk.yellow(`⚠ Tweet is ${report.twitterLength} chars (>280). Saved anyway.`)
    )
  }
  if (report.bannedHits.length > 0) {
    console.log(chalk.yellow(`⚠ Banned items still present: ${report.bannedHits.map((h) => `${h.channel}:${h.phrase}`).join(', ')}`))
  }

  const slug = kebabSlug(draft.slug || 'ship')
  const folderName = `${todayYMD()}-${slug}`
  const postDir = path.join(postsDir(repoRoot), folderName)
  mkdirSync(postDir, { recursive: true })

  const lastCommitSha = commits[commits.length - 1]!.sha

  const briefBody = [
    '# Brief',
    '',
    '## What shipped',
    draft.brief.what_shipped,
    '',
    '## Why it matters',
    draft.brief.why_it_matters,
    '',
    '## Angle',
    draft.brief.angle,
    '',
  ].join('\n')

  const briefMd = serializeFrontmatter(
    {
      slug,
      date: todayYMD(),
      project: pkgInfo.name ?? path.basename(repoRoot),
      version: pkgInfo.version ?? '',
      last_commit: lastCommitSha,
      commits: commits.length,
    },
    briefBody
  )
  writeFileSync(path.join(postDir, 'brief.md'), briefMd)
  writeFileSync(path.join(postDir, 'linkedin.md'), draft.linkedin.trim() + '\n')
  writeFileSync(path.join(postDir, 'twitter.md'), draft.twitter.trim() + '\n')
  writeFileSync(
    path.join(postDir, 'image-spec.md'),
    imageSpecToMd({
      headline: draft.image_spec.headline,
      subtitle: draft.image_spec.subtitle,
      snippet: draft.image_spec.snippet,
    })
  )

  console.log(chalk.green('✓') + ' ' + chalk.bold(path.relative(repoRoot, postDir)))

  const imgSpinner = ora('Rendering image...').start()
  try {
    const html = applyTemplate(loadTemplate(ship), {
      headline: draft.image_spec.headline,
      subtitle: draft.image_spec.subtitle,
      snippet: draft.image_spec.snippet,
    })
    await renderImage({ html, outputPath: path.join(postDir, 'image.png') })
    imgSpinner.succeed('image.png rendered.')
  } catch (e) {
    imgSpinner.fail('Image render failed.')
    console.error(chalk.dim(String((e as Error).message)))
    console.error(
      chalk.dim('Tip: run `npx playwright install chromium` if browsers are missing.')
    )
  }

  openInEditor(postDir)
  const imgPath = path.join(postDir, 'image.png')
  if (existsSync(imgPath)) openWithSystem(imgPath)

  console.log()
  console.log(chalk.dim('Next:'))
  console.log(chalk.dim('  ship-post copy linkedin'))
  console.log(chalk.dim('  ship-post revise linkedin "make it punchier"'))
}

function readPackageJson(repoRoot: string): { name?: string; version?: string } {
  const p = path.join(repoRoot, 'package.json')
  if (!existsSync(p)) return {}
  try {
    const j = JSON.parse(readFileSync(p, 'utf8'))
    return { name: j.name, version: j.version }
  } catch {
    return {}
  }
}

function formatViolations(report: ReturnType<typeof checkViolations>): string {
  const lines: string[] = []
  if (report.twitterTooLong) {
    lines.push(`- Tweet was ${report.twitterLength} characters. It must be 280 or fewer.`)
  }
  if (report.bannedHits.length > 0) {
    for (const h of report.bannedHits) {
      lines.push(`- The ${h.channel} draft contained banned phrase/item: "${h.phrase}". Remove it.`)
    }
  }
  return lines.join('\n')
}

async function confirm(message: string): Promise<boolean> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  const answer = (await rl.question(message)).trim().toLowerCase()
  rl.close()
  return answer === 'y' || answer === 'yes'
}
