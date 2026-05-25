import { existsSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { execSync } from 'node:child_process'
import { errNoShipDir, errNotAGitRepo, errNoPosts } from './errors.js'

export function findRepoRoot(start: string = process.cwd()): string {
  try {
    const out = execSync('git rev-parse --show-toplevel', {
      cwd: start,
      stdio: ['ignore', 'pipe', 'ignore'],
    })
      .toString()
      .trim()
    if (!out) throw errNotAGitRepo()
    return out
  } catch {
    throw errNotAGitRepo()
  }
}

export function shipDir(repoRoot: string = findRepoRoot()): string {
  const dir = path.join(repoRoot, '.ship')
  if (!existsSync(dir)) throw errNoShipDir()
  return dir
}

export function postsDir(repoRoot: string = findRepoRoot()): string {
  return path.join(shipDir(repoRoot), 'posts')
}

export function listPosts(repoRoot: string = findRepoRoot()): string[] {
  const dir = postsDir(repoRoot)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((name) => {
      const full = path.join(dir, name)
      return statSync(full).isDirectory()
    })
    .sort()
}

export function latestPostDir(
  repoRoot: string = findRepoRoot(),
  slug?: string
): string {
  const all = listPosts(repoRoot)
  if (all.length === 0) throw errNoPosts()
  if (slug) {
    const match = all.find((n) => n === slug || n.endsWith(`-${slug}`))
    if (!match) {
      throw new Error(`No post matches '${slug}'. Available: ${all.join(', ')}`)
    }
    return path.join(postsDir(repoRoot), match)
  }
  return path.join(postsDir(repoRoot), all[all.length - 1]!)
}
