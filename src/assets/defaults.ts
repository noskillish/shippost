export const DEFAULT_VOICE_MD = `# Voice

## Who I am
Solo builder. I build things I need. I post when I ship.
Voice is direct, observational, dry. I don't sell. I show.

## Post architecture
Every post follows this shape:
1. One-line punch (problem or number)
2. 2-3 short lines expanding the problem
3. "So I built X." or "So I decided to build X."
4. 2-4 lines on what it does, plain and specific
5. Negative space: what it doesn't make you do (essential)
6. One-line closer, often starting with "Just"

## Rhythm rules
- Sentence fragments encouraged. Short. Punchy.
- One-sentence paragraphs by default.
- Each line should stand alone if pulled out of context.
- Lists use simple dashes, no nested bullets.

## Specificity rules
- Use real numbers up front when available.
- Concrete nouns over abstractions.

## Negative space
At least once per post, describe what the product removes or eliminates.
Examples: "No menus. No typing. No internet." or
"No reading. No digging. No scrolling."
This is the single most important move in the voice.

## Closer
End on a short, declarative line. Often starts with "Just."
Never end with a CTA. Never end with a question. Never end with "Let me
know what you think."

## Banned phrases
- Excited to share
- I'm thrilled
- game-changer
- revolutionary
- unleash
- leverage
- synergy
- Here's what I learned
- Sound familiar?

## Tone
Observational, not pitchy. Confident but never grandiose. The voice of
someone who built the thing yesterday and is showing you, not selling you.
`

export const DEFAULT_EXAMPLES_README = `# Examples

Drop 3-5 of your past posts here, one per \`.md\` file. The agent reads all of
them on every run and uses them as few-shot examples.

Naming: \`01-something.md\`, \`02-something-else.md\`. Sort order doesn't matter,
but the prefix keeps things tidy.

Format: plain markdown. No frontmatter required. Just the post content as you
posted it (LinkedIn or Twitter, both are fine).

The more they sound like you, the more the drafts will too.
`

export const DEFAULT_TEMPLATE_HTML = `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      :root {
        --bg: #0a0a0a;
        --fg: #f5f5f5;
        --muted: #888;
        --accent: #4ade80;
        --border: #1f1f1f;
      }
      * { box-sizing: border-box; }
      html, body {
        margin: 0;
        padding: 0;
        width: 1200px;
        height: 630px;
        background: var(--bg);
        color: var(--fg);
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      .card {
        position: relative;
        width: 1200px;
        height: 630px;
        padding: 80px;
        display: flex;
        flex-direction: column;
        justify-content: center;
      }
      .headline {
        font-size: 76px;
        line-height: 1.05;
        font-weight: 700;
        letter-spacing: -0.02em;
        max-width: 900px;
      }
      .subtitle {
        margin-top: 24px;
        font-size: 24px;
        color: var(--muted);
        font-weight: 500;
      }
      .snippet {
        position: absolute;
        left: 80px;
        bottom: 80px;
        max-width: 700px;
        padding: 18px 22px;
        background: #111;
        border: 1px solid var(--border);
        border-radius: 8px;
        font-family: "SF Mono", Menlo, Monaco, Consolas, monospace;
        font-size: 16px;
        color: #d4d4d4;
        line-height: 1.5;
        white-space: pre-wrap;
      }
      .watermark {
        position: absolute;
        right: 80px;
        bottom: 80px;
        font-size: 18px;
        color: var(--muted);
        letter-spacing: 0.02em;
      }
      .dot {
        display: inline-block;
        width: 10px;
        height: 10px;
        border-radius: 50%;
        background: var(--accent);
        margin-right: 10px;
        vertical-align: middle;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="headline">{{headline}}</div>
      <div class="subtitle"><span class="dot"></span>{{subtitle}}</div>
      {{#snippet}}
      <pre class="snippet">{{snippet}}</pre>
      {{/snippet}}
      <div class="watermark">ship-post</div>
    </div>
  </body>
</html>
`
