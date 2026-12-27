<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.svg">
    <img src="docs/banner-light.svg" alt="prompt-ledger: the prompts you keep typing, turned into commands" width="100%">
  </picture>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/license-MIT-2b50d8?style=flat-square" alt="MIT license">
  <img src="https://img.shields.io/badge/dependencies-0-218a56?style=flat-square" alt="No dependencies">
  <img src="https://img.shields.io/badge/node-20%2B-2b50d8?style=flat-square" alt="Node 20 or newer">
</p>

<p align="center"><a href="README.zh-CN.md">简体中文</a> · <a href="#use-it">Use it</a> · <a href="#how-it-decides">How it decides</a> · <a href="#limits">Limits</a></p>

You typed it again this morning. `prompt-ledger` reads your Claude Code and Codex history, finds what you keep asking for, and makes it a command.

<p align="center"><img src="docs/demo.svg" alt="prompt-ledger lists three prompts that were typed again and again, then saves one as /review"></p>

## Use it

Needs Node 20 or newer.

```sh
npx github:mturacode/prompt-ledger                  # what you type again and again
npx github:mturacode/prompt-ledger show 1           # every wording you used
npx github:mturacode/prompt-ledger save 1 review    # now it is /review and $review
npx github:mturacode/prompt-ledger find "safari"    # search everything you ever typed
```

`save` writes one skill file for each tool, in `~/.claude/skills` and `~/.agents/skills`. Add `--here` to put it into the project and share it with your team. Your other wordings are kept in a note inside the file, so you can pick the best one.

## How it decides

- File names, numbers, links and quoted text are ignored. "Fix the tests in a.js" and "fix the tests in b.js" are one prompt.
- Wordings that share two thirds of their words are one prompt. This works for Chinese and Japanese too.
- It must have come up on at least two days, and three times in all. "ok" and "go on" do not count.
- The list is sorted by how much you typed, not by how often. The long ones are worth saving first.

I tried it on public agent histories from 73 repositories. One person had typed the same long request 32 times, each time with other file names.

## Limits

- It compares words, not meaning. "Check my work" and "review this" stay two prompts.
- It reads what is still on your disk. Claude Code deletes old sessions after a while.
- Nothing leaves your machine.

MIT
