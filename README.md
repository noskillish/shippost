# ship-post

Draft a LinkedIn post, a tweet, and a social image after you ship code.

One Claude call. Four files in `.ship/posts/<date>-<slug>/`. You read, copy, paste.

```
ship code  →  ship-post  →  read  →  post
```

If any step grows, the product is failing.

## Install

```bash
npm i -g ship-post
export ANTHROPIC_API_KEY=sk-ant-...
```

Requires Node 22+.

## Activate it in a repo

```bash
cd ~/code/my-project
ship-post init
```

This creates:

```
.ship/
  voice.md           # the voice rules
  template.html      # 1200x630 social image template
  examples/          # drop 3-5 of your past posts here
  posts/             # generated posts will land here
```

`.ship/` is meant to be committed. It travels with the repo.

Drop 3-5 of your real past posts into `.ship/examples/` (`01-something.md`, `02-thing.md`, ...). Edit `voice.md` to taste.

## Daily flow

```bash
git commit -am "wire up the watcher"
git push
ship-post
```

What happens:

1. Reads commits since the last ship (stored as `last_commit` in the previous `brief.md`).
2. Reads `README.md`, `.ship/voice.md`, every example.
3. One Claude call (forced tool use) returns brief, LinkedIn post, tweet, and image spec together.
4. Writes the four `.md` files into `.ship/posts/YYYY-MM-DD-<slug>/`.
5. Renders `image.png` via headless Chromium.
6. Opens the folder in `$EDITOR` and the image in your viewer.

Then:

```bash
ship-post copy linkedin     # markdown to clipboard
ship-post copy twitter
```

If a draft needs work:

```bash
ship-post revise linkedin "cut the second paragraph, lead with the 40ms"
ship-post revise twitter  "make it lowercase"
ship-post revise image    "headline should be 'No nodemon. No chokidar.'"
ship-post revise brief    "the angle is reliability, not speed"
```

`revise image` re-renders `image.png` automatically. Each revise prints a diff.

## Commands

| Command | What it does |
|---|---|
| `ship-post init` | Scaffold `.ship/` |
| `ship-post` (default) | Draft all four artifacts for the latest ship |
| `ship-post render` | Re-render `image.png` from `image-spec.md` |
| `ship-post revise <artifact> "<note>"` | Revise `brief` \| `linkedin` \| `twitter` \| `image` |
| `ship-post copy <channel>` | Copy `linkedin` or `twitter` to clipboard |
| `ship-post path` | Print the latest post's directory |

Flags:

- `--post <slug>` on `render`, `revise`, `copy`, `path` to target an older post.
- `--angle <text>` on the default `ship-post` to bias the draft.
- `--days <n>` on the default `ship-post` for the first-ever run window.
- `--force` on `init` to overwrite an existing `.ship/`.

## Customizing voice

Edit `.ship/voice.md`. The agent inlines the entire file in its system prompt, so anything you write there has direct effect.

Keep examples to 3-5. More doesn't help; less does (the agent matches whatever's there). One example post per file. No frontmatter required.

The "Banned phrases" section in `voice.md` is enforced after generation. Anything listed there triggers a single re-prompt if the agent slipped up.

## Customizing the image

Edit `.ship/template.html`. It's a single HTML file with three tokens:

- `{{headline}}`, `{{subtitle}}` — string substitution
- `{{#snippet}}...{{/snippet}}` — block kept if a snippet exists, stripped otherwise; inside, `{{snippet}}` is the snippet text

System fonts only by default to avoid web-font loading delays. Change at your own risk.

## Why files, not a UI

The `.ship/` folder IS the database. Every draft is a markdown file you can grep, version, edit by hand, or delete. There's no server, no auth, no sync. If `ship-post` disappears tomorrow your posts and voice rules don't.

## Stack

Node 22+, TypeScript, `commander`, `@anthropic-ai/sdk` (model `claude-sonnet-4-5`), `playwright` (chromium only), `clipboardy`, `chalk`, `ora`, `diff`. Bundled with `tsup`.

## License

MIT
