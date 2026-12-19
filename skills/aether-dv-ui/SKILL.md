---
name: aether-dv-ui
description: 用柳杉可视化素材库的 React 组件搭建、修改或迁移数据可视化大屏，生成大标题、小标题、图表边框、数据图表、主题、加载进度与无字空状态。适用于外部 React 项目、Skills 工作台配方重放、可选的标题素材和交互式 3D 沙盘、行业看板的 TSX 或 JSON 交付。
---

# 柳杉可视化素材库

先查看目标项目的依赖、入口样式、数据结构和现有布局。只替换用户指定的部分，沿用业务数据、路由及状态逻辑。已有展示项目如果只需要配置，可以只返回配方或 JSON。

## 生成

下文相对路径以本技能目录为基准。Node.js 18 或更高版本可直接运行生成器，无需启动工作台。先用 `node scripts/run.mjs --list` 查看可用技能。下列命令写入提示文本，交给生成器解析。

| 用户目标 | 示例输入 |
| --- | --- |
| 生成整屏 | `/dv-screen 生成智慧园区大屏，标题「园区运营监测」，使用 crystal-float` |
| 生成独立小标题或装饰 | `/dv-screen 使用 section-rail，主色 #62E9EA` |
| 独立图表 | `/dv-chart 使用 gauge 83.5%，主色 #B695FF` |
| 图表容器 | `/dv-frame 使用 mecha-hive，低辉光` |
| 大标题 | `/dv-header 使用 offset-ribbon，标题「园区设备运行中心」` |
| 主题 | `/dv-theme 智慧能源，量子翡翠` |
| 加载和进度 | `/dv-loading 使用 stripe-rail，52%，速度 1.2x` |
| 空状态 | `/dv-empty 使用 no-data` |

- 运行 `node scripts/run.mjs --prompt "/dv-chart 使用 gauge 83.5%" --format tsx` 查看组件。切换到 `--format json` 检查实际选中的组件、主题与配置。已有配方时用 `--input <文件>` 代替 `--prompt`。
- 生成器按命令、关键词和已注册的变体解析需求。用准确的变体 ID 消除歧义。按需检索 [组件清单](references/manifest.json) 中的 `components`、`themes`、`scenarios` 和 `skills`，核对默认值和参数。
- 批量调用、MCP、配方格式和外部项目接入见 [调用指南](references/integration.md)。需要图表、动效和布局示例时查阅 [组件用法](references/components.md)。

## 接入与验证

外部项目可使用本目录下的 `assets/ui` 本地包。先检查项目是否已有兼容的 `@aether-dv/ui`。如需迁移，复制该目录至目标项目并按其包管理器安装，入口引入 `@aether-dv/ui/style.css`。React 示例使用具名导出。无需注册 npm 私服或修改宿主的路径别名。

同一大屏沿用一种图框和主题，按需求调整。为空数据、加载中和有效数据分别选择状态，空状态默认图标无可见文字。将示例数值换成业务数据，保留零值，按需覆盖标题、序列或模块子节点。整屏中的地图为数据图表示例。

## 按需资源

先运行 `node scripts/run.mjs --resources` 确认可用的标题和场景。只使用清单中的 ID。缺少指定资源时，请用户从工作台的「按需打包」选择对应资源并重新导出。用新包完整替换旧目录，避免混入其他版本。标题仅提供可换色的 SVG 代码版。

交付前在目标项目运行类型检查及构建，检查实际画面尺寸、主题对比度和空状态。说明资源放置位置、可复用的调用方式及仍在使用的示例数据。
