# Script

## Scripting 脚本

| 脚本 | 功能 | 导入 |
| --- | --- | --- |
| [AgyResets](Scripting/AgyResets/) | 查看 Google Antigravity 的 Gemini 配额重置公告和历史趋势。 | [导入](https://scripting.fun/import_scripts?urls=https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2Fagyresets.scripting) |
| [AI Relay Usage](Scripting/AI%20Relay%20Usage/) | 查询 AI 中转服务的余额与用量，支持 OpenRouter。 | [导入](https://scripting.fun/import_scripts?urls=https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2Fai-relay-usage.scripting) |
| [Bing壁纸](Scripting/Bing壁纸/) | 展示 Bing 每日壁纸，支持按日期选择和缓存图片。 | [导入](https://scripting.fun/import_scripts?urls=https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2Fbing-wallpaper.scripting) |
| [DMIT](Scripting/DMIT/) | 查看 DMIT 云服务器的用量和续费信息。 | [导入](https://scripting.fun/import_scripts?urls=https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2Fdmit.scripting) |

更新对应项目目录和 `script.json` 中的版本后，将变更推送到 `main`。GitHub Actions 会根据 [`scripting-repo.json`](scripting-repo.json) 打包全部脚本并更新 [GitHub Releases](https://github.com/hsingyin/Script/releases/latest)。

`Scripting/` 下原有的单文件包保留供历史链接下载。已安装的脚本可在 Scripting 的脚本设置中，将远程来源换成新版的 `releases/latest/download/<slug>.scripting` 地址，以接收后续更新。
