# 柳杉可视化素材库

用 React、TypeScript 和 Three.js 构建的可视化大屏设计与开发工具。包含 262 个组件、290 款 SVG 标题、7 套配色主题和 6 套可交互的 3D 沙盘。

## 本地启动

使用 Node.js 20.19.x 或 22.12 及以上版本，在仓库根目录运行以下命令。

```sh
npm ci
npm run dev
```

打开终端输出的本地地址。访问 `#catalog` 浏览组件，`#sandbox` 查看沙盘，`#skills` 打开 Skills 工作台。3D 沙盘需要浏览器支持 WebGL 2。

## 构建与检查

```sh
npm run build
npx tsc --noEmit
npm run skills:check
```

默认构建仅包含 SVG 代码版标题。构建完成后可直接打开 `dist/index.html`。开发和构建命令会自动生成 Skill 的运行时、清单和下载包。仅更新 Skill 时可执行 `npm run skills:build`。

## 网页部署

运行 `npm run build:web` 生成 `dist-web/` 并检查输出。即使本机带有切图，此命令也只会使用 SVG 代码版标题。将该目录中的文件作为静态网站发布，保留 `assets/` 树和文件名。页面使用哈希路由，沙盘和 Skills 工作台按需加载。更新站点时请一并更新入口和所有资源。

发布目录不包含 Git 历史、源码映射或工程目录。网站访客可以使用页面内的组件代码复制、SVG 下载及 Skill、React 示例导出功能。

提交发布前运行 `node scripts/check-web.mjs --index` 检查 Git 索引和网页文件。发布目录只允许三维场景贴图和程序渲染的沙盘预览使用位图。

## 项目结构

| 目录 | 内容 |
| --- | --- |
| `src/components/` | 素材浏览、编辑器、主题切换、3D 沙盘与 Skills 工作台 |
| `src/lib/` | 组件实现、配置、注册表与导出逻辑 |
| `src/assets/` | SVG 路径、标题索引、场景模型配套素材与贴图 |
| `skills/aether-dv-ui/` | [Skill 说明](skills/aether-dv-ui/SKILL.md) 与外部接入文件 |
| `scripts/` | 素材处理、构建、导出和核验脚本 |

常规启动与构建无需 Photoshop。设计机本地保留的切图、图层索引和私有加载模块由 Git 忽略，只有带本地模块的开发服务器及 `npm run build:local` 才会加载切图。本地专用构建保存到 `dist-local/`，请勿将该目录用于发布。标题导出包始终使用 SVG。

## 资源与接入

在 Skills 工作台的「按需打包」中选择标题和沙盘，可导出 Skill 包或 React 示例工程。外部调用沿用 `aether-dv-ui` 和 `@aether-dv/ui` 标识。

贴图来源与使用说明见 [PBR 材质](src/assets/pbr/CREDITS.md) 和 [地形素材](src/assets/terrain/CREDITS.md)。
