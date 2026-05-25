import { readFileSync } from 'node:fs'
import path from 'node:path'
import ora from 'ora'
import { findRepoRoot, latestPostDir, shipDir } from '../lib/paths.js'
import {
  applyTemplate,
  loadTemplate,
  parseImageSpecMd,
  renderImage,
} from '../lib/render.js'
import { openWithSystem } from '../lib/openInEditor.js'

export async function runRender(opts: { post?: string }): Promise<void> {
  const repoRoot = findRepoRoot()
  const dir = latestPostDir(repoRoot, opts.post)
  const ship = shipDir(repoRoot)

  const specMd = readFileSync(path.join(dir, 'image-spec.md'), 'utf8')
  const spec = parseImageSpecMd(specMd)

  const html = applyTemplate(loadTemplate(ship), spec)
  const outPath = path.join(dir, 'image.png')

  const spinner = ora('Rendering image...').start()
  try {
    await renderImage({ html, outputPath: outPath })
    spinner.succeed(`Rendered ${path.relative(repoRoot, outPath)}`)
  } catch (e) {
    spinner.fail('Render failed.')
    throw e
  }

  openWithSystem(outPath)
}
