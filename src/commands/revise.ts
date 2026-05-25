import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import chalk from 'chalk'
import ora from 'ora'
import { createTwoFilesPatch } from 'diff'
import { findRepoRoot, latestPostDir, shipDir } from '../lib/paths.js'
import { loadVoice, checkViolations } from '../lib/voice.js'
import { callRevise, callReviseImageSpec } from '../lib/anthropic.js'
import {
  applyTemplate,
  loadTemplate,
  parseImageSpecMd,
  imageSpecToMd,
  renderImage,
  type ImageSpec,
} from '../lib/render.js'
import { openWithSystem } from '../lib/openInEditor.js'
import { errNoArtifact } from '../lib/errors.js'
import { parseFrontmatter, serializeFrontmatter } from '../lib/frontmatter.js'

const VALID = new Set(['brief', 'linkedin', 'twitter', 'image'])

export async function runRevise(
  artifact: string,
  note: string,
  opts: { post?: string }
): Promise<void> {
  if (!VALID.has(artifact)) throw errNoArtifact(artifact)
  const repoRoot = findRepoRoot()
  const dir = latestPostDir(repoRoot, opts.post)
  const ship = shipDir(repoRoot)
  const voice = loadVoice(ship)

  const briefRaw = readFileSync(path.join(dir, 'brief.md'), 'utf8')

  if (artifact === 'image') {
    await reviseImage({ dir, ship, briefRaw, note, voice })
    return
  }

  const fileName =
    artifact === 'brief'
      ? 'brief.md'
      : artifact === 'linkedin'
        ? 'linkedin.md'
        : 'twitter.md'
  const filePath = path.join(dir, fileName)
  const original = readFileSync(filePath, 'utf8')

  const system = buildReviseSystem(voice, artifact as 'brief' | 'linkedin' | 'twitter')
  const user = buildReviseUser({
    artifact: artifact as 'brief' | 'linkedin' | 'twitter',
    briefRaw,
    original,
    note,
  })

  const spinner = ora(`Revising ${artifact}...`).start()
  let revised: string
  try {
    revised = await callRevise({ artifact: artifact as any, system, user })
  } catch (e) {
    spinner.fail('Revise call failed.')
    throw e
  }

  if (artifact === 'twitter' || artifact === 'linkedin') {
    const isTw = artifact === 'twitter'
    const rep = checkViolations(
      isTw ? '' : revised,
      isTw ? revised : '',
      voice.bannedPhrases
    )
    if (rep.twitterTooLong && isTw) {
      console.log(
        chalk.yellow(
          `\n⚠ Tweet is ${rep.twitterLength} chars (>280). Saved anyway.`
        )
      )
    }
    if (rep.bannedHits.length > 0) {
      console.log(
        chalk.yellow(
          `⚠ Banned items present: ${rep.bannedHits.map((h) => h.phrase).join(', ')}`
        )
      )
    }
  }

  // Preserve brief frontmatter on brief revise.
  let toWrite = revised.trim() + '\n'
  if (artifact === 'brief') {
    const { data } = parseFrontmatter(original)
    const { body: revisedBody } = parseFrontmatter(revised)
    toWrite = serializeFrontmatter(data, (revisedBody || revised).trim() + '\n')
  }

  writeFileSync(filePath, toWrite)
  spinner.succeed(`Revised ${fileName}`)

  printDiff(fileName, original, toWrite)
}

async function reviseImage(args: {
  dir: string
  ship: string
  briefRaw: string
  note: string
  voice: ReturnType<typeof loadVoice>
}) {
  const { dir, ship, briefRaw, note } = args
  const specPath = path.join(dir, 'image-spec.md')
  const originalSpecMd = readFileSync(specPath, 'utf8')
  const originalSpec = parseImageSpecMd(originalSpecMd)
  const linkedinPath = path.join(dir, 'linkedin.md')
  const linkedin = existsSync(linkedinPath) ? readFileSync(linkedinPath, 'utf8') : ''

  const system = `You revise the spec for a 1200x630 social image. Headline: 4-8 words, prefer the negative-space line from the post. Subtitle: short tagline or product+version. Snippet: optional 1-6 line code/terminal block. Return only the revised spec via the revise_image tool.`

  const user = [
    '<brief>', briefRaw, '</brief>',
    '<linkedin_post>', linkedin, '</linkedin_post>',
    '<current_image_spec>',
    `headline: ${originalSpec.headline}`,
    `subtitle: ${originalSpec.subtitle}`,
    originalSpec.snippet ? `snippet:\n${originalSpec.snippet}` : '(no snippet)',
    '</current_image_spec>',
    '',
    `Revision request: ${note}`,
  ].join('\n')

  const spinner = ora('Revising image spec...').start()
  let newSpec: ImageSpec
  try {
    newSpec = await callReviseImageSpec({ system, user })
  } catch (e) {
    spinner.fail('Revise call failed.')
    throw e
  }
  writeFileSync(specPath, imageSpecToMd(newSpec))
  spinner.succeed('image-spec.md updated.')
  printDiff('image-spec.md', originalSpecMd, imageSpecToMd(newSpec))

  const renderSpinner = ora('Re-rendering image...').start()
  try {
    const html = applyTemplate(loadTemplate(ship), newSpec)
    await renderImage({ html, outputPath: path.join(dir, 'image.png') })
    renderSpinner.succeed('image.png re-rendered.')
    openWithSystem(path.join(dir, 'image.png'))
  } catch (e) {
    renderSpinner.fail('Render failed.')
    throw e
  }
}

function buildReviseSystem(
  voice: ReturnType<typeof loadVoice>,
  artifact: 'brief' | 'linkedin' | 'twitter'
): string {
  const examples =
    voice.examples.length > 0
      ? voice.examples
          .map((e) => `<example file="${e.name}">\n${e.content}\n</example>`)
          .join('\n\n')
      : ''
  const channelRules =
    artifact === 'linkedin'
      ? 'LinkedIn post: 600-900 chars. Follow the 6-part architecture in voice.md. No hashtags. No emojis. No em-dashes.'
      : artifact === 'twitter'
        ? 'Tweet: 280 chars or fewer. Same negative-space move, compressed. No hashtags. No emojis.'
        : 'Brief: short internal markdown with sections "What shipped", "Why it matters", "Angle".'

  return `You revise a single artifact written in the user's voice. Return ONLY the revised artifact as plain text/markdown. Do not include preamble, explanation, or quotes around the output.

<voice>
${voice.voiceMd.trim()}
</voice>

<examples>
${examples}
</examples>

Channel rules: ${channelRules}`
}

function buildReviseUser(args: {
  artifact: 'brief' | 'linkedin' | 'twitter'
  briefRaw: string
  original: string
  note: string
}): string {
  return [
    '<brief>', args.briefRaw, '</brief>',
    `<current_${args.artifact}>`, args.original, `</current_${args.artifact}>`,
    '',
    `Revision request: ${args.note}`,
    '',
    `Return the revised ${args.artifact} only.`,
  ].join('\n')
}

function printDiff(name: string, before: string, after: string): void {
  if (before.trim() === after.trim()) {
    console.log(chalk.dim('(no changes)'))
    return
  }
  const patch = createTwoFilesPatch(name, name, before, after, '', '', { context: 2 })
  console.log()
  for (const line of patch.split('\n')) {
    if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('===')) {
      console.log(chalk.dim(line))
    } else if (line.startsWith('@@')) {
      console.log(chalk.cyan(line))
    } else if (line.startsWith('+')) {
      console.log(chalk.green(line))
    } else if (line.startsWith('-')) {
      console.log(chalk.red(line))
    } else {
      console.log(chalk.dim(line))
    }
  }
}
