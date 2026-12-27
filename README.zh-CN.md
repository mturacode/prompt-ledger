<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.svg"><img src="docs/banner-light.svg" alt="prompt-ledger" width="100%"></picture></p>

<p align="center"><a href="README.md">English</a></p>

今天早上你又打了一遍同样的话。`prompt-ledger` 读取 Claude Code 和 Codex 的历史，找出你反复输入的提示词，把它变成命令。

```sh
npx github:mturacode/prompt-ledger                  # 你反复输入的内容
npx github:mturacode/prompt-ledger save 1 review    # 变成 /review 和 $review
npx github:mturacode/prompt-ledger find "登录"       # 搜索你输入过的一切
```

- 文件名、数字、链接和引号里的内容不算差异。
- 中文按相邻两个字比较，不需要分词。
- 数据不离开你的电脑。

完整说明、测试方法和限制见 [English README](README.md)。MIT 许可。
