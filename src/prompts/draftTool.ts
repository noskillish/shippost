import type Anthropic from '@anthropic-ai/sdk'

export const DRAFT_TOOL: Anthropic.Tool = {
  name: 'draft_post',
  description:
    'Produce a launch brief, a LinkedIn post, a tweet, and an image spec for a single ship.',
  input_schema: {
    type: 'object',
    required: ['slug', 'brief', 'linkedin', 'twitter', 'image_spec'],
    properties: {
      slug: {
        type: 'string',
        description: '3-5 word kebab-case slug for the post folder name',
      },
      brief: {
        type: 'object',
        required: ['what_shipped', 'why_it_matters', 'angle'],
        properties: {
          what_shipped: { type: 'string' },
          why_it_matters: { type: 'string' },
          angle: { type: 'string' },
        },
      },
      linkedin: {
        type: 'string',
        description:
          'Full LinkedIn post in markdown. Approximately 600-900 characters. Follow the post architecture in voice.md.',
      },
      twitter: {
        type: 'string',
        description: 'Full tweet, must be 280 characters or fewer.',
      },
      image_spec: {
        type: 'object',
        required: ['headline', 'subtitle'],
        properties: {
          headline: {
            type: 'string',
            description:
              '4-8 words. Use the negative-space line from the post when possible.',
          },
          subtitle: {
            type: 'string',
            description: 'Product name + version, or short tagline.',
          },
          snippet: {
            type: 'string',
            description:
              'Optional terminal output or short code, max 6 lines. Omit if not useful.',
          },
        },
      },
    },
  },
}

export type DraftToolInput = {
  slug: string
  brief: {
    what_shipped: string
    why_it_matters: string
    angle: string
  }
  linkedin: string
  twitter: string
  image_spec: {
    headline: string
    subtitle: string
    snippet?: string
  }
}
