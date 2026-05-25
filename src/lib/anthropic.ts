import Anthropic from '@anthropic-ai/sdk'
import { errNoApiKey } from './errors.js'
import { DRAFT_TOOL, type DraftToolInput } from '../prompts/draftTool.js'

const MODEL = 'claude-sonnet-4-5'
const MAX_TOKENS = 4096

function client(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw errNoApiKey()
  return new Anthropic({ apiKey })
}

export async function callDraft(args: {
  system: string
  user: string
}): Promise<DraftToolInput> {
  const c = client()
  const res = await c.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: args.system,
    tools: [DRAFT_TOOL],
    tool_choice: { type: 'tool', name: 'draft_post' },
    messages: [{ role: 'user', content: args.user }],
  })

  const toolUse = res.content.find((b) => b.type === 'tool_use')
  if (!toolUse || toolUse.type !== 'tool_use') {
    throw new Error('Claude did not return a draft_post tool use.')
  }
  return toolUse.input as DraftToolInput
}

export async function callDraftWithRetry(args: {
  system: string
  user: string
  violations: string
}): Promise<DraftToolInput> {
  const c = client()
  const retryUser =
    args.user +
    `\n\n<previous_attempt_problems>\n${args.violations}\n</previous_attempt_problems>\n\nTry again. Fix the listed problems while staying in voice.`

  const res = await c.messages.create({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: args.system,
    tools: [DRAFT_TOOL],
    tool_choice: { type: 'tool', name: 'draft_post' },
    messages: [{ role: 'user', content: retryUser }],
  })

  const toolUse = res.content.find((b) => b.type === 'tool_use')
  if (!toolUse || toolUse.type !== 'tool_use') {
    throw new Error('Claude did not return a draft_post tool use on retry.')
  }
  return toolUse.input as DraftToolInput
}

export type ReviseArtifact = 'brief' | 'linkedin' | 'twitter' | 'image'

export async function callRevise(args: {
  artifact: ReviseArtifact
  system: string
  user: string
}): Promise<string> {
  const c = client()
  const res = await c.messages.create({
    model: MODEL,
    max_tokens: 2048,
    system: args.system,
    messages: [{ role: 'user', content: args.user }],
  })
  const text = res.content
    .filter((b) => b.type === 'text')
    .map((b) => (b.type === 'text' ? b.text : ''))
    .join('\n')
    .trim()
  if (!text) throw new Error('Claude returned an empty revision.')
  return text
}

export async function callReviseImageSpec(args: {
  system: string
  user: string
}): Promise<{ headline: string; subtitle: string; snippet?: string }> {
  const c = client()
  const tool: Anthropic.Tool = {
    name: 'revise_image',
    description: 'Return the revised image spec.',
    input_schema: {
      type: 'object',
      required: ['headline', 'subtitle'],
      properties: {
        headline: { type: 'string' },
        subtitle: { type: 'string' },
        snippet: { type: 'string' },
      },
    },
  }
  const res = await c.messages.create({
    model: MODEL,
    max_tokens: 1024,
    system: args.system,
    tools: [tool],
    tool_choice: { type: 'tool', name: 'revise_image' },
    messages: [{ role: 'user', content: args.user }],
  })
  const toolUse = res.content.find((b) => b.type === 'tool_use')
  if (!toolUse || toolUse.type !== 'tool_use') {
    throw new Error('Claude did not return a revise_image tool use.')
  }
  return toolUse.input as { headline: string; subtitle: string; snippet?: string }
}
