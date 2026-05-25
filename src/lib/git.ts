import { execSync } from 'node:child_process'

function git(args: string, cwd: string): string {
  return execSync(`git ${args}`, {
    cwd,
    stdio: ['ignore', 'pipe', 'ignore'],
    maxBuffer: 10 * 1024 * 1024,
  })
    .toString()
    .trim()
}

export function currentSha(cwd: string): string {
  return git('rev-parse HEAD', cwd)
}

export function commitExists(cwd: string, sha: string): boolean {
  try {
    git(`cat-file -e ${sha}^{commit}`, cwd)
    return true
  } catch {
    return false
  }
}

export type CommitEntry = {
  sha: string
  subject: string
  files: string[]
}

/**
 * Returns commits in `<from>..HEAD` order (oldest -> newest), each with the
 * touched files. If `from` is null, returns commits within `sinceDays` days.
 */
export function commitsSince(
  cwd: string,
  from: string | null,
  sinceDays = 7
): CommitEntry[] {
  const range = from ? `${from}..HEAD` : `--since=${sinceDays}.days.ago`
  let raw: string
  try {
    raw = git(
      `log ${range} --reverse --name-only --pretty=format:%x1ecommit%x1f%H%x1f%s`,
      cwd
    )
  } catch {
    return []
  }
  if (!raw) return []

  const entries: CommitEntry[] = []
  const blocks = raw.split('\x1ecommit\x1f').slice(1)
  for (const block of blocks) {
    const [headerLine, ...rest] = block.split('\n')
    const [sha, subject] = headerLine!.split('\x1f')
    const files = rest
      .map((l) => l.trim())
      .filter((l) => l.length > 0)
    entries.push({ sha: sha!, subject: subject ?? '', files })
  }
  return entries
}

export function formatCommitsForPrompt(entries: CommitEntry[]): string {
  if (entries.length === 0) return '(no commits)'
  return entries
    .map((c) => {
      const head = `${c.sha.slice(0, 7)} ${c.subject}`
      if (c.files.length === 0) return head
      const files = c.files.slice(0, 20).map((f) => `  - ${f}`).join('\n')
      const more = c.files.length > 20 ? `\n  - ...(${c.files.length - 20} more)` : ''
      return `${head}\n${files}${more}`
    })
    .join('\n\n')
}
