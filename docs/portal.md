# 门户网站维护

门户首页位于 `website/index.html`，首页图片放在 `website/assets/`。文档中心从 AutoWonder 帮助中心的内容生成静态页面，沿用门户自己的版式。生成和预览门户都无需构建或启动 AutoWonder 应用。

## 更新文档中心

站点的中文文档位于 `/docs/`，英文文档位于 `/docs/en/`。在 GitHub Pages 上，这两个路径都以 `/alibabacloud-autowonder/` 为站点根目录。读者可以用右上角的图标切换语言和深浅主题。

两端共用以下内容，修改一次即可同步。

| 要修改的内容 | 维护位置 |
| --- | --- |
| 章节标题、正文与小节目录 | `frontend/public/help/content.json`（中文）和 `content.en-US.json`（英文）。两种语言保持相同的章节和小节 ID，已有 ID 用于外部链接，请保留。 |
| Runtime Hooks 章节、分组名称、导航短标题 | `frontend/src/shared/i18n/locales/{zh-CN,en-US}/help.json` 中的 `runtimeHooks`、`groups` 和 `chapterLabels`。门户独有的按钮、搜索提示等界面文案位于同一文件的 `portal` 中。 |
| 章节编排、分组起点、目录锚点和图片主题切换规则 | `frontend/src/features/help/helpContent.ts`。 |
| 截图、示意图和下载附件 | `frontend/public/help/assets/`。Markdown 中使用 `/help/assets/` 路径，发布时转换为站内相对路径。 |

例如，中文正文引用 `/help/assets/16-zh-CN.png`，英文正文引用 `/help/assets/16-en-US.png`。对应的四个文件为 `16-zh-CN-light.png`、`16-zh-CN-dark.png`、`16-en-US-light.png` 和 `16-en-US-dark.png`。请在两种语言下分别检查浅色和深色显示效果。

只调整门户的版式或交互时，修改 `website/docs/` 下的样式和脚本，或 `frontend/scripts/pages/` 下的静态页面生成逻辑。生成目录 `target/pages-site/` 会在下次生成时更新，无需手动修改或提交。

## 本地预览

只查看首页时，直接用浏览器打开 `website/index.html` 即可。预览包含文档中心的完整站点时，使用 Node.js 24 和 Python 3，在仓库根目录执行以下命令。

```sh
cd frontend
npm ci --ignore-scripts --no-audit --no-fund
npm run build:pages
cd ..
python3 -m http.server 8080 --bind 127.0.0.1 --directory target/pages-site
```

访问[门户首页](http://127.0.0.1:8080/)、[中文文档](http://127.0.0.1:8080/docs/)或[英文文档](http://127.0.0.1:8080/docs/en/)。`build:pages` 会生成并自动检查静态站点。修改内容后，在仓库根目录重新运行 `npm --prefix frontend run build:pages` 并刷新浏览器即可。依赖发生变化时，先在 `frontend/` 目录重新执行上面的 `npm ci` 命令。

## GitHub Stars

发布时，工作流将 AutoWonder 官方仓库的 Stars 数量和获取时间写入首页。有人给官方仓库加 Star 时，GitHub Actions 通过 `watch: started` 触发查询并重新发布门户。

取消 Star 不会触发该事件。工作流保留每小时第 55 分钟的定时检查，以补上取消 Star 或遗漏的更新。定时检查仅在数字变化或页面缺少数字时重新发布。点星或定时检查时查询失败会保留线上版本，等待下次检查。整个过程不提交代码，也无需发布 AutoWonder 应用。

页面优先展示首页和浏览器缓存中较新的数字，超过 10 分钟后会在打开页面或网络恢复时刷新。刷新失败会保留已有数字。如果没有任何可用数据，按钮只显示星标和 Stars，仍可点击前往仓库。

GitHub 可能延迟调度。公开仓库连续 60 天无活动时，[GitHub 会停用定时工作流](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)。可在 Actions → Publish AutoWonder portal 中重新启用并手动运行。

## 视频

六张视频卡片位于 `id="video-library"` 区域。点击卡片或首屏“观看演示”，会在站内弹窗中播放对应视频。

| 入口 | 播放地址 |
| --- | --- |
| 首屏“观看演示”及“产品介绍” | https://cloud.video.taobao.com/vod/fFRE0a0FdIN3AuaujCwPrxqRwYi9r5o5h8QA07CVG24.mp4 |
| 研发解读 | https://cloud.video.taobao.com/vod/qgydaqVwIdfJmUYDDAfsi3bp8BE1VLZgYqiOWW6MKN8.mp4 |
| 客户对谈 | https://cloud.video.taobao.com/vod/j1CM_zv4-YuDY4rZQjNDdlNbEdbXUx9j_ZdIlC2aTbg.mp4 |
| 云栖大会 · 工程实践 | https://cloud.video.taobao.com/vod/4_NbhReuVL29xYT2knbX4QBSlhn94QKHSQvCT65zneQ.mp4 |
| 云栖大会 · 构建与测评 | https://cloud.video.taobao.com/vod/9q5-YF8rcjPldw8A5zxg2hOSaMa-0vNBNKDo9u8s1Xg.mp4 |
| 云栖大会 · 流程重构 | https://cloud.video.taobao.com/vod/UWIe3oTLr2ya4NZ_XCBmhW3Ayl_cvpFBvOc9xd_yCKU.mp4 |

更换视频时，更新对应视频卡片 `a.media-card` 的 `href`。产品介绍更换时，同步更新首屏 `id="video-open"` 的链接。标题和摘要直接在 HTML 中维护。

播放器使用浏览器原生视频控件，支持暂停、音量、进度和全屏；点击关闭、遮罩或按 Esc 会停止播放并释放视频资源，焦点返回原入口。视频在点击后才加载。弹窗提供“在新窗口打开”链接；保留入口的 `target="_blank" rel="noopener noreferrer"`，以支持修饰键打开和不支持弹窗的浏览器。

门户保存用户提供的原始 `cloud.video.taobao.com` 地址，不保存服务跳转后带临时鉴权参数的 CDN 地址，也不将视频文件提交到仓库。后续替换链接时应确认目标访客无需登录即可播放。

## 钉钉群二维码

替换 `website/assets/dingtalk-group.png` 即可更新。保留原始二维码和完整白边，不拉伸或裁剪。页面点击二维码可以查看原图。

## 首次发布

1. 仓库维护者在 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**。
2. 将门户 PR 合入 `main`。
3. 等待 **Publish AutoWonder portal** 工作流成功。如果 `github-pages` 环境要求审批，按仓库规则审批。
4. 访问 <https://aliyun.github.io/alibabacloud-autowonder/>。

门户、共享帮助内容、页面生成脚本、前端依赖或发布工作流的变更合入 `main` 后会自动触发发布。工作流先将 Stars 数量写入首页，再运行 `npm run build:pages`，检查通过后只上传 `target/pages-site/`。完整的触发路径见 [pages.yml](../.github/workflows/pages.yml)。

首次启用 Pages 晚于合并时，可手动运行工作流。工作流仅向上游仓库的 Pages 发布，无需个人访问令牌。网站发布与 AutoWonder 应用部署相互独立。
