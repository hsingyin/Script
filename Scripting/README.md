# Scripting 自用脚本

点击脚本名查看源码，或通过「一键安装」从 [GitHub Releases](https://github.com/hsingyin/Script/releases/latest) 导入 [Scripting](https://scripting.fun/)。

| 脚本 | 功能说明 | 导入 |
| --- | --- | --- |
| [AgyResets](./AgyResets/) | 查看 Google Antigravity 的 Gemini 配额重置公告和历史热力图，支持三种尺寸的小组件。 | [一键安装](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2Fagyresets.scripting%22%5D) |
| [AI Relay Usage](./AI%20Relay%20Usage/) | 查看 AI 中转服务的余额和用量，支持 OpenRouter。使用前在脚本内配置服务和 API Key。 | [一键安装](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2Fai-relay-usage.scripting%22%5D) |
| [Bing壁纸](./Bing壁纸/) | 在小组件展示最新或指定日期的 Bing 壁纸，可设置标题、版权信息和图片缓存。 | [一键安装](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2Fbing-wallpaper.scripting%22%5D) |
| [DMIT](./DMIT/) | 查看 DMIT 云服务器的流量用量和续费日期。使用前在脚本设置中配置自己的 DMIT Cookie。 | [一键安装](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2Fdmit.scripting%22%5D) |

## 手动安装与更新

- 首次 Release 发布前，可从本目录下载已有的 [AgyResets](./AgyResets.scripting)、[AI Relay Usage](./AI%20Relay%20Usage.scripting)、[Bing壁纸](./Bing壁纸.scripting) 或 [DMIT](./DMIT.scripting)，在 Scripting 中打开下载的文件。
- Release 发布后，已安装的脚本可在脚本设置中将远程来源改为对应的 `releases/latest/download/<slug>.scripting` 地址，以接收后续更新。

## 项目结构

每个脚本目录包含 `script.json`、主入口 `index.tsx` 和小组件入口 `widget.tsx`。仓库根目录的 [`scripting-repo.json`](../scripting-repo.json) 登记脚本目录和稳定的发布名称，[发布工作流](../.github/workflows/release-scripting.yml) 根据清单生成安装包。
