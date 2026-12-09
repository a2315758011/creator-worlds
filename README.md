# 创作者游戏世界

里面创作的游戏挂载到 5yu.fun 域名下呈现（GitHub Pages）。

- 新游戏放进 `games/<目录>/`，并在 `worlds.json` 的 `worlds` 数组登记 `{"name":"游戏名","dir":"目录名"}`，大厅首页自动列出入口。
- 推送前先 `git pull --rebase --autostash`，禁止 force push。
