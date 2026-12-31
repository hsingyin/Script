# Scripting 自用脚本

点击脚本名查看源码，或通过「一键安装」从 [GitHub Releases](https://github.com/hsingyin/Script/releases/latest) 导入 [Scripting](https://scripting.fun/)。

| 脚本 | 功能说明 | 导入 |
| --- | --- | --- |
| [AgyResets](./AgyResets/) | 查看 Google Antigravity 的 Gemini 配额重置公告和历史热力图，支持三种尺寸的小组件。 | [一键安装](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2FAgyResets.scripting%22%5D) |
| [AI Relay Usage](./AI%20Relay%20Usage/) | 查看 AI 中转服务的余额和用量，支持 OpenRouter。使用前在脚本内配置服务和 API Key。 | [一键安装](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2FAIRelayUsage.scripting%22%5D) |
| [Bing壁纸](./Bing壁纸/) | 在小组件展示最新或指定日期的 Bing 壁纸，可设置标题、版权信息和图片缓存。 | [一键安装](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2FBingWallpaper.scripting%22%5D) |
| [DMIT](./DMIT/) | 查看 DMIT 云服务器的流量用量和续费日期。使用前在脚本设置中配置自己的 DMIT Cookie。 | [一键安装](https://scripting.fun/import_scripts?urls=%5B%22https%3A%2F%2Fgithub.com%2Fhsingyin%2FScript%2Freleases%2Flatest%2Fdownload%2FDMIT.scripting%22%5D) |

## 手动安装与更新

- 首次 Release 发布前，可从本目录下载已有的 [AgyResets](./AgyResets.scripting)、[AI Relay Usage](./AI%20Relay%20Usage.scripting)、[Bing壁纸](./Bing壁纸.scripting) 或 [DMIT](./DMIT.scripting)，在 Scripting 中打开下载的文件。
- 如果已安装的脚本使用旧的下载地址，请在脚本设置中换成新版 Release 地址，例如 `releases/latest/download/AgyResets.scripting`。文件名的大小写需与发布包一致。

## 项目结构

每个脚本目录包含 `script.json`、主入口 `index.tsx` 和小组件入口 `widget.tsx`。仓库根目录的 [`scripting-repo.json`](../scripting-repo.json) 登记脚本目录和稳定的发布名称，[发布工作流](../.github/workflows/release-scripting.yml) 根据清单生成安装包。
