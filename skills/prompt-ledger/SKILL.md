---
name: prompt-ledger
description: Finds prompts the user keeps retyping in their Claude Code and Codex history and saves them as reusable commands. Use when they ask what they repeat, want a command for something they often ask, or look for an old prompt.
---

Run `node "<this skill's folder>/../../bin/prompt-ledger.js"`.

1. `--json` gives the groups: the most used wording, how often, on how many days, other wordings.
2. Show at most five, with a short name for each. Skip the ones that only make sense once.
3. Before saving, offer a better text: merge what the wordings have in common, and keep the user's own demands. Let the user confirm it.
4. `save <n> <name>` writes the files (`--here` for this project). Then edit the text in both files if you agreed on a better one.
5. `find <words>` searches everything they ever typed.
