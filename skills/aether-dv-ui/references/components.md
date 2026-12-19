# 组件用法

在 [清单](manifest.json) 中用具体组件 ID 检索配置。区分完整 ID（如 `frame-mecha-hive`）和传给 React 的 `variant`（如 `mecha-hive`）。主题用 ID 或中文名。自定义十六进制主色写为 `主色 #69DCF4`。

## 状态和数据

```tsx
import { DvChartFrame, DvDataChart } from '@aether-dv/ui';

export function Traffic({ values, loading }: { values: number[], loading: boolean }) {
  return (
    <DvChartFrame variant="mecha-hive" style={{ height: 300 }}
      config={{ title: '园区人流', loading, empty: !values.length, emptyVariant: 'no-data' }}>
      <DvDataChart variant="area" series={values} />
    </DvChartFrame>
  );
}
```

图框的加载层优先于空状态。使用 `DvEmptyState` 或 `DvEmptyIcon` 保留屏幕阅读器标签。需要可见文案时设置 `showText` 或容器的 `emptyShowText`。进度未知时用环形加载，已知时使用 0 到 100 的进度值。

```tsx
import { DvRingLoader, DvRingProgress, DvLinearProgress } from '@aether-dv/ui';

export function Progress({ percent }: { percent: number }) {
  return <>
    <DvRingLoader variant="ring-load-comet-arc" config={{ animationSpeed: 1.5 }} />
    <DvRingProgress variant="ring-progress-coral-grid" config={{ progress: percent }} />
    <DvLinearProgress variant="linear-progress-tick-flare" config={{ progress: percent }} />
  </>;
}
```

## 标题、分区和主题

```tsx
import { DvHeaderFrame, DvDecoration, DvThemeProvider } from '@aether-dv/ui';

export function Section({ title }: { title: string }) {
  return (
    <DvThemeProvider theme="campus-jade">
      <DvHeaderFrame variant="facet-wing" config={{title}} />
      <DvDecoration variant="section-rail" config={{text:'负荷变化', subtext:'POWER'}} />
    </DvThemeProvider>
  );
}
```

显式传给组件的配色优先于上下文。希望全屏联动时，在上层统一传主题，移除局部固定色。可通过 `THEME_PRESETS` 枚举主题。独立小标题与装饰都由 `DvDecoration` 绘制。

## 标题素材与 3D 沙盘

运行 `node scripts/run.mjs --resources` 查看当前包提供的资源。清单为空时，使用工作台的「按需打包」添加所需资源。保留 assets/ui 的完整目录结构和大小写，让构建工具正确解析动态导入和静态资源。

- 标题入口为 `@aether-dv/ui/titles`。三类标题用 DvMainTitle、DvSectionTitle、DvFramedTitle 的 variant 指定款式 ID，title 留空时显示无字装饰。标题使用 SVG 代码版，颜色跟随 DvThemeProvider。加框标题的封面款不含内容区域。
- 沙盘入口为 `@aether-dv/ui/sandbox`。DvSandbox 的 scene 指定场景 ID，mode 可取 physical 或 hologram。给容器指定高度，客户端挂载，浏览器需支持 WebGL 2。通过 ref 调用 zoom、rotate、closeUp 或 reset。主题可由 DvThemeProvider 统一设置。
- 在智慧城市、智慧能源、智算集群和智慧园区的全息模式中，轻点模型可触发道路、管线、机柜或楼层反馈。可选的 `onInspect={({ scene, point }) => handleHit(scene, point)}` 接收场景 ID 和命中点的世界坐标 [x, y, z]。拖动和双指缩放不会触发选点。
- 本地生成 TSX 时使用 `node scripts/run.mjs --title ID --text "运行概况"` 或 `node scripts/run.mjs --scene ID --mode hologram`。用实际 ID 替换占位符。MCP 的 aether_catalog 可按 kind 为 title 或 scene 查询，aether_generate 接受 title、text、render 或 scene、mode。
