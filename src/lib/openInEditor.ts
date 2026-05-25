import { spawn } from 'node:child_process'

export function openInEditor(target: string): void {
  const editor = process.env.EDITOR || process.env.VISUAL
  try {
    if (editor) {
      spawn(editor, [target], { stdio: 'ignore', detached: true }).unref()
      return
    }
    openWithSystem(target)
  } catch {
    // best effort
  }
}

export function openWithSystem(target: string): void {
  let cmd: string
  let args: string[]
  if (process.platform === 'darwin') {
    cmd = 'open'
    args = [target]
  } else if (process.platform === 'win32') {
    cmd = 'cmd'
    args = ['/c', 'start', '""', target]
  } else {
    cmd = 'xdg-open'
    args = [target]
  }
  try {
    spawn(cmd, args, { stdio: 'ignore', detached: true }).unref()
  } catch {
    // best effort
  }
}
