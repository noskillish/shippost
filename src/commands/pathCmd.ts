import { findRepoRoot, latestPostDir } from '../lib/paths.js'

export async function runPath(opts: { post?: string }): Promise<void> {
  const repoRoot = findRepoRoot()
  const dir = latestPostDir(repoRoot, opts.post)
  console.log(dir)
}
