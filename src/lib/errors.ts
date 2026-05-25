export class ShipPostError extends Error {
  hint?: string
  constructor(message: string, hint?: string) {
    super(message)
    this.name = 'ShipPostError'
    this.hint = hint
  }
}

export const errNoApiKey = () =>
  new ShipPostError(
    'ANTHROPIC_API_KEY is not set.',
    'Get one at https://console.anthropic.com and export it in your shell profile.'
  )

export const errNoShipDir = () =>
  new ShipPostError(
    'No .ship/ directory found in this repo.',
    "Run 'ship-post init' first."
  )

export const errShipDirExists = () =>
  new ShipPostError(
    '.ship/ already exists.',
    'Pass --force to overwrite, or edit the existing files in place.'
  )

export const errNotAGitRepo = () =>
  new ShipPostError(
    'Not inside a git repository.',
    "ship-post reads commits via git; run this inside a repo."
  )

export const errNoArtifact = (artifact: string) =>
  new ShipPostError(
    `Unknown artifact: ${artifact}`,
    'Use one of: brief, linkedin, twitter, image.'
  )

export const errNoChannel = (channel: string) =>
  new ShipPostError(
    `Unknown channel: ${channel}`,
    'Use one of: linkedin, twitter.'
  )

export const errNoPosts = () =>
  new ShipPostError(
    'No posts found in .ship/posts/.',
    "Run 'ship-post' (with no args) to draft your first one."
  )
